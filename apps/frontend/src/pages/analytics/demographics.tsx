import { Helmet } from 'react-helmet-async';
import { PiUsers, PiChartPieSlice, PiChartBar } from 'react-icons/pi';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const occData = [
  { name: 'Unemployed', value: 340 },
  { name: 'Laborer', value: 210 },
  { name: 'Business', value: 150 },
  { name: 'Driver', value: 120 },
  { name: 'Student', value: 85 },
];

const relData = [
  { name: 'Hindu', value: 650 },
  { name: 'Muslim', value: 220 },
  { name: 'Christian', value: 80 },
  { name: 'Other', value: 45 },
];

const COLORS = ['#1F4E92', '#3E8FB0', '#C98A1D', '#C2453A', '#2F9E5B'];

export default function Demographics() {
  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet>
        <title>Demographics — CACIP</title>
        <meta name="description" content="Complainant demographic breakdown by occupation, religion, and caste. Filter by district and date range to identify vulnerable populations." />
        <meta property="og:title" content="Demographics — CACIP" />
        <meta property="og:description" content="Complainant demographic analysis for Karnataka State Police policy and resource planning." />
      </Helmet>
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-card p-6 rounded-xl border border-border shadow-sm">
        <div>
          <h1 className="text-2xl font-bold">Demographic Analysis</h1>
          <p className="text-sm text-muted-foreground mt-1">Accused profiles across selected districts</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Profiled</div>
            <div className="text-3xl font-semibold tabular-nums text-primary">995</div>
          </div>
          <select className="h-10 px-3 rounded-md border border-input bg-background text-sm">
            <option>Last 6 Months</option>
            <option>Last Year</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Occupation Chart */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <PiChartBar className="text-muted-foreground h-5 w-5" />
            <h2 className="text-base font-semibold">By Occupation</h2>
          </div>
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occData} layout="vertical" margin={{ top: 5, right: 30, left: 40, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                <XAxis type="number" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="var(--color-muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <RechartsTooltip cursor={{fill: 'var(--color-muted)'}} contentStyle={{ borderRadius: '8px' }} />
                <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 4, 4, 0]} barSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Religion Chart */}
        <div className="bg-card border border-border rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <PiChartPieSlice className="text-muted-foreground h-5 w-5" />
            <h2 className="text-base font-semibold">By Religion</h2>
          </div>
          <div className="h-[300px] w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={relData}
                  cx="50%"
                  cy="50%"
                  innerRadius={80}
                  outerRadius={120}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {relData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ borderRadius: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex justify-center gap-6 mt-2 text-sm text-muted-foreground">
            {relData.map((entry, idx) => (
              <span key={entry.name} className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx] }}></div>
                {entry.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
