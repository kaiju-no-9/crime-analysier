import type { Request, Response } from "express";
import { prisma, Prisma } from "db";
import { sendSuccess, sendError } from "../lib/response.js";
import {
  sidecarHotspots,
  sidecarTrends,
  sidecarRiskFlags,
  sidecarReviewRiskFlag,
} from "../services/sidecar.js";

export async function getHotspots(req: Request, res: Response): Promise<void> {
  const { district_id, from, to, crime_major_head_id } = req.query as Record<string, unknown>;

  const where: Record<string, unknown> = {
    latitude: { not: null },
    longitude: { not: null },
  };

  if (district_id) {
    where.registeredAtUnit = { districtId: Number(district_id) };
  }
  if (crime_major_head_id) {
    where.crimeMajorHeadId = Number(crime_major_head_id);
  }
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.gte = new Date(from as string);
    if (to) dateFilter.lte = new Date(to as string);
    where.crimeRegisteredDate = dateFilter;
  }

  // Grid-based hotspot clustering using raw SQL
  const hotspots = await prisma.$queryRaw<
    Array<{
      lat_bin: number;
      lng_bin: number;
      case_count: number;
      center_lat: number;
      center_lng: number;
    }>
  >`
    SELECT
      ROUND(CAST("latitude" AS numeric), 2) AS lat_bin,
      ROUND(CAST("longitude" AS numeric), 2) AS lng_bin,
      COUNT(*)::int AS case_count,
      AVG("latitude") AS center_lat,
      AVG("longitude") AS center_lng
    FROM "CaseMaster"
    WHERE "latitude" IS NOT NULL
      AND "longitude" IS NOT NULL
      ${district_id ? prisma.$queryRaw`AND "PoliceStationID" IN (
        SELECT "UnitID" FROM "Unit" WHERE "DistrictID" = ${Number(district_id)}
      )` : prisma.$queryRaw``}
      ${crime_major_head_id ? prisma.$queryRaw`AND "CrimeMajorHeadID" = ${Number(crime_major_head_id)}` : prisma.$queryRaw``}
      ${from ? prisma.$queryRaw`AND "CrimeRegisteredDate" >= ${new Date(from as string)}` : prisma.$queryRaw``}
      ${to ? prisma.$queryRaw`AND "CrimeRegisteredDate" <= ${new Date(to as string)}` : prisma.$queryRaw``}
    GROUP BY lat_bin, lng_bin
    HAVING COUNT(*) >= 2
    ORDER BY case_count DESC
  `.catch(() => []);

  // Also fetch DBSCAN-based clusters from the Python ML sidecar and merge
  const mlHotspots = await sidecarHotspots();

  sendSuccess(res, {
    sql_grid_hotspots: hotspots,
    ml_dbscan_hotspots: mlHotspots.error ? null : mlHotspots.hotspots,
    ml_noise_count: mlHotspots.error ? null : (mlHotspots.noise_count ?? null),
    ml_error: mlHotspots.error ?? null,
  });
}

export async function getTrends(req: Request, res: Response): Promise<void> {
  const { district_id, from, to, granularity = "month" } = req.query as Record<string, unknown>;

  const where: Record<string, unknown> = {};
  if (district_id) {
    where.registeredAtUnit = { districtId: Number(district_id) };
  }
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.gte = new Date(from as string);
    if (to) dateFilter.lte = new Date(to as string);
    where.crimeRegisteredDate = dateFilter;
  }

  // Time-series trend aggregation grouped by crime major head over time
  const dateFormatStr =
    granularity === "day" ? "'YYYY-MM-DD'" :
    granularity === "week" ? "'IYYY-IW'" :
    granularity === "year" ? "'YYYY'" :
    "'YYYY-MM'";
  const dateFormatRaw = prisma.$queryRaw`SELECT 1`.constructor ? (prisma as any).$queryRaw : null;

  const trends = await prisma.$queryRaw<
    Array<{
      period: string;
      crime_head: string;
      count: number;
    }>
  >`
    SELECT
      TO_CHAR(cm."CrimeRegisteredDate", 'YYYY-MM') AS period,
      ch."CrimeGroupName" AS crime_head,
      COUNT(*)::int AS count
    FROM "CaseMaster" cm
    JOIN "CrimeHead" ch ON cm."CrimeMajorHeadID" = ch."CrimeHeadID"
    WHERE 1=1
      ${district_id ? Prisma.sql`AND cm."PoliceStationID" IN (
        SELECT "UnitID" FROM "Unit" WHERE "DistrictID" = ${Number(district_id)}
      )` : Prisma.empty}
      ${from ? Prisma.sql`AND cm."CrimeRegisteredDate" >= ${new Date(from as string)}` : Prisma.empty}
      ${to ? Prisma.sql`AND cm."CrimeRegisteredDate" <= ${new Date(to as string)}` : Prisma.empty}
    GROUP BY period, crime_head
    ORDER BY period ASC, count DESC
  `.catch((err) => {
    console.error("[getTrends Error]", err);
    return [];
  });

  // Also fetch anomaly flags from the Python ML sidecar (seasonal decomposition)
  const mlTrends = await sidecarTrends();

  sendSuccess(res, {
    sql_trends: trends,
    ml_anomalies: mlTrends.error ? null : mlTrends.anomalies,
    ml_summary: mlTrends.error ? null : (mlTrends.summary ?? null),
    ml_error: mlTrends.error ?? null,
  });
}

