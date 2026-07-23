import { useRoute } from "wouter";
import { Button } from "@/components/ui/button";
import { FileText, ArrowLeft, Clock, ShieldAlert, CheckCircle2, Network, AlertTriangle, ExternalLink, Calendar, MapPin, User, Shield, Loader2 } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useState } from "react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip as RechartsTooltip, Cell } from "recharts";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { useCaseDetail, useCaseAccused, useCaseTimeline } from "@/hooks/use-cases";
import { MOCK_CASES } from "@/data/mock";

// Static SHAP data (requires risk-flags API per accused — shown as a demo)
const STATIC_SHAP = [
  { feature: "Prior Violent Offenses", value: 0.35 },
  { feature: "Gang Affiliation", value: 0.28 },
  { feature: "Weapon Possession", value: 0.15 },
  { feature: "Employment Status", value: -0.05 },
  { feature: "Age Factor", value: -0.12 },
].sort((a, b) => b.value - a.value);

export default function CaseDetail() {
  const [, params] = useRoute<{ caseId: string }>("/case/:caseId");
  const caseId = params?.caseId;
  const { role } = useAuth();
  const isSupervisor = role === "Supervisor" || role === "Policymaker";
  const [language, setLanguage] = useState("EN");

  // Live data hooks
  const { data: caseData, isLoading, isError } = useCaseDetail(caseId);
  const { data: accused } = useCaseAccused(caseId);
  const { data: timeline } = useCaseTimeline(caseId);

  // Fallback to mock when API is offline
  const caseRecord = caseData ?? MOCK_CASES.find(c => c.id === caseId) ?? MOCK_CASES[0];
  const primaryAccused = accused?.[0];
  const timelineEvents = timeline ?? [
    { date: "2026-03-12T08:30:00Z", title: "Incident Reported", description: "Complainant called emergency line." },
    { date: "2026-03-12T09:15:00Z", title: "FIR Registered", description: "FIR drafted under applicable sections." },
    { date: "2026-03-13T14:00:00Z", title: "Case Diary #1", description: language === "EN" ? "Scene of crime visited. Statement recorded." : "ಅಪರಾಧ ಸ್ಥಳಕ್ಕೆ ಭೇಟಿ ನೀಡಲಾಗಿದೆ." },
    { date: "2026-03-14T22:30:00Z", title: "Arrest Executed", description: "Primary accused apprehended at residence." },
  ];

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center gap-3">
        <Loader2 className="h-6 w-6 text-primary animate-spin" />
        <span className="text-sm text-muted-foreground">Loading case record...</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-background overflow-auto">
      {/* Header */}
      <div className="bg-card/80 backdrop-blur-md border-b border-border p-4 md:p-6 shrink-0">
        <Link href="/case/search" className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary mb-4 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Case Search
        </Link>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-xl font-bold font-mono tracking-tight text-foreground">{caseRecord.crimeNo}</h1>
              <AstryxBadge variant="blue" size="sm" dot>{caseRecord.status}</AstryxBadge>
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-3">
              <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {caseRecord.station}</span>
              <span>•</span>
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5" /> {new Date(caseRecord.date).toLocaleDateString('en-IN')}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setLanguage(language === "EN" ? "KN" : "EN")}
              className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-muted/50 hover:bg-accent transition-colors"
            >
              {language === "EN" ? "🇬🇧 English" : "🇮🇳 ಕನ್ನಡ"}
            </button>

            <Link href={`/network?case=${caseRecord.id}`}>
              <Button variant="default" size="sm" className="gap-1.5">
                <Network className="h-3.5 w-3.5" /> Graph Network
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="p-4 md:p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns */}
        <div className="lg:col-span-2 space-y-6">
          {/* Overview Card */}
          <Card variant="surface" className="p-5 border-border/80 space-y-4">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" /> Incident Summary &amp; Legal Charges
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                <div className="text-muted-foreground">Offense Type</div>
                <div className="font-semibold text-foreground mt-0.5">{caseRecord.crimeType}</div>
              </div>
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                <div className="text-muted-foreground">Police Station</div>
                <div className="font-semibold text-foreground mt-0.5">{caseRecord.station}</div>
              </div>
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                <div className="text-muted-foreground">Accused Count</div>
                <div className="font-semibold text-foreground mt-0.5">{caseRecord.accusedCount}</div>
              </div>
              <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                <div className="text-muted-foreground">Sections</div>
                <div className="font-semibold text-amber-500 mt-0.5 truncate">
                  {caseRecord.sections?.join(", ") ?? "—"}
                </div>
              </div>
            </div>

            {caseRecord.description && (
              <p className="text-xs text-muted-foreground leading-relaxed bg-muted/20 rounded-lg p-3 border border-border/40">
                {caseRecord.description}
              </p>
            )}
          </Card>

          {/* Timeline Events */}
          <Card variant="surface" className="p-5 border-border/80 space-y-4">
            <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-primary" /> Case Investigation Timeline
            </h3>

            <div className="relative pl-6 space-y-6 border-l-2 border-primary/20">
              {timelineEvents.map((ev, idx) => (
                <div key={idx} className="relative group">
                  <div className="absolute -left-[31px] top-0.5 h-3.5 w-3.5 rounded-full bg-primary border-2 border-background shadow-xs" />
                  <div className="flex justify-between items-start">
                    <h4 className="font-semibold text-xs text-foreground">{ev.title}</h4>
                    <span className="text-[10px] text-muted-foreground tabular-nums">
                      {new Date(ev.date).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {(ev as any).description ?? (ev as any).desc ?? ''}
                  </p>
                </div>
              ))}
            </div>
          </Card>

          {/* SHAP AI Risk Explanation */}
          <Card variant="surface" className="p-5 border-border/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-primary" /> AI Recidivism Risk Factors (SHAP Explanation)
              </h3>
              <AstryxBadge variant="neutral" size="sm">Model v3.2</AstryxBadge>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={STATIC_SHAP} layout="vertical" margin={{ top: 0, right: 20, left: 40, bottom: 0 }}>
                  <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis dataKey="feature" type="category" stroke="hsl(var(--foreground))" fontSize={10} tickLine={false} axisLine={false} width={130} />
                  <RechartsTooltip cursor={{fill: 'hsl(var(--accent))'}} contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '11px' }} />
                  <Bar dataKey="value" barSize={16} radius={[0, 4, 4, 0]}>
                    {STATIC_SHAP.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.value > 0 ? "hsl(var(--destructive))" : "hsl(var(--primary))"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Right Sidebar */}
        <div className="space-y-6">
          {/* Primary Accused Profile */}
          <Card variant="surface" className="p-5 border-border/80 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <User className="h-4 w-4 text-primary" /> Primary Accused
              </h3>
              {primaryAccused?.riskScore && (
                <AstryxBadge variant="destructive" size="sm">
                  Risk {primaryAccused.riskScore}%
                </AstryxBadge>
              )}
            </div>

            {primaryAccused ? (
              <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-3">
                <div>
                  <h4 className="font-bold text-base text-foreground">{primaryAccused.name}</h4>
                  <span className="text-xs font-mono text-muted-foreground">ID: {primaryAccused.id}</span>
                </div>

                <div className="space-y-1.5 text-xs">
                  {primaryAccused.address && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Address</span>
                      <span className="font-medium text-foreground text-right max-w-[60%]">{primaryAccused.address}</span>
                    </div>
                  )}
                  {primaryAccused.priorOffenses != null && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Prior Offenses</span>
                      <span className="font-medium text-destructive">{primaryAccused.priorOffenses} FIRs</span>
                    </div>
                  )}
                </div>

                <Link href="/network">
                  <Button variant="outline" size="sm" className="w-full text-xs mt-2 gap-1">
                    <Network className="h-3.5 w-3.5" /> View Syndicate Graph
                  </Button>
                </Link>
              </div>
            ) : (
              // Fallback static card when accused data not loaded
              <div className="p-4 rounded-xl bg-muted/30 border border-border/60 space-y-3">
                <div>
                  <h4 className="font-bold text-base text-foreground">—</h4>
                  <span className="text-xs text-muted-foreground">No accused data loaded</span>
                </div>
                <Link href="/network">
                  <Button variant="outline" size="sm" className="w-full text-xs gap-1">
                    <Network className="h-3.5 w-3.5" /> View Syndicate Graph
                  </Button>
                </Link>
              </div>
            )}
          </Card>

          {/* Supervisor Clearance Box */}
          {isSupervisor && (
            <Card variant="surface" className="p-5 border-primary/30 bg-primary/5 space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                <h3 className="font-bold text-sm text-foreground">Supervisor Approval Actions</h3>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                As a Supervisor, you can sign off on investigation closure or trigger senior officer overrides.
              </p>

              <div className="space-y-2 pt-1">
                <Button variant="default" size="sm" className="w-full text-xs gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Approve Chargesheet Sign-off
                </Button>
                <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10">
                  <AlertTriangle className="h-3.5 w-3.5" /> Flag Case for Internal Audit
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
