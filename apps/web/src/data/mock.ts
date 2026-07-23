export const MOCK_CASES = [
  {
    id: "104430006202600001",
    crimeNo: "1044/2026",
    station: "Koramangala PS",
    district: "Bengaluru City",
    crimeType: "Theft",
    status: "Under Investigation",
    date: "2026-03-12T08:30:00Z",
    sections: ["BNS 303", "BNS 305"],
    description: "Theft of electronics from a residential apartment during daytime.",
    accusedCount: 2
  },
  {
    id: "104430006202600002",
    crimeNo: "1045/2026",
    station: "Whitefield PS",
    district: "Bengaluru City",
    crimeType: "Robbery",
    status: "Chargesheeted",
    date: "2026-03-10T22:15:00Z",
    sections: ["BNS 309", "BNS 310"],
    description: "Armed robbery at a local jewelry store.",
    accusedCount: 3
  },
  {
    id: "104430006202600003",
    crimeNo: "1046/2026",
    station: "Indiranagar PS",
    district: "Bengaluru City",
    crimeType: "NDPS",
    status: "Disposed",
    date: "2026-02-28T14:45:00Z",
    sections: ["NDPS 21(b)"],
    description: "Seizure of 50g of synthetic drugs during vehicle check.",
    accusedCount: 1
  },
  {
    id: "104430006202600004",
    crimeNo: "1047/2026",
    station: "Madiwala PS",
    district: "Bengaluru City",
    crimeType: "Assault",
    status: "Under Investigation",
    date: "2026-03-15T19:20:00Z",
    sections: ["BNS 115", "BNS 118"],
    description: "Street altercation resulting in grievous hurt.",
    accusedCount: 4
  },
  {
    id: "104430006202600005",
    crimeNo: "1048/2026",
    station: "Jayanagar PS",
    district: "Bengaluru City",
    crimeType: "Cheating",
    status: "Under Investigation",
    date: "2026-03-01T10:00:00Z",
    sections: ["BNS 316", "BNS 318"],
    description: "Online investment fraud amounting to Rs. 25 Lakhs.",
    accusedCount: 2
  },
  {
    id: "104430006202600006",
    crimeNo: "1049/2026",
    station: "Electronic City PS",
    district: "Bengaluru City",
    crimeType: "Cyber Crime",
    status: "Rejected",
    date: "2026-01-15T11:30:00Z",
    sections: ["IT Act 66D"],
    description: "Phishing attack targeting corporate employees.",
    accusedCount: 0
  },
  {
    id: "104430006202600007",
    crimeNo: "1050/2026",
    station: "HSR Layout PS",
    district: "Bengaluru City",
    crimeType: "Murder",
    status: "Chargesheeted",
    date: "2025-11-20T02:15:00Z",
    sections: ["BNS 101", "BNS 103"],
    description: "Homicide over property dispute.",
    accusedCount: 2
  },
  {
    id: "104430006202600008",
    crimeNo: "1051/2026",
    station: "Koramangala PS",
    district: "Bengaluru City",
    crimeType: "Theft",
    status: "Under Investigation",
    date: "2026-03-16T15:00:00Z",
    sections: ["BNS 303"],
    description: "Vehicle theft from commercial parking lot.",
    accusedCount: 1
  },
  {
    id: "104430006202600009",
    crimeNo: "1052/2026",
    station: "Marathahalli PS",
    district: "Bengaluru City",
    crimeType: "Extortion",
    status: "Disposed",
    date: "2025-09-05T20:45:00Z",
    sections: ["BNS 308"],
    description: "Extortion by local gang members.",
    accusedCount: 5
  },
  {
    id: "104430006202600010",
    crimeNo: "1053/2026",
    station: "Bellandur PS",
    district: "Bengaluru City",
    crimeType: "Cheating",
    status: "Under Investigation",
    date: "2026-03-05T09:15:00Z",
    sections: ["BNS 316"],
    description: "Real estate fraud involving duplicate land titles.",
    accusedCount: 3
  }
];

