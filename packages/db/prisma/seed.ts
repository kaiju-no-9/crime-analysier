import { PrismaClient } from '../generated/prisma/index.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Seed Lookups & Geography
  console.log('Seeding lookups & geography...');
  const state = await prisma.state.upsert({
    where: { stateId: 1 },
    update: {},
    create: { stateId: 1, stateName: 'Karnataka', active: true }
  });

  const district = await prisma.district.upsert({
    where: { districtId: 1 },
    update: {},
    create: { districtId: 1, districtName: 'Bengaluru Urban', stateId: state.stateId, active: true }
  });

  const unitType = await prisma.unitType.upsert({
    where: { unitTypeId: 1 },
    update: {},
    create: { unitTypeId: 1, unitTypeName: 'Police Station', cityDistState: 'City', active: true }
  });

  // Police Units
  const unitsData = [
    { unitId: 1, unitName: 'Koramangala PS' },
    { unitId: 2, unitName: 'MG Road PS' },
    { unitId: 3, unitName: 'Whitefield PS' }
  ];
  for (const u of unitsData) {
    await prisma.unit.upsert({
      where: { unitId: u.unitId },
      update: { unitName: u.unitName },
      create: { unitId: u.unitId, unitName: u.unitName, typeId: unitType.unitTypeId, stateId: state.stateId, districtId: district.districtId, active: true }
    });
  }

  // Ranks & Designations
  const rank = await prisma.rank.upsert({
    where: { rankId: 1 },
    update: {},
    create: { rankId: 1, rankName: 'Inspector', hierarchy: 1, active: true }
  });

  const desig = await prisma.designation.upsert({
    where: { designationId: 1 },
    update: {},
    create: { designationId: 1, designationName: 'Investigating Officer', active: true }
  });

  // Police Officer
  const officer = await prisma.employee.upsert({
    where: { employeeId: 1 },
    update: {},
    create: {
      employeeId: 1,
      districtId: district.districtId,
      unitId: 1,
      rankId: rank.rankId,
      designationId: desig.designationId,
      kgid: 'KG1001',
      firstName: 'Ramesh Kumar',
      genderId: 1
    }
  });

  // Court
  const court = await prisma.court.upsert({
    where: { courtId: 1 },
    update: {},
    create: { courtId: 1, courtName: '1st ACMM Court Bengaluru', districtId: district.districtId, stateId: state.stateId, active: true }
  });

  // Case Categories & Gravity
  const catFir = await prisma.caseCategory.upsert({ where: { caseCategoryId: 1 }, update: {}, create: { caseCategoryId: 1, lookupValue: 'FIR' } });
  await prisma.caseCategory.upsert({ where: { caseCategoryId: 2 }, update: {}, create: { caseCategoryId: 2, lookupValue: 'UDR' } });

  const gravHeinous = await prisma.gravityOffence.upsert({ where: { gravityOffenceId: 1 }, update: {}, create: { gravityOffenceId: 1, lookupValue: 'Heinous' } });
  const gravNonHeinous = await prisma.gravityOffence.upsert({ where: { gravityOffenceId: 2 }, update: {}, create: { gravityOffenceId: 2, lookupValue: 'Non-Heinous' } });

  // Case Statuses
  const statusOpen = await prisma.caseStatusMaster.upsert({ where: { caseStatusId: 1 }, update: {}, create: { caseStatusId: 1, caseStatusName: 'Under Investigation' } });
  const statusClosed = await prisma.caseStatusMaster.upsert({ where: { caseStatusId: 2 }, update: {}, create: { caseStatusId: 2, caseStatusName: 'Closed' } });

  // Crime Heads & SubHeads
  const headBody = await prisma.crimeHead.upsert({ where: { crimeHeadId: 1 }, update: {}, create: { crimeHeadId: 1, crimeGroupName: 'Crimes Against Person' } });
  const headProp = await prisma.crimeHead.upsert({ where: { crimeHeadId: 2 }, update: {}, create: { crimeHeadId: 2, crimeGroupName: 'Crimes Against Property' } });

  const crimeTypes: Record<string, { headId: number; subHeadId: number }> = {
    'Burglary': { headId: 2, subHeadId: 1 },
    'Theft': { headId: 2, subHeadId: 2 },
    'Assault': { headId: 1, subHeadId: 3 },
    'Fraud': { headId: 2, subHeadId: 4 },
    'Robbery': { headId: 2, subHeadId: 5 }
  };

  for (const [name, info] of Object.entries(crimeTypes)) {
    await prisma.crimeSubHead.upsert({
      where: { crimeSubHeadId: info.subHeadId },
      update: {},
      create: { crimeSubHeadId: info.subHeadId, crimeHeadId: info.headId, crimeHeadName: name }
    });
  }

  // Acts & Sections
  await prisma.act.upsert({ where: { actCode: 'IPC' }, update: {}, create: { actCode: 'IPC', actDescription: 'Indian Penal Code', shortName: 'IPC' } });
  await prisma.section.upsert({ where: { actCode_sectionCode: { actCode: 'IPC', sectionCode: '379' } }, update: {}, create: { actCode: 'IPC', sectionCode: '379', sectionDescription: 'Theft' } });
  await prisma.section.upsert({ where: { actCode_sectionCode: { actCode: 'IPC', sectionCode: '457' } }, update: {}, create: { actCode: 'IPC', sectionCode: '457', sectionDescription: 'Lurking house-trespass or house-breaking' } });

  // Demographics
  const occ = await prisma.occupationMaster.upsert({ where: { occupationId: 1 }, update: {}, create: { occupationId: 1, occupationName: 'Private Employee' } });
  const rel = await prisma.religionMaster.upsert({ where: { religionId: 1 }, update: {}, create: { religionId: 1, religionName: 'General' } });
  const cas = await prisma.casteMaster.upsert({ where: { casteMasterId: 1 }, update: {}, create: { casteMasterId: 1, casteMasterName: 'General' } });

  // 2. Read records.json and insert cases
  const recordsPath = path.resolve(__dirname, '../../ml-models/rag/records.json');
  console.log(`Reading seed records from ${recordsPath}...`);
  const rawData = fs.readFileSync(recordsPath, 'utf-8');
  const records = JSON.parse(rawData);

  console.log(`Seeding ${records.length} CaseMaster records...`);

  let count = 0;
  for (const rec of records) {
    count++;
    // Map police station to unitId
    let uId = 1;
    if (rec.police_station === 'MG Road PS') uId = 2;
    if (rec.police_station === 'Whitefield PS') uId = 3;

    // Convert fir_number (e.g., "1/2026") into 18-digit CrimeNo
    const serialMatch = rec.fir_number.match(/^(\d+)\/(\d+)$/);
    const serialNum = serialMatch ? parseInt(serialMatch[1]) : count;
    const yearStr = serialMatch ? serialMatch[2] : '2026';
    const crimeNo = `10443000${String(uId).padStart(2, '0')}${yearStr}${String(serialNum).padStart(5, '0')}`;

    const cInfo = crimeTypes[rec.crime_type] || { headId: 2, subHeadId: 1 };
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
        policePersonId: officer.employeeId,
        policeStationId: uId,
        caseCategoryId: catFir.caseCategoryId,
        gravityOffenceId: rec.crime_type === 'Assault' || rec.crime_type === 'Robbery' ? gravHeinous.gravityOffenceId : gravNonHeinous.gravityOffenceId,
        crimeMajorHeadId: cInfo.headId,
        crimeMinorHeadId: cInfo.subHeadId,
        caseStatusId: isClosed ? statusClosed.caseStatusId : statusOpen.caseStatusId,
        courtId: court.courtId,
        latitude: rec.latitude,
        longitude: rec.longitude,
        briefFacts: rec.case_notes
      }
    });

    // Add Accused
    if (rec.accused_name) {
      const existingAccused = await prisma.accused.findFirst({
        where: { caseMasterId: caseRec.caseMasterId, accusedName: rec.accused_name }
      });
      if (!existingAccused) {
        await prisma.accused.create({
          data: {
            caseMasterId: caseRec.caseMasterId,
            accusedName: rec.accused_name,
            ageYear: 28 + (count % 20),
            genderId: 1,
            personId: 'A1'
          }
        });
      }
    }
  }

  console.log(`✅ Successfully seeded database with ${count} cases and all lookup tables!`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
