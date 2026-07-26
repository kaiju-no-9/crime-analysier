import pg from 'pg';
if (!(pg as any).Client && (pg as any).default?.Client) {
  (pg as any).Client = (pg as any).default.Client;
  (pg as any).Pool = (pg as any).default.Pool;
}
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const connectionString = process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/crime_intel';
const PoolClass = (pg as any).default?.Pool || (pg as any).Pool;
const ClientClass = (pg as any).default?.Client || (pg as any).Client;
const pool = new PoolClass({ connectionString, Client: ClientClass });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('🌱 Starting full database seed (Populating 50+ records across all tables)...');

  // 1. Seed Lookups & Geography
  console.log('Seeding lookups & geography...');
  const state = await prisma.state.upsert({
    where: { stateId: 1 },
    update: {},
    create: { stateId: 1, stateName: 'Karnataka', active: true }
  });

  const districtBengaluru = await prisma.district.upsert({
    where: { districtId: 1 },
    update: {},
    create: { districtId: 1, districtName: 'Bengaluru City', stateId: state.stateId, active: true }
  });

  const districtMysuru = await prisma.district.upsert({
    where: { districtId: 2 },
    update: {},
    create: { districtId: 2, districtName: 'Mysuru City', stateId: state.stateId, active: true }
  });

  const unitType = await prisma.unitType.upsert({
    where: { unitTypeId: 1 },
    update: {},
    create: { unitTypeId: 1, unitTypeName: 'Police Station', cityDistState: 'City', active: true }
  });

  // Police Units (Stations)
  const unitsData = [
    { unitId: 1, unitName: 'Koramangala PS', distId: 1 },
    { unitId: 2, unitName: 'MG Road PS', distId: 1 },
    { unitId: 3, unitName: 'Whitefield PS', distId: 1 },
    { unitId: 4, unitName: 'Indiranagar PS', distId: 1 },
    { unitId: 5, unitName: 'HSR Layout PS', distId: 1 },
    { unitId: 6, unitName: 'Mysuru Central PS', distId: 2 }
  ];

  for (const u of unitsData) {
    await prisma.unit.upsert({
      where: { unitId: u.unitId },
      update: { unitName: u.unitName },
      create: { 
        unitId: u.unitId, 
        unitName: u.unitName, 
        typeId: unitType.unitTypeId, 
        stateId: state.stateId, 
        districtId: u.distId, 
        active: true 
      }
    });
  }

  // Ranks & Designations
  const rankPI = await prisma.rank.upsert({
    where: { rankId: 1 },
    update: {},
    create: { rankId: 1, rankName: 'Police Inspector', hierarchy: 1, active: true }
  });

  const rankPSI = await prisma.rank.upsert({
    where: { rankId: 2 },
    update: {},
    create: { rankId: 2, rankName: 'Police Sub-Inspector', hierarchy: 2, active: true }
  });

  const desigIO = await prisma.designation.upsert({
    where: { designationId: 1 },
    update: {},
    create: { designationId: 1, designationName: 'Investigating Officer', active: true }
  });

  // Employees (Officers)
  const officersData = [
    { id: 1, kgid: 'KG1001', name: 'Ramesh Kumar', unitId: 1 },
    { id: 2, kgid: 'KG1002', name: 'Malini K', unitId: 1 },
    { id: 3, kgid: 'KG1003', name: 'Suresh Gowda', unitId: 2 },
    { id: 4, kgid: 'KG1004', name: 'Anil Deshmukh', unitId: 3 },
    { id: 5, kgid: 'KG1005', name: 'Priya Sharma', unitId: 4 }
  ];

  for (const off of officersData) {
    await prisma.employee.upsert({
      where: { employeeId: off.id },
      update: { firstName: off.name },
      create: {
        employeeId: off.id,
        districtId: 1,
        unitId: off.unitId,
        rankId: off.id === 1 ? rankPI.rankId : rankPSI.rankId,
        designationId: desigIO.designationId,
        kgid: off.kgid,
        firstName: off.name,
        genderId: 1
      }
    });
  }

  // Court
  const court1 = await prisma.court.upsert({
    where: { courtId: 1 },
    update: {},
    create: { courtId: 1, courtName: '1st ACMM Court Bengaluru', districtId: 1, stateId: state.stateId, active: true }
  });

  const court2 = await prisma.court.upsert({
    where: { courtId: 2 },
    update: {},
    create: { courtId: 2, courtName: '2nd ACMM Court Bengaluru', districtId: 1, stateId: state.stateId, active: true }
  });

  // Case Categories & Gravity
  const catFir = await prisma.caseCategory.upsert({ where: { caseCategoryId: 1 }, update: {}, create: { caseCategoryId: 1, lookupValue: 'FIR' } });
  const catUdr = await prisma.caseCategory.upsert({ where: { caseCategoryId: 2 }, update: {}, create: { caseCategoryId: 2, lookupValue: 'UDR' } });

  const gravHeinous = await prisma.gravityOffence.upsert({ where: { gravityOffenceId: 1 }, update: {}, create: { gravityOffenceId: 1, lookupValue: 'Heinous' } });
  const gravNonHeinous = await prisma.gravityOffence.upsert({ where: { gravityOffenceId: 2 }, update: {}, create: { gravityOffenceId: 2, lookupValue: 'Non-Heinous' } });

  // Case Statuses
  const statusOpen = await prisma.caseStatusMaster.upsert({ where: { caseStatusId: 1 }, update: {}, create: { caseStatusId: 1, caseStatusName: 'Under Investigation' } });
  const statusClosed = await prisma.caseStatusMaster.upsert({ where: { caseStatusId: 2 }, update: {}, create: { caseStatusId: 2, caseStatusName: 'Closed' } });
  const statusChargesheet = await prisma.caseStatusMaster.upsert({ where: { caseStatusId: 3 }, update: {}, create: { caseStatusId: 3, caseStatusName: 'Charge Sheeted' } });

  // Crime Heads & SubHeads
  const headBody = await prisma.crimeHead.upsert({ where: { crimeHeadId: 1 }, update: {}, create: { crimeHeadId: 1, crimeGroupName: 'Crimes Against Person' } });
  const headProp = await prisma.crimeHead.upsert({ where: { crimeHeadId: 2 }, update: {}, create: { crimeHeadId: 2, crimeGroupName: 'Crimes Against Property' } });

  const crimeTypes: Record<string, { headId: number; subHeadId: number; act: string; section: string }> = {
    'Burglary': { headId: 2, subHeadId: 1, act: 'IPC', section: '457' },
    'Theft': { headId: 2, subHeadId: 2, act: 'IPC', section: '379' },
    'Assault': { headId: 1, subHeadId: 3, act: 'IPC', section: '351' },
    'Fraud': { headId: 2, subHeadId: 4, act: 'IPC', section: '420' },
    'Robbery': { headId: 2, subHeadId: 5, act: 'IPC', section: '392' }
  };

  for (const [name, info] of Object.entries(crimeTypes)) {
    await prisma.crimeSubHead.upsert({
      where: { crimeSubHeadId: info.subHeadId },
      update: {},
      create: { crimeSubHeadId: info.subHeadId, crimeHeadId: info.headId, crimeHeadName: name }
    });
  }

  // Acts & Sections
  const actIPC = await prisma.act.upsert({ where: { actCode: 'IPC' }, update: {}, create: { actCode: 'IPC', actDescription: 'Indian Penal Code', shortName: 'IPC' } });
  
  const sectionsData = [
    { sec: '379', desc: 'Theft' },
    { sec: '457', desc: 'Lurking House-Trespass or House-Breaking' },
    { sec: '420', desc: 'Cheating and Dishonestly Inducing Delivery of Property' },
    { sec: '351', desc: 'Assault' },
    { sec: '392', desc: 'Robbery' }
  ];

  for (const s of sectionsData) {
    await prisma.section.upsert({
      where: { actCode_sectionCode: { actCode: 'IPC', sectionCode: s.sec } },
      update: {},
      create: { actCode: 'IPC', sectionCode: s.sec, sectionDescription: s.desc }
    });
  }

  // Demographics Lookups
  const occ1 = await prisma.occupationMaster.upsert({ where: { occupationId: 1 }, update: {}, create: { occupationId: 1, occupationName: 'Private Service' } });
  const occ2 = await prisma.occupationMaster.upsert({ where: { occupationId: 2 }, update: {}, create: { occupationId: 2, occupationName: 'Business Owner' } });

  const rel1 = await prisma.religionMaster.upsert({ where: { religionId: 1 }, update: {}, create: { religionId: 1, religionName: 'General' } });
  const cas1 = await prisma.casteMaster.upsert({ where: { casteMasterId: 1 }, update: {}, create: { casteMasterId: 1, casteMasterName: 'General' } });

  // 2. Read records.json and insert cases, accused, victims, complainants, chargesheets, and arrests
  const recordsPath = path.resolve(__dirname, '../../ml-models/rag/records.json');
  console.log(`Reading seed records from ${recordsPath}...`);
  const rawData = fs.readFileSync(recordsPath, 'utf-8');
  const records = JSON.parse(rawData);

  console.log(`Seeding ${records.length} records across CaseMaster, Accused, Victim, Complainant, ArrestSurrender, ActSectionAssociation...`);

  let count = 0;
  for (const rec of records) {
    count++;

    let uId = 1;
    if (rec.police_station === 'MG Road PS') uId = 2;
    if (rec.police_station === 'Whitefield PS') uId = 3;
    if (rec.police_station === 'Indiranagar PS') uId = 4;
    if (rec.police_station === 'HSR Layout PS') uId = 5;

    const serialMatch = rec.fir_number.match(/^(\d+)\/(\d+)$/);
    const serialNum = serialMatch ? parseInt(serialMatch[1]) : count;
    const yearStr = serialMatch ? serialMatch[2] : '2026';
    const crimeNo = `10443000${String(uId).padStart(2, '0')}${yearStr}${String(serialNum).padStart(5, '0')}`;

    const cInfo = crimeTypes[rec.crime_type] || { headId: 2, subHeadId: 1, act: 'IPC', section: '379' };
    const isClosed = rec.status.toLowerCase() === 'closed';

    const caseRec = await prisma.caseMaster.upsert({
      where: { crimeNo: crimeNo },
      update: {
        briefFacts: rec.case_notes,
        latitude: rec.latitude,
        longitude: rec.longitude
      },
      create: {
        crimeNo: crimeNo,
        caseNo: rec.fir_number,
        crimeRegisteredDate: new Date(rec.date_filed),
        policePersonId: 1 + (count % 5),
        policeStationId: uId,
        caseCategoryId: catFir.caseCategoryId,
        gravityOffenceId: rec.crime_type === 'Assault' || rec.crime_type === 'Robbery' ? gravHeinous.gravityOffenceId : gravNonHeinous.gravityOffenceId,
        crimeMajorHeadId: cInfo.headId,
        crimeMinorHeadId: cInfo.subHeadId,
        caseStatusId: isClosed ? statusClosed.caseStatusId : statusOpen.caseStatusId,
        courtId: (count % 2) + 1,
        latitude: rec.latitude,
        longitude: rec.longitude,
        briefFacts: rec.case_notes
      }
    });

    // 1. Add Accused
    let accusedObj = null;
    if (rec.accused_name) {
      const existingAccused = await prisma.accused.findFirst({
        where: { caseMasterId: caseRec.caseMasterId, accusedName: rec.accused_name }
      });
      if (!existingAccused) {
        accusedObj = await prisma.accused.create({
          data: {
            caseMasterId: caseRec.caseMasterId,
            accusedName: rec.accused_name,
            ageYear: 24 + (count % 30),
            genderId: 1,
            personId: `A${(count % 3) + 1}`
          }
        });
      } else {
        accusedObj = existingAccused;
      }
    }

    // 2. Add Victim
    const existingVictim = await prisma.victim.findFirst({
      where: { caseMasterId: caseRec.caseMasterId }
    });
    if (!existingVictim) {
      await prisma.victim.create({
        data: {
          caseMasterId: caseRec.caseMasterId,
          victimName: `Victim ${count} (${rec.crime_type})`,
          ageYear: 25 + (count % 35),
          genderId: (count % 2) + 1
        }
      });
    }

    // 3. Add ComplainantDetails
    const existingComp = await prisma.complainantDetails.findFirst({
      where: { caseMasterId: caseRec.caseMasterId }
    });
    if (!existingComp) {
      await prisma.complainantDetails.create({
        data: {
          caseMasterId: caseRec.caseMasterId,
          complainantName: `Complainant ${count}`,
          ageYear: 30 + (count % 25),
          occupationId: (count % 2) + 1,
          religionId: rel1.religionId,
          casteId: cas1.casteMasterId,
          genderId: (count % 2) + 1
        }
      });
    }

    // 4. Add ActSectionAssociation
    const existingActSec = await prisma.actSectionAssociation.findFirst({
      where: { caseMasterId: caseRec.caseMasterId, actId: 'IPC', sectionId: cInfo.section }
    });
    if (!existingActSec) {
      await prisma.actSectionAssociation.create({
        data: {
          caseMasterId: caseRec.caseMasterId,
          actId: 'IPC',
          sectionId: cInfo.section,
          actOrderId: 1,
          sectionOrderId: 1
        }
      });
    }

    // 5. Add ChargesheetDetails for closed/chargesheeted cases
    if (isClosed && count % 2 === 0) {
      const existingCS = await prisma.chargesheetDetails.findUnique({
        where: { caseMasterId: caseRec.caseMasterId }
      });
      if (!existingCS) {
        await prisma.chargesheetDetails.create({
          data: {
            caseMasterId: caseRec.caseMasterId,
            csDate: new Date(rec.date_filed),
            csType: 'A',
            policePersonId: 1 + (count % 5)
          }
        });
      }
    }

    // 6. Add ArrestSurrender for cases with an accused
    if (accusedObj && count % 3 === 0) {
      const existingArrest = await prisma.arrestSurrender.findFirst({
        where: { caseMasterId: caseRec.caseMasterId, accusedMasterId: accusedObj.accusedMasterId }
      });
      if (!existingArrest) {
        await prisma.arrestSurrender.create({
          data: {
            caseMasterId: caseRec.caseMasterId,
            accusedMasterId: accusedObj.accusedMasterId,
            arrestSurrenderDate: new Date(rec.date_filed),
            arrestSurrenderStateId: state.stateId,
            arrestSurrenderDistrictId: 1,
            policeStationId: uId,
            ioId: 1 + (count % 5),
            courtId: court1.courtId,
            isAccused: true,
            isComplainantAccused: false
          }
        });
      }
    }
  }

  // 3. Seed Audit Logs (50+ entries)
  console.log('Seeding 50+ AuditLog entries...');
  const auditActions = ['LOGIN', 'CHAT_QUERY', 'SEARCH_CASES', 'VIEW_CASE', 'EXPORT_REPORT', 'ANALYTICS_HOTSPOTS'];
  for (let i = 1; i <= 55; i++) {
    await prisma.auditLog.create({
      data: {
        userId: 'dev-bypass-user',
        email: 'malini.k@ksp.gov.in',
        action: auditActions[i % auditActions.length]!,
        resource: 'case',
        resourceId: `10443000012026${String(i).padStart(5, '0')}`,
        ipAddress: '127.0.0.1',
        userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
        details: { query_preview: `Search for crime type #${i}` }
      }
    });
  }

  // 4. Seed Chat Sessions & Messages (10+ sessions, 50+ messages)
  console.log('Seeding ChatSession & ChatMessage entries...');
  const sampleQueries = [
    { q: 'What thefts occurred near Koramangala?', a: 'Retrieved 5 related records in Koramangala (e.g. 458/2026).' },
    { q: 'List cases involving Ramesh Gowda', a: 'Found 3 active cases linked to Ramesh Gowda.' },
    { q: 'Where are the primary hotspots in Bengaluru?', a: 'Primary hotspots identified in Hebbal, Whitefield, and Jayanagar.' },
    { q: 'Show burglaries filed in 2026', a: 'Retrieved 14 burglary cases registered across Bengaluru.' },
    { q: 'What is the status of FIR 458/2026?', a: 'FIR 458/2026 is currently Under Investigation by Koramangala PS.' }
  ];

  for (let s = 1; s <= 10; s++) {
    const sessId = `00000000-0000-4000-8000-${String(s).padStart(12, '0')}`;
    const pair = sampleQueries[s % sampleQueries.length]!;

    await prisma.chatSession.upsert({
      where: { chatSessionId: sessId },
      update: {},
      create: {
        chatSessionId: sessId,
        userId: 'dev-bypass-user',
        language: 'en',
        title: pair.q
      }
    });

    await prisma.chatMessage.createMany({
      data: [
        {
          chatSessionId: sessId,
          role: 'user',
          content: pair.q
        },
        {
          chatSessionId: sessId,
          role: 'assistant',
          content: pair.a,
          sourceType: 'rag',
          citations: ['458/2026', '762/2026']
        }
      ]
    });
  }

  console.log(`✅ Fully seeded database with ${count} CaseMaster records, Accused, Victims, Complainants, Arrests, Audit Logs, and Chat Sessions across all tables!`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
