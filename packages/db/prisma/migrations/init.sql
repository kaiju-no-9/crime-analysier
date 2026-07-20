-- Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- CreateTable
CREATE TABLE "CaseMaster" (
    "CaseMasterID" SERIAL NOT NULL,
    "CrimeNo" TEXT NOT NULL,
    "CaseNo" TEXT,
    "CrimeRegisteredDate" DATE NOT NULL,
    "PolicePersonID" INTEGER NOT NULL,
    "PoliceStationID" INTEGER NOT NULL,
    "CaseCategoryID" INTEGER NOT NULL,
    "GravityOffenceID" INTEGER NOT NULL,
    "CrimeMajorHeadID" INTEGER NOT NULL,
    "CrimeMinorHeadID" INTEGER NOT NULL,
    "CaseStatusID" INTEGER NOT NULL,
    "CourtID" INTEGER,
    "IncidentFromDate" TIMESTAMP(3),
    "IncidentToDate" TIMESTAMP(3),
    "InfoReceivedPSDate" TIMESTAMP(3),
    "latitude" DECIMAL(10,6),
    "longitude" DECIMAL(10,6),
    "BriefFacts" TEXT,

    CONSTRAINT "CaseMaster_pkey" PRIMARY KEY ("CaseMasterID")
);

-- CreateTable
CREATE TABLE "Accused" (
    "AccusedMasterID" SERIAL NOT NULL,
    "CaseMasterID" INTEGER NOT NULL,
    "AccusedName" TEXT NOT NULL,
    "AgeYear" INTEGER,
    "GenderID" INTEGER,
    "PersonID" TEXT,

    CONSTRAINT "Accused_pkey" PRIMARY KEY ("AccusedMasterID")
);

-- CreateTable
CREATE TABLE "Victim" (
    "VictimMasterID" SERIAL NOT NULL,
    "CaseMasterID" INTEGER NOT NULL,
    "VictimName" TEXT NOT NULL,
    "AgeYear" INTEGER,
    "GenderID" INTEGER,
    "VictimPolice" TEXT,

    CONSTRAINT "Victim_pkey" PRIMARY KEY ("VictimMasterID")
);

-- CreateTable
CREATE TABLE "ComplainantDetails" (
    "ComplainantID" SERIAL NOT NULL,
    "CaseMasterID" INTEGER NOT NULL,
    "ComplainantName" TEXT NOT NULL,
    "AgeYear" INTEGER,
    "OccupationID" INTEGER,
    "ReligionID" INTEGER,
    "CasteID" INTEGER,
    "GenderID" INTEGER,

    CONSTRAINT "ComplainantDetails_pkey" PRIMARY KEY ("ComplainantID")
);

-- CreateTable
CREATE TABLE "ArrestSurrender" (
    "ArrestSurrenderID" SERIAL NOT NULL,
    "CaseMasterID" INTEGER NOT NULL,
    "ArrestSurrenderTypeID" INTEGER,
    "ArrestSurrenderDate" DATE,
    "ArrestSurrenderStateId" INTEGER NOT NULL,
    "ArrestSurrenderDistrictId" INTEGER NOT NULL,
    "PoliceStationID" INTEGER NOT NULL,
    "IOID" INTEGER NOT NULL,
    "CourtID" INTEGER,
    "AccusedMasterID" INTEGER NOT NULL,
    "IsAccused" BOOLEAN,
    "IsComplainantAccused" BOOLEAN,

    CONSTRAINT "ArrestSurrender_pkey" PRIMARY KEY ("ArrestSurrenderID")
);