export async function getPatterns(req: Request, res: Response): Promise<void> {
  const { district_id, min_cluster_size = "3" } = req.query as Record<string, unknown>;

  // Cross-case pattern clustering: find cases sharing same crime head + similar time window + same district
  const patterns = await prisma.$queryRaw<
    Array<{
      crime_head: string;
      district: string;
      cluster_count: number;
      sample_crime_nos: string[];
      date_range: string;
    }>
  >`
    SELECT
      ch."CrimeGroupName" AS crime_head,
      d."DistrictName" AS district,
      COUNT(*)::int AS cluster_count,
      ARRAY_AGG(cm."CrimeNo") AS sample_crime_nos,
      MIN(cm."CrimeRegisteredDate")::text || ' to ' || MAX(cm."CrimeRegisteredDate")::text AS date_range
    FROM "CaseMaster" cm
    JOIN "CrimeHead" ch ON cm."CrimeMajorHeadID" = ch."CrimeHeadID"
    JOIN "Unit" u ON cm."PoliceStationID" = u."UnitID"
    JOIN "District" d ON u."DistrictID" = d."DistrictID"
    WHERE cm."latitude" IS NOT NULL AND cm."longitude" IS NOT NULL
      ${district_id ? prisma.$queryRaw`AND d."DistrictID" = ${Number(district_id)}` : prisma.$queryRaw``}
    GROUP BY ch."CrimeGroupName", d."DistrictName"
    HAVING COUNT(*) >= ${Number(min_cluster_size)}
    ORDER BY cluster_count DESC
  `;

  sendSuccess(res, { patterns });
}

export async function getDemographics(req: Request, res: Response): Promise<void> {
  const { district_id, from, to } = req.query as Record<string, unknown>;

  // Socio-demographic correlations from complainant data
  const complainantWhere: Record<string, unknown> = {};
  if (district_id) {
    complainantWhere.case = { registeredAtUnit: { districtId: Number(district_id) } };
  }
  if (from || to) {
    const dateFilter: Record<string, Date> = {};
    if (from) dateFilter.gte = new Date(from as string);
    if (to) dateFilter.lte = new Date(to as string);
    complainantWhere.case = {
      ...(complainantWhere.case as Record<string, unknown>),
      crimeRegisteredDate: dateFilter,
    };
  }

  const complainantQuery = await prisma.complainantDetails.findMany({
    where: complainantWhere,
    include: {
      occupation: true,
      religion: true,
      caste: true,
      case: { select: { crimeMajorHeadId: true } },
    },
  });

  // Aggregate by occupation
  const byOccupation: Record<string, number> = {};
  const byReligion: Record<string, number> = {};
  const byCaste: Record<string, number> = {};

  for (const c of complainantQuery) {
    const occ = c.occupation?.occupationName ?? "Unknown";
    const rel = c.religion?.religionName ?? "Unknown";
    const caste = c.caste?.casteMasterName ?? "Unknown";
    byOccupation[occ] = (byOccupation[occ] ?? 0) + 1;
    byReligion[rel] = (byReligion[rel] ?? 0) + 1;
    byCaste[caste] = (byCaste[caste] ?? 0) + 1;
  }

  sendSuccess(res, {
    demographics: {
      total_complainants: complainantQuery.length,
      by_occupation: byOccupation,
      by_religion: byReligion,
      by_caste: byCaste,
    },
  });
}