export const MOCK_PERSONS = [
  { id: "P-1001", name: "Ramesh Gowda", role: "Accused", dob: "1985-04-12", address: "BTM Layout, Bengaluru", riskScore: 85 },
  { id: "P-1002", name: "Syed Imran", role: "Accused", dob: "1990-11-23", address: "Shivajinagar, Bengaluru", riskScore: 65 },
  { id: "P-1003", name: "Priya Kumar", role: "Victim", dob: "1992-06-15", address: "Koramangala, Bengaluru", riskScore: 0 },
  { id: "P-1004", name: "Venkatesh Rao", role: "Complainant", dob: "1978-01-30", address: "Jayanagar, Bengaluru", riskScore: 0 },
  { id: "P-1005", name: "Mohammed Ali", role: "Accused", dob: "1988-09-05", address: "Frazer Town, Bengaluru", riskScore: 92 },
  { id: "P-1006", name: "Lakshmi Narayan", role: "Victim", dob: "1965-12-10", address: "Malleswaram, Bengaluru", riskScore: 0 },
  { id: "P-1007", name: "Kiran Shetty", role: "Accused", dob: "1995-03-22", address: "Whitefield, Bengaluru", riskScore: 40 },
  { id: "P-1008", name: "Suresh Babu", role: "Accused", dob: "1982-08-18", address: "Peenya, Bengaluru", riskScore: 78 },
  { id: "P-1009", name: "Anita Desai", role: "Complainant", dob: "1989-05-27", address: "Indiranagar, Bengaluru", riskScore: 0 },
  { id: "P-1010", name: "Raju", role: "Accused", dob: "1998-02-14", address: "KR Puram, Bengaluru", riskScore: 55 }
];

export const MOCK_OFFICERS = [
  { id: "O-5000", name: "System Administrator (Dev Test)", rank: "DG&IGP", station: "KSP HQ / Tech Cell", role: "SuperAdmin", status: "Active", lastLogin: "2026-03-17T10:30:00Z" },
  { id: "O-5001", name: "Ashok Kumar", rank: "PI", station: "Koramangala PS", role: "Investigator", status: "Active", lastLogin: "2026-03-17T08:00:00Z" },
  { id: "O-5002", name: "Meena R", rank: "PSI", station: "Whitefield PS", role: "Investigator", status: "Active", lastLogin: "2026-03-17T07:45:00Z" },
  { id: "O-5003", name: "Vijay Singh", rank: "DySP", station: "Bengaluru South", role: "Supervisor", status: "Active", lastLogin: "2026-03-17T09:15:00Z" },
  { id: "O-5004", name: "Nandini S", rank: "SI", station: "CCB", role: "Analyst", status: "Active", lastLogin: "2026-03-16T18:30:00Z" },
  { id: "O-5005", name: "Prakash M", rank: "ACP", station: "Bengaluru East", role: "Policymaker", status: "Active", lastLogin: "2026-03-17T10:00:00Z" }
];

export const MOCK_CHAT_HISTORY = [
  {
    role: "user",
    content: "Summarize theft cases registered in Bengaluru South last week.",
    timestamp: "2026-03-17T10:05:00Z"
  },
  {
    role: "ai",
    content: "There were 14 theft cases registered in Bengaluru South last week. The most prominent one is [CrimeNo: 1044/2026] registered at Koramangala PS, involving 2 accused. Another notable incident is [CrimeNo: 1051/2026] involving a vehicle theft.",
    citations: ["104430006202600001", "104430006202600008"],
    timestamp: "2026-03-17T10:05:05Z"
  },
  {
    role: "user",
    content: "Are there any known associates for the accused in 1044/2026?",
    timestamp: "2026-03-17T10:06:00Z"
  },
  {
    role: "ai",
    content: "Yes, in [CrimeNo: 1044/2026], [Accused: P-1001] (Ramesh Gowda) was apprehended along with [Accused: P-1002] (Syed Imran). Both have prior records under [Section: BNS 303].",
    citations: ["P-1001", "P-1002", "104430006202600001"],
    timestamp: "2026-03-17T10:06:08Z"
  }
];

export const MOCK_AUDIT_LOGS = [
  { id: "A-001", timestamp: "2026-03-17T09:45:12Z", officerId: "O-5001", role: "Investigator", actionType: "View Case", recordsAccessed: "1044/2026", ipAddress: "10.0.4.15" },
  { id: "A-002", timestamp: "2026-03-17T09:50:05Z", officerId: "O-5003", role: "Supervisor", actionType: "Risk Override", recordsAccessed: "P-1001", ipAddress: "10.0.5.22" },
  { id: "A-003", timestamp: "2026-03-17T10:05:00Z", officerId: "O-5004", role: "Analyst", actionType: "Network Search", recordsAccessed: "P-1002, 1045/2026", ipAddress: "10.0.2.88" },
  { id: "A-004", timestamp: "2026-03-17T10:12:30Z", officerId: "O-5005", role: "Policymaker", actionType: "Export Report", recordsAccessed: "Demographics", ipAddress: "10.0.1.10" },
  { id: "A-005", timestamp: "2026-03-17T10:15:45Z", officerId: "O-5001", role: "Investigator", actionType: "Update Status", recordsAccessed: "1046/2026", ipAddress: "10.0.4.15" }
];