-- CreateTable
CREATE TABLE "inv_arrestsurrenderaccused" (
    "id" SERIAL NOT NULL,
    "ArrestSurrenderID" INTEGER NOT NULL,
    "AccusedMasterID" INTEGER NOT NULL,

    CONSTRAINT "inv_arrestsurrenderaccused_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActSectionAssociation" (
    "CaseMasterID" INTEGER NOT NULL,
    "ActID" TEXT NOT NULL,
    "SectionID" TEXT NOT NULL,
    "ActOrderID" INTEGER,
    "SectionOrderID" INTEGER,

    CONSTRAINT "ActSectionAssociation_pkey" PRIMARY KEY ("CaseMasterID","ActID","SectionID")
);

-- CreateTable
CREATE TABLE "ChargesheetDetails" (
    "CSID" SERIAL NOT NULL,
    "CaseMasterID" INTEGER NOT NULL,
    "csdate" TIMESTAMP(3),
    "cstype" CHAR(1),
    "PolicePersonID" INTEGER NOT NULL,

    CONSTRAINT "ChargesheetDetails_pkey" PRIMARY KEY ("CSID")
);

-- CreateTable
CREATE TABLE "Act" (
    "ActCode" TEXT NOT NULL,
    "ActDescription" TEXT,
    "ShortName" TEXT,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Act_pkey" PRIMARY KEY ("ActCode")
);

-- CreateTable
CREATE TABLE "Section" (
    "ActCode" TEXT NOT NULL,
    "SectionCode" TEXT NOT NULL,
    "SectionDescription" TEXT,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Section_pkey" PRIMARY KEY ("ActCode","SectionCode")
);

-- CreateTable
CREATE TABLE "CrimeHeadActSection" (
    "id" SERIAL NOT NULL,
    "CrimeHeadID" INTEGER NOT NULL,
    "ActCode" TEXT NOT NULL,
    "SectionCode" TEXT NOT NULL,

    CONSTRAINT "CrimeHeadActSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CrimeHead" (
    "CrimeHeadID" SERIAL NOT NULL,
    "CrimeGroupName" TEXT NOT NULL,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CrimeHead_pkey" PRIMARY KEY ("CrimeHeadID")
);

-- CreateTable
CREATE TABLE "CrimeSubHead" (
    "CrimeSubHeadID" SERIAL NOT NULL,
    "CrimeHeadID" INTEGER NOT NULL,
    "CrimeHeadName" TEXT NOT NULL,
    "SeqID" INTEGER,

    CONSTRAINT "CrimeSubHead_pkey" PRIMARY KEY ("CrimeSubHeadID")
);

-- CreateTable
CREATE TABLE "Employee" (
    "EmployeeID" SERIAL NOT NULL,
    "DistrictID" INTEGER NOT NULL,
    "UnitID" INTEGER NOT NULL,
    "RankID" INTEGER NOT NULL,
    "DesignationID" INTEGER NOT NULL,
    "KGID" TEXT NOT NULL,
    "FirstName" TEXT NOT NULL,
    "EmployeeDOB" DATE,
    "GenderID" INTEGER,
    "BloodGroupID" INTEGER,
    "PhysicallyChallenged" BOOLEAN,
    "AppointmentDate" DATE,

    CONSTRAINT "Employee_pkey" PRIMARY KEY ("EmployeeID")
);

-- CreateTable
CREATE TABLE "Rank" (
    "RankID" SERIAL NOT NULL,
    "RankName" TEXT NOT NULL,
    "Hierarchy" INTEGER,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Rank_pkey" PRIMARY KEY ("RankID")
);

-- CreateTable
CREATE TABLE "Designation" (
    "DesignationID" SERIAL NOT NULL,
    "DesignationName" TEXT NOT NULL,
    "Active" BOOLEAN NOT NULL DEFAULT true,
    "SortOrder" INTEGER,

    CONSTRAINT "Designation_pkey" PRIMARY KEY ("DesignationID")
);

-- CreateTable
CREATE TABLE "Unit" (
    "UnitID" SERIAL NOT NULL,
    "UnitName" TEXT NOT NULL,
    "TypeID" INTEGER NOT NULL,
    "ParentUnit" INTEGER,
    "NationalityID" INTEGER,
    "StateID" INTEGER NOT NULL,
    "DistrictID" INTEGER NOT NULL,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Unit_pkey" PRIMARY KEY ("UnitID")
);

-- CreateTable
CREATE TABLE "UnitType" (
    "UnitTypeID" SERIAL NOT NULL,
    "UnitTypeName" TEXT NOT NULL,
    "CityDistState" TEXT,
    "Hierarchy" INTEGER,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "UnitType_pkey" PRIMARY KEY ("UnitTypeID")
);

-- CreateTable
CREATE TABLE "District" (
    "DistrictID" SERIAL NOT NULL,
    "DistrictName" TEXT NOT NULL,
    "StateID" INTEGER NOT NULL,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "District_pkey" PRIMARY KEY ("DistrictID")
);

-- CreateTable
CREATE TABLE "State" (
    "StateID" SERIAL NOT NULL,
    "StateName" TEXT NOT NULL,
    "NationalityID" INTEGER,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "State_pkey" PRIMARY KEY ("StateID")
);

-- CreateTable
CREATE TABLE "Court" (
    "CourtID" SERIAL NOT NULL,
    "CourtName" TEXT NOT NULL,
    "DistrictID" INTEGER NOT NULL,
    "StateID" INTEGER NOT NULL,
    "Active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Court_pkey" PRIMARY KEY ("CourtID")
);

-- CreateTable
CREATE TABLE "CaseCategory" (
    "CaseCategoryID" SERIAL NOT NULL,
    "LookupValue" TEXT NOT NULL,

    CONSTRAINT "CaseCategory_pkey" PRIMARY KEY ("CaseCategoryID")
);

-- CreateTable
CREATE TABLE "GravityOffence" (
    "GravityOffenceID" SERIAL NOT NULL,
    "LookupValue" TEXT NOT NULL,

    CONSTRAINT "GravityOffence_pkey" PRIMARY KEY ("GravityOffenceID")
);

-- CreateTable
CREATE TABLE "CaseStatusMaster" (
    "CaseStatusID" SERIAL NOT NULL,
    "CaseStatusName" TEXT NOT NULL,

    CONSTRAINT "CaseStatusMaster_pkey" PRIMARY KEY ("CaseStatusID")
);

-- CreateTable
CREATE TABLE "CasteMaster" (
    "caste_master_id" SERIAL NOT NULL,
    "caste_master_name" TEXT NOT NULL,

    CONSTRAINT "CasteMaster_pkey" PRIMARY KEY ("caste_master_id")
);

-- CreateTable
CREATE TABLE "ReligionMaster" (
    "ReligionID" SERIAL NOT NULL,
    "ReligionName" TEXT NOT NULL,

    CONSTRAINT "ReligionMaster_pkey" PRIMARY KEY ("ReligionID")
);

-- CreateTable
CREATE TABLE "OccupationMaster" (
    "OccupationID" SERIAL NOT NULL,
    "OccupationName" TEXT NOT NULL,

    CONSTRAINT "OccupationMaster_pkey" PRIMARY KEY ("OccupationID")
);

-- CreateTable
CREATE TABLE "case_documents" (
    "doc_id" VARCHAR(50) NOT NULL,
    "case_master_id" INTEGER NOT NULL,
    "crime_no" VARCHAR(20) NOT NULL,
    "text_chunk" TEXT NOT NULL,
    "embedding" vector(768) NOT NULL,
    "chunk_index" INTEGER NOT NULL,
    "source_type" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_documents_pkey" PRIMARY KEY ("doc_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CaseMaster_CrimeNo_key" ON "CaseMaster"("CrimeNo");

-- CreateIndex
CREATE INDEX "CaseMaster_PoliceStationID_CrimeRegisteredDate_idx" ON "CaseMaster"("PoliceStationID", "CrimeRegisteredDate");

-- CreateIndex
CREATE INDEX "CaseMaster_CrimeMajorHeadID_idx" ON "CaseMaster"("CrimeMajorHeadID");

-- CreateIndex
CREATE INDEX "CaseMaster_CaseStatusID_idx" ON "CaseMaster"("CaseStatusID");

-- CreateIndex
CREATE INDEX "CaseMaster_CaseCategoryID_idx" ON "CaseMaster"("CaseCategoryID");

-- CreateIndex
CREATE INDEX "CaseMaster_latitude_longitude_idx" ON "CaseMaster"("latitude", "longitude");

-- CreateIndex
CREATE INDEX "Accused_AccusedName_idx" ON "Accused"("AccusedName");

-- CreateIndex
CREATE INDEX "Accused_CaseMasterID_idx" ON "Accused"("CaseMasterID");

-- CreateIndex
CREATE INDEX "Victim_VictimName_idx" ON "Victim"("VictimName");

-- CreateIndex
CREATE INDEX "Victim_CaseMasterID_idx" ON "Victim"("CaseMasterID");

-- CreateIndex
CREATE INDEX "ComplainantDetails_CaseMasterID_idx" ON "ComplainantDetails"("CaseMasterID");

-- CreateIndex
CREATE INDEX "ArrestSurrender_CaseMasterID_idx" ON "ArrestSurrender"("CaseMasterID");

-- CreateIndex
CREATE INDEX "ArrestSurrender_AccusedMasterID_idx" ON "ArrestSurrender"("AccusedMasterID");

-- CreateIndex
CREATE UNIQUE INDEX "inv_arrestsurrenderaccused_ArrestSurrenderID_AccusedMasterI_key" ON "inv_arrestsurrenderaccused"("ArrestSurrenderID", "AccusedMasterID");

-- CreateIndex
CREATE INDEX "ActSectionAssociation_CaseMasterID_ActID_idx" ON "ActSectionAssociation"("CaseMasterID", "ActID");

-- CreateIndex
CREATE UNIQUE INDEX "ChargesheetDetails_CaseMasterID_key" ON "ChargesheetDetails"("CaseMasterID");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_KGID_key" ON "Employee"("KGID");

-- CreateIndex
CREATE INDEX "Employee_UnitID_idx" ON "Employee"("UnitID");

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_PolicePersonID_fkey" FOREIGN KEY ("PolicePersonID") REFERENCES "Employee"("EmployeeID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_PoliceStationID_fkey" FOREIGN KEY ("PoliceStationID") REFERENCES "Unit"("UnitID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_CaseCategoryID_fkey" FOREIGN KEY ("CaseCategoryID") REFERENCES "CaseCategory"("CaseCategoryID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_GravityOffenceID_fkey" FOREIGN KEY ("GravityOffenceID") REFERENCES "GravityOffence"("GravityOffenceID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_CrimeMajorHeadID_fkey" FOREIGN KEY ("CrimeMajorHeadID") REFERENCES "CrimeHead"("CrimeHeadID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_CrimeMinorHeadID_fkey" FOREIGN KEY ("CrimeMinorHeadID") REFERENCES "CrimeSubHead"("CrimeSubHeadID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_CaseStatusID_fkey" FOREIGN KEY ("CaseStatusID") REFERENCES "CaseStatusMaster"("CaseStatusID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CaseMaster" ADD CONSTRAINT "CaseMaster_CourtID_fkey" FOREIGN KEY ("CourtID") REFERENCES "Court"("CourtID") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Accused" ADD CONSTRAINT "Accused_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Victim" ADD CONSTRAINT "Victim_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplainantDetails" ADD CONSTRAINT "ComplainantDetails_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplainantDetails" ADD CONSTRAINT "ComplainantDetails_OccupationID_fkey" FOREIGN KEY ("OccupationID") REFERENCES "OccupationMaster"("OccupationID") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplainantDetails" ADD CONSTRAINT "ComplainantDetails_ReligionID_fkey" FOREIGN KEY ("ReligionID") REFERENCES "ReligionMaster"("ReligionID") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComplainantDetails" ADD CONSTRAINT "ComplainantDetails_CasteID_fkey" FOREIGN KEY ("CasteID") REFERENCES "CasteMaster"("caste_master_id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_ArrestSurrenderStateId_fkey" FOREIGN KEY ("ArrestSurrenderStateId") REFERENCES "State"("StateID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_ArrestSurrenderDistrictId_fkey" FOREIGN KEY ("ArrestSurrenderDistrictId") REFERENCES "District"("DistrictID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_PoliceStationID_fkey" FOREIGN KEY ("PoliceStationID") REFERENCES "Unit"("UnitID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_IOID_fkey" FOREIGN KEY ("IOID") REFERENCES "Employee"("EmployeeID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_CourtID_fkey" FOREIGN KEY ("CourtID") REFERENCES "Court"("CourtID") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArrestSurrender" ADD CONSTRAINT "ArrestSurrender_AccusedMasterID_fkey" FOREIGN KEY ("AccusedMasterID") REFERENCES "Accused"("AccusedMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "inv_arrestsurrenderaccused" ADD CONSTRAINT "inv_arrestsurrenderaccused_ArrestSurrenderID_fkey" FOREIGN KEY ("ArrestSurrenderID") REFERENCES "ArrestSurrender"("ArrestSurrenderID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActSectionAssociation" ADD CONSTRAINT "ActSectionAssociation_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActSectionAssociation" ADD CONSTRAINT "ActSectionAssociation_ActID_fkey" FOREIGN KEY ("ActID") REFERENCES "Act"("ActCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActSectionAssociation" ADD CONSTRAINT "ActSectionAssociation_ActID_SectionID_fkey" FOREIGN KEY ("ActID", "SectionID") REFERENCES "Section"("ActCode", "SectionCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargesheetDetails" ADD CONSTRAINT "ChargesheetDetails_CaseMasterID_fkey" FOREIGN KEY ("CaseMasterID") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChargesheetDetails" ADD CONSTRAINT "ChargesheetDetails_PolicePersonID_fkey" FOREIGN KEY ("PolicePersonID") REFERENCES "Employee"("EmployeeID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Section" ADD CONSTRAINT "Section_ActCode_fkey" FOREIGN KEY ("ActCode") REFERENCES "Act"("ActCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrimeHeadActSection" ADD CONSTRAINT "CrimeHeadActSection_CrimeHeadID_fkey" FOREIGN KEY ("CrimeHeadID") REFERENCES "CrimeHead"("CrimeHeadID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrimeHeadActSection" ADD CONSTRAINT "CrimeHeadActSection_ActCode_fkey" FOREIGN KEY ("ActCode") REFERENCES "Act"("ActCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrimeHeadActSection" ADD CONSTRAINT "CrimeHeadActSection_ActCode_SectionCode_fkey" FOREIGN KEY ("ActCode", "SectionCode") REFERENCES "Section"("ActCode", "SectionCode") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CrimeSubHead" ADD CONSTRAINT "CrimeSubHead_CrimeHeadID_fkey" FOREIGN KEY ("CrimeHeadID") REFERENCES "CrimeHead"("CrimeHeadID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_DistrictID_fkey" FOREIGN KEY ("DistrictID") REFERENCES "District"("DistrictID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_UnitID_fkey" FOREIGN KEY ("UnitID") REFERENCES "Unit"("UnitID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_RankID_fkey" FOREIGN KEY ("RankID") REFERENCES "Rank"("RankID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_DesignationID_fkey" FOREIGN KEY ("DesignationID") REFERENCES "Designation"("DesignationID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_TypeID_fkey" FOREIGN KEY ("TypeID") REFERENCES "UnitType"("UnitTypeID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_StateID_fkey" FOREIGN KEY ("StateID") REFERENCES "State"("StateID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Unit" ADD CONSTRAINT "Unit_DistrictID_fkey" FOREIGN KEY ("DistrictID") REFERENCES "District"("DistrictID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "District" ADD CONSTRAINT "District_StateID_fkey" FOREIGN KEY ("StateID") REFERENCES "State"("StateID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Court" ADD CONSTRAINT "Court_DistrictID_fkey" FOREIGN KEY ("DistrictID") REFERENCES "District"("DistrictID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Court" ADD CONSTRAINT "Court_StateID_fkey" FOREIGN KEY ("StateID") REFERENCES "State"("StateID") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_documents" ADD CONSTRAINT "case_documents_case_master_id_fkey" FOREIGN KEY ("case_master_id") REFERENCES "CaseMaster"("CaseMasterID") ON DELETE RESTRICT ON UPDATE CASCADE;
-- CreateTable
CREATE TABLE "chat_sessions" (
    "chat_session_id" UUID NOT NULL,
    "user_id" TEXT NOT NULL,
    "language" VARCHAR(5) NOT NULL DEFAULT 'en',
    "title" VARCHAR(255),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_sessions_pkey" PRIMARY KEY ("chat_session_id")
);

-- CreateTable
CREATE TABLE "chat_messages" (
    "chat_message_id" SERIAL NOT NULL,
    "chat_session_id" UUID NOT NULL,
    "role" VARCHAR(20) NOT NULL,
    "content" TEXT NOT NULL,
    "source_type" VARCHAR(50),
    "citations" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_messages_pkey" PRIMARY KEY ("chat_message_id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "audit_log_id" SERIAL NOT NULL,
    "user_id" TEXT NOT NULL,
    "email" VARCHAR(255),
    "action" VARCHAR(100) NOT NULL,
    "resource" VARCHAR(100),
    "resource_id" VARCHAR(100),
    "details" JSONB,
    "ip_address" VARCHAR(45),
    "user_agent" VARCHAR(500),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("audit_log_id")
);

-- CreateIndex
CREATE INDEX "chat_sessions_user_id_idx" ON "chat_sessions"("user_id");

-- CreateIndex
CREATE INDEX "chat_messages_chat_session_id_idx" ON "chat_messages"("chat_session_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- AddForeignKey
ALTER TABLE "chat_messages" ADD CONSTRAINT "chat_messages_chat_session_id_fkey" FOREIGN KEY ("chat_session_id") REFERENCES "chat_sessions"("chat_session_id") ON DELETE CASCADE ON UPDATE CASCADE;