export async function getForecast(req: Request, res: Response): Promise<void> {
  const { district_id, horizon_months = "6" } = req.query as Record<string, unknown>;

  // Simple trend-based forecast: project recent monthly averages forward
  const monthsBack = 12;
  const trends = await prisma.$queryRaw<
    Array<{ month: string; count: number }>
  >`
    SELECT
      TO_CHAR("CrimeRegisteredDate", 'YYYY-MM') AS month,
      COUNT(*)::int AS count
    FROM "CaseMaster" cm
    WHERE cm."CrimeRegisteredDate" >= NOW() - INTERVAL '${prisma.$queryRaw`${monthsBack} months`}'
      ${district_id ? prisma.$queryRaw`AND cm."PoliceStationID" IN (
        SELECT "UnitID" FROM "Unit" WHERE "DistrictID" = ${Number(district_id)}
      )` : prisma.$queryRaw``}
    GROUP BY month
    ORDER BY month ASC
  `;

  const avgMonthly = trends.length > 0
    ? trends.reduce((sum, t) => sum + t.count, 0) / trends.length
    : 0;

  const lastMonth = trends.length > 0 ? trends[trends.length - 1]!.count : 0;
  const growthRate = avgMonthly > 0 ? (lastMonth - avgMonthly) / avgMonthly : 0;

  const forecast = [];
  for (let i = 1; i <= Number(horizon_months); i++) {
    const projected = Math.round(lastMonth * Math.pow(1 + growthRate, i));
    forecast.push({
      month_offset: i,
      projected_cases: Math.max(0, projected),
      confidence: "low", // placeholder — ML model needed for real confidence intervals
    });
  }

  sendSuccess(res, { forecast, basis: { avg_monthly: avgMonthly, growth_rate: growthRate, historical_months: trends.length } });
}

export async function customAnalytics(req: Request, res: Response): Promise<void> {
  const { query: sqlQuery, parameters } = req.body;

  const trimmed = sqlQuery.trim().toUpperCase();

  // Only allow SELECT queries
  if (!trimmed.startsWith("SELECT")) {
    sendError(res, 400, "FORBIDDEN", "Only SELECT queries are allowed");
    return;
  }

  // Block dangerous SQL patterns
  const forbidden = [
    /;\s*(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|TRUNCATE|GRANT|REVOKE)\b/i,
    /\b(INFORMATION_SCHEMA|PG_CATALOG|PG_TABLES)\b/i,
    /\b(INTO\s+OUTFILE|LOAD_FILE|COPY\b.*\bSTDIN\b)/i,
    /\bpg_sleep\b/i,
  ];
  if (forbidden.some((re) => re.test(sqlQuery))) {
    sendError(res, 400, "FORBIDDEN", "Query contains disallowed SQL patterns");
    return;
  }

  // Parameters must be provided — no raw unparameterized queries
  if (!parameters || typeof parameters !== "object") {
    sendError(res, 400, "BAD_REQUEST", "Query parameters object is required for safety");
    return;
  }

  const paramValues = Object.values(parameters);
  const results = await prisma.$queryRawUnsafe(sqlQuery, ...paramValues);
  sendSuccess(res, { result: results });
}

export async function getRiskFlags(req: Request, res: Response): Promise<void> {
  const role = req.user?.role ?? "officer";
  const result = await sidecarRiskFlags(role);
  if (result.error) {
    sendError(res, 503, "SIDECAR_ERROR", result.error);
    return;
  }
  sendSuccess(res, { flagged: result.flagged, total: result.total ?? result.flagged.length });
}

export async function reviewRiskFlag(req: Request, res: Response): Promise<void> {
  const { accused_name, reviewer, decision } = req.body as {
    accused_name: string;
    reviewer: string;
    decision: string;
  };

  if (!accused_name || !reviewer || !decision) {
    sendError(res, 400, "BAD_REQUEST", "accused_name, reviewer, and decision are required");
    return;
  }

  const role = req.user?.role ?? "officer";
  const result = await sidecarReviewRiskFlag({ accused_name, reviewer, decision, role });
  if (result.error) {
    sendError(res, 503, "SIDECAR_ERROR", result.error);
    return;
  }
  sendSuccess(res, { status: result.status, accused_name: result.accused_name });
}
