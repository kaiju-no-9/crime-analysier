import { 
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, 
  ResponsiveContainer, PieChart, Pie, Cell, RadialBarChart, RadialBar, Legend
} from "recharts";
import { AlertCircle } from "lucide-react";

const scatterData = [
  { ward: 'W-01', crimeRate: 120, literacy: 85, pop: 40000 },
  { ward: 'W-02', crimeRate: 200, literacy: 72, pop: 55000 },
  { ward: 'W-03', crimeRate: 80, literacy: 92, pop: 35000 },
  { ward: 'W-04', crimeRate: 250, literacy: 65, pop: 60000 },
  { ward: 'W-05', crimeRate: 150, literacy: 80, pop: 45000 },
  { ward: 'W-06', crimeRate: 190, literacy: 75, pop: 50000 },
  { ward: 'W-07', crimeRate: 90, literacy: 88, pop: 38000 },
  { ward: 'W-08', crimeRate: 300, literacy: 60, pop: 70000 },
];

const timeOfDayData = [
  { name: '00:00 - 04:00', cases: 150, fill: 'hsl(var(--chart-5))' },
  { name: '04:00 - 08:00', cases: 80, fill: 'hsl(var(--chart-2))' },
  { name: '08:00 - 12:00', cases: 120, fill: 'hsl(var(--chart-3))' },
  { name: '12:00 - 16:00', cases: 180, fill: 'hsl(var(--chart-4))' },
  { name: '16:00 - 20:00', cases: 250, fill: 'hsl(var(--primary))' },
  { name: '20:00 - 24:00', cases: 320, fill: 'hsl(var(--chart-1))' },
];

const genderData = [
  { name: 'Male Accused', value: 8200 },
  { name: 'Female Accused', value: 1100 },
  { name: 'Other', value: 50 },
];
const COLORS = ['hsl(var(--primary))', 'hsl(var(--chart-5))', 'hsl(var(--muted-foreground))'];

export default function DemographicsDashboard() {
  return (
    <div className="flex flex-col h-full bg-background overflow-auto">
      <div className="p-4 border-b border-border bg-card shrink-0">
        <h2 className="font-semibold">Socio-Demographic Analytics</h2>
        <div className="mt-2 flex items-center gap-2 p-2 bg-amber-500/10 border border-amber-500/20 rounded text-xs text-amber-700 dark:text-amber-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <p>Aggregate statistics only. No individual identifiers shown. Correlation does not imply causation.</p>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-1">Crime Rate vs Literacy Rate by Ward</h3>
          <p className="text-xs text-muted-foreground mb-3">Bubble size represents population</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 5, right: 20, bottom: 20, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" dataKey="literacy" name="Literacy %" unit="%" stroke="hsl(var(--muted-foreground))" domain={['auto', 'auto']} fontSize={11} />
                <YAxis type="number" dataKey="crimeRate" name="Crime Rate" unit="/10k" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <RechartsTooltip cursor={{strokeDasharray: '3 3'}} contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '6px', fontSize: '12px' }} />
                <Scatter name="Wards" data={scatterData} fill="hsl(var(--primary))" fillOpacity={0.6} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Incidents by Time of Day</h3>
          <div className="h-64 w-full flex justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart cx="50%" cy="50%" innerRadius="20%" outerRadius="100%" barSize={12} data={timeOfDayData}>
                <RadialBar
                  label={{ position: 'insideStart', fill: '#fff', fontSize: 10 }}
                  background={{ fill: 'hsl(var(--muted))' }}
                  dataKey="cases"
                />
                <Legend iconSize={8} layout="vertical" verticalAlign="middle" wrapperStyle={{ right: 0, fontSize: '11px' }} />
                <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '6px', fontSize: '12px' }} />
              </RadialBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-card border border-border rounded-lg p-4">
          <h3 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">Accused by Gender</h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={genderData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                  stroke="none"
                >
                  {genderData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <RechartsTooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', borderColor: 'hsl(var(--border))', borderRadius: '6px', fontSize: '12px' }} />
                <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: '11px' }}/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
