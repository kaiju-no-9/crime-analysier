export type CaseStatus = 'Open' | 'Closed' | 'Pending' | 'Overdue';
export type ChargesheetStatus = 'Filed' | 'Pending' | 'Overdue';
export type CrimeCategory = 'THEFT' | 'NDPS' | 'IPC-302' | 'POCSO' | 'FRAUD' | 'ASSAULT';
export type CaseSeverity = 'High' | 'Medium' | 'Low';

export interface Case {
  id: string;
  crimeNo: string;
  category: CrimeCategory;
  status: CaseStatus;
  unit: string;
  registeredDate: string;
  accusedCount: number;
  officerId: string;
  district: string;
  severity: CaseSeverity;
  timeline: CaseEvent[];
  actsAndSections: string[];
  chargesheetStatus: ChargesheetStatus;
  narrative: string;
}

export interface CaseEvent {
  id: string;
  date: string;
  type: 'INCIDENT_START' | 'CASE_REGISTERED' | 'ARREST' | 'CHARGESHEET' | 'HEARING';
  description: string;
  completed: boolean;
}

export interface Person {
  id: string;
  name: string;
  age: number;
  role: 'Accused' | 'Victim' | 'Complainant';
  caseIds: string[];
  arrestCount?: number;
  occupation?: string;
  contact?: string;
  riskFlags?: string[];
  reviewed?: boolean;
}

export interface Employee {
  id: string;
  name: string;
  rank: string;
  unit: string;
  email: string;
  role: 'Officer' | 'Analyst' | 'Supervisor' | 'Admin';
  lastLogin: string;
}

export interface ChatSession {
  id: string;
  title: string;
  timestamp: string;
  messages: ChatMessage[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[]; // Crime Nos
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  userId: string;
  action: string;
  entity: string;
  details: string;
}

export const units = ['Koramangala PS', 'Indiranagar PS', 'HSR Layout PS', 'Whitefield PS', 'Jayanagar PS'];
export const districts = ['Bengaluru City', 'Mysuru City', 'Hubballi-Dharwad', 'Mangaluru City'];

export const mockCases: Case[] = [
  {
    id: 'c1',
    crimeNo: '0045/2026',
    category: 'THEFT',
    status: 'Open',
    unit: 'Koramangala PS',
    registeredDate: '2026-03-15T10:30:00Z',
    accusedCount: 2,
    officerId: 'e1',
    district: 'Bengaluru City',
    severity: 'Medium',
    actsAndSections: ['IPC 379', 'IPC 411'],
    chargesheetStatus: 'Pending',
    narrative: 'Complainant reported theft of two-wheeler parked near the market. CCTV footage shows two unidentified suspects.',
    timeline: [
      { id: 't1', date: '2026-03-14T18:00:00Z', type: 'INCIDENT_START', description: 'Vehicle reported missing', completed: true },
      { id: 't2', date: '2026-03-15T10:30:00Z', type: 'CASE_REGISTERED', description: 'FIR filed at Koramangala PS', completed: true },
      { id: 't3', date: '2026-03-20T00:00:00Z', type: 'ARREST', description: 'Suspects apprehended', completed: false }
    ]
  },
  {
    id: 'c2',
    crimeNo: '0112/2026',
    category: 'NDPS',
    status: 'Pending',
    unit: 'Indiranagar PS',
    registeredDate: '2026-04-02T14:15:00Z',
    accusedCount: 4,
    officerId: 'e2',
    district: 'Bengaluru City',
    severity: 'High',
    actsAndSections: ['NDPS 20(b)', 'NDPS 22(c)'],
    chargesheetStatus: 'Overdue',
    narrative: 'Raid conducted on a residential property. Commercial quantity of MDMA and Ganja seized. 4 persons taken into custody.',
    timeline: [
      { id: 't1', date: '2026-04-02T12:00:00Z', type: 'INCIDENT_START', description: 'Raid initiated based on intel', completed: true },
      { id: 't2', date: '2026-04-02T14:15:00Z', type: 'CASE_REGISTERED', description: 'Case registered', completed: true },
      { id: 't3', date: '2026-04-02T16:00:00Z', type: 'ARREST', description: '4 suspects arrested', completed: true },
      { id: 't4', date: '2026-04-10T00:00:00Z', type: 'CHARGESHEET', description: 'Chargesheet submission', completed: false }
    ]
  },
  {
    id: 'c3',
    crimeNo: '0089/2026',
    category: 'IPC-302',
    status: 'Closed',
    unit: 'HSR Layout PS',
    registeredDate: '2026-01-22T09:00:00Z',
    accusedCount: 1,
    officerId: 'e3',
    district: 'Bengaluru City',
    severity: 'High',
    actsAndSections: ['IPC 302', 'Arms Act 25'],
    chargesheetStatus: 'Filed',
    narrative: 'Victim found deceased with sharp force injuries. Suspect identified as known associate. Weapon recovered from suspect premises.',
    timeline: [
      { id: 't1', date: '2026-01-21T23:30:00Z', type: 'INCIDENT_START', description: 'Altercation reported', completed: true },
      { id: 't2', date: '2026-01-22T09:00:00Z', type: 'CASE_REGISTERED', description: 'Case registered', completed: true },
      { id: 't3', date: '2026-01-24T15:00:00Z', type: 'ARREST', description: 'Suspect apprehended', completed: true },
      { id: 't4', date: '2026-03-15T00:00:00Z', type: 'CHARGESHEET', description: 'Chargesheet filed', completed: true }
    ]
  },
  { id: 'c4', crimeNo: '0032/2026', category: 'POCSO', status: 'Open', unit: 'Whitefield PS', registeredDate: '2026-03-10T11:20:00Z', accusedCount: 1, officerId: 'e4', district: 'Bengaluru City', severity: 'High', actsAndSections: ['POCSO 4', 'POCSO 8'], chargesheetStatus: 'Pending', narrative: 'Complaint received from school authorities regarding inappropriate behavior by staff member.', timeline: [] },
  { id: 'c5', crimeNo: '0056/2026', category: 'FRAUD', status: 'Open', unit: 'Jayanagar PS', registeredDate: '2026-04-05T16:45:00Z', accusedCount: 3, officerId: 'e1', district: 'Bengaluru City', severity: 'Medium', actsAndSections: ['IPC 420', 'IT Act 66D'], chargesheetStatus: 'Pending', narrative: 'Financial fraud via phishing calls. Multiple victims reported.', timeline: [] }
];

// Extend for a total of 15 realistic mock cases
for(let i=6; i<=15; i++) {
  mockCases.push({
    id: `c${i}`,
    crimeNo: `00${20+i}/2026`,
    category: i % 3 === 0 ? 'THEFT' : (i % 2 === 0 ? 'ASSAULT' : 'FRAUD'),
    status: i % 4 === 0 ? 'Closed' : 'Open',
    unit: units[i % units.length],
    registeredDate: `2026-04-${String((i%30)+1).padStart(2, '0')}T10:00:00Z`,
    accusedCount: i % 3,
    officerId: `e${(i%4)+1}`,
    district: districts[i % districts.length],
    severity: i % 5 === 0 ? 'High' : 'Low',
    actsAndSections: ['IPC 323', 'IPC 504'],
    chargesheetStatus: i % 4 === 0 ? 'Filed' : 'Pending',
    narrative: 'Routine incident report filed for investigation.',
    timeline: []
  });
}

export const mockPersons: Person[] = [
  { id: 'p1', name: 'Ramesh Kumar', age: 34, role: 'Accused', caseIds: ['c1'], arrestCount: 3, occupation: 'Mechanic', riskFlags: ['Multiple vehicle thefts', 'Known associate of gang'], reviewed: false },
  { id: 'p2', name: 'Suresh D', age: 28, role: 'Accused', caseIds: ['c1'], arrestCount: 1, occupation: 'Unemployed' },
  { id: 'p3', name: 'Anil Reddy', age: 45, role: 'Accused', caseIds: ['c2'], arrestCount: 0, riskFlags: ['Large network suspected'], reviewed: true },
  { id: 'p4', name: 'Vikram Singh', age: 39, role: 'Accused', caseIds: ['c3'], arrestCount: 5, occupation: 'Driver' },
  { id: 'p5', name: 'Mohammed Ali', age: 31, role: 'Accused', caseIds: ['c5'], arrestCount: 2, occupation: 'Business' },
  { id: 'p6', name: 'Priya M', age: 26, role: 'Victim', caseIds: ['c1', 'c5'], occupation: 'Software Engineer' },
  { id: 'p7', name: 'Siddharth S', age: 52, role: 'Complainant', caseIds: ['c1'], occupation: 'Shop Owner' },
  { id: 'p8', name: 'Kavita J', age: 41, role: 'Complainant', caseIds: ['c4'], occupation: 'Teacher' }
];

export const mockEmployees: Employee[] = [
  { id: 'e1', name: 'Arun Prakash', rank: 'Inspector', unit: 'Koramangala PS', email: 'arun.p@ksp.gov.in', role: 'Officer', lastLogin: '2026-05-15T08:30:00Z' },
  { id: 'e2', name: 'Deepa N', rank: 'Sub-Inspector', unit: 'Indiranagar PS', email: 'deepa.n@ksp.gov.in', role: 'Officer', lastLogin: '2026-05-14T18:45:00Z' },
  { id: 'e3', name: 'Ravi Shankar', rank: 'DySP', unit: 'Bengaluru East', email: 'ravi.s@ksp.gov.in', role: 'Supervisor', lastLogin: '2026-05-15T09:15:00Z' },
  { id: 'e4', name: 'Malini K', rank: 'Analyst', unit: 'State Intelligence', email: 'malini.k@ksp.gov.in', role: 'Analyst', lastLogin: '2026-05-15T10:00:00Z' }
];

export const mockChatSessions: ChatSession[] = [
  {
    id: 'cs1',
    title: 'Vehicle theft patterns in East Zone',
    timestamp: '2026-05-14T11:20:00Z',
    messages: [
      { id: 'm1', role: 'user', content: 'Show me recent two-wheeler thefts in Koramangala area over the last month.' },
      { id: 'm2', role: 'assistant', content: 'I found 12 incidents matching two-wheeler thefts in Koramangala PS limits in the last 30 days. Two of these are currently active investigations with identified suspects.', citations: ['0045/2026', '0032/2026'] }
    ]
  },
  {
    id: 'cs2',
    title: 'NDPS network analysis',
    timestamp: '2026-05-12T15:45:00Z',
    messages: [
      { id: 'm3', role: 'user', content: 'Connect accused Anil Reddy with any recent NDPS cases.' },
      { id: 'm4', role: 'assistant', content: 'Anil Reddy (Age 45) is currently linked as an accused in case 0112/2026 at Indiranagar PS. He has no prior NDPS charges in the system, but his associates have been flagged in earlier cases.', citations: ['0112/2026'] }
    ]
  },
  {
    id: 'cs3',
    title: 'Fraud suspect background',
    timestamp: '2026-05-10T09:10:00Z',
    messages: [
      { id: 'm5', role: 'user', content: 'Summarize the background of Mohammed Ali.' },
      { id: 'm6', role: 'assistant', content: 'Mohammed Ali is listed as an accused in financial fraud case 0056/2026. He has 2 prior arrests related to similar phishing schemes.', citations: ['0056/2026'] }
    ]
  }
];

export const mockAuditLogs: AuditLogEntry[] = Array.from({ length: 20 }).map((_, i) => ({
  id: `al${i}`,
  timestamp: `2026-05-${String(15 - Math.floor(i/4)).padStart(2, '0')}T${String(10 + (i%8)).padStart(2, '0')}:${String((i*7)%60).padStart(2, '0')}:00Z`,
  userId: `e${(i%4)+1}`,
  action: ['VIEW', 'EXPORT', 'UPDATE', 'SEARCH'][i%4],
  entity: ['Case', 'Person', 'Report', 'Chat'][i%4],
  details: i%4 === 2 ? 'Status updated to Closed' : `Accessed record ID ${100+i}`
}));

export const mockTrendData = [
  { month: 'Jan', THEFT: 120, NDPS: 45, ASSAULT: 80, FRAUD: 150 },
  { month: 'Feb', THEFT: 110, NDPS: 52, ASSAULT: 75, FRAUD: 140 },
  { month: 'Mar', THEFT: 140, NDPS: 48, ASSAULT: 95, FRAUD: 180 }, // Spike
  { month: 'Apr', THEFT: 125, NDPS: 55, ASSAULT: 85, FRAUD: 160 },
  { month: 'May', THEFT: 115, NDPS: 50, ASSAULT: 82, FRAUD: 155 },
  { month: 'Jun', THEFT: 105, NDPS: 42, ASSAULT: 78, FRAUD: 145 },
  { month: 'Jul', THEFT: 130, NDPS: 47, ASSAULT: 88, FRAUD: 165 },
  { month: 'Aug', THEFT: 122, NDPS: 51, ASSAULT: 84, FRAUD: 158 },
  { month: 'Sep', THEFT: 118, NDPS: 49, ASSAULT: 81, FRAUD: 152 },
  { month: 'Oct', THEFT: 135, NDPS: 54, ASSAULT: 92, FRAUD: 170 },
  { month: 'Nov', THEFT: 128, NDPS: 56, ASSAULT: 87, FRAUD: 162 },
  { month: 'Dec', THEFT: 112, NDPS: 46, ASSAULT: 79, FRAUD: 148 },
];
