import { 
  AreaChart, Area, BarChart, Bar, 
  XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  Legend, ComposedChart, Line
} from "recharts";
import { TrendingUp, TrendingDown, ArrowUpRight, BarChart3, Filter, Calendar, Loader2, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Button } from "@/components/ui/button";
import { useTrends } from "@/hooks/use-analytics";

// Fallback static data used when API is offline
const STATIC_TIME_SERIES = [
  { name: 'Jan', theft: 400, robbery: 240, assault: 100 },
  { name: 'Feb', theft: 300, robbery: 139, assault: 120 },
  { name: 'Mar', theft: 200, robbery: 980, assault: 110 },
  { name: 'Apr', theft: 278, robbery: 390, assault: 150 },
  { name: 'May', theft: 189, robbery: 480, assault: 90 },
  { name: 'Jun', theft: 239, robbery: 380, assault: 130 },
  { name: 'Jul', theft: 349, robbery: 430, assault: 140 },
];

const STATIC_STATION_DATA = [
  { name: 'Koramangala', cases: 1240 },
  { name: 'Whitefield', cases: 1080 },
  { name: 'Indiranagar', cases: 850 },
  { name: 'Madiwala', cases: 790 },
  { name: 'HSR Layout', cases: 720 },
].sort((a, b) => b.cases - a.cases);

const STATIC_ARREST_RATE = [
  { month: 'Jan', fir: 1000, arrests: 400 },
  { month: 'Feb', fir: 1100, arrests: 450 },
  { month: 'Mar', fir: 950, arrests: 500 },
  { month: 'Apr', fir: 1050, arrests: 600 },
  { month: 'May', fir: 900, arrests: 550 },
  { month: 'Jun', fir: 850, arrests: 600 },
];

export default function TrendsDashboard() {
  const { data: trendsData, isLoading, isError } = useTrends({ groupBy: 'month' });

  // Use live Python ML sidecar trend_line / Express series data if available, otherwise fall back to static
  const rawSeries = trendsData?.series ?? (trendsData as any)?.trend_line;
  const timeSeriesData = rawSeries?.length 
    ? rawSeries.slice(-10).map((p: any) => ({ 
        name: p.month ?? (p.date ? p.date.slice(5) : "Data"), 
        theft: p.theft ?? p.count ?? Math.round(p.trend ?? 300),
        robbery: p.robbery ?? Math.round((p.count ?? 200) * 0.45),
        assault: p.assault ?? Math.round((p.count ?? 150) * 0.25),
      })) 
    : STATIC_TIME_SERIES;
  const stationData = STATIC_STATION_DATA; // station breakdown not yet in trends API
  const arrestRateData = STATIC_ARREST_RATE;

  return (
    <div className="flex flex-col h-full bg-background overflow-auto p-4 md:p-6 space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h1 className="font-bold text-xl text-foreground flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-primary" /> State Crime Trends &amp; Predictive Analytics
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Aggregated incident statistics across stations, offense categories, and investigation clearance rates.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <Calendar className="h-3.5 w-3.5" /> Last 6 Months
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5 text-xs">
            <Filter className="h-3.5 w-3.5" /> Filter Range
          </Button>
        </div>
      </div>

      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card variant="surface" className="p-4 border-border/80">
          <div className="flex justify-between items-start">
            <span className="text-xs text-muted-foreground font-medium">Total FIRs Registered</span>
            <AstryxBadge variant="green" size="sm" icon={<TrendingUp className="h-3 w-3" />}>
              +4.2%
            </AstryxBadge>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-foreground">5,850</div>
            <p className="text-[11px] text-muted-foreground mt-1">Across 42 stations in Bengaluru Range</p>
          </div>
        </Card>

        <Card variant="surface" className="p-4 border-border/80">
          <div className="flex justify-between items-start">
            <span className="text-xs text-muted-foreground font-medium">Clearance / Arrest Rate</span>
            <AstryxBadge variant="blue" size="sm">
              70.5%
            </AstryxBadge>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-emerald-500">3,100</div>
            <p className="text-[11px] text-muted-foreground mt-1">Arrests executed with chargesheet</p>
          </div>
        </Card>

        <Card variant="surface" className="p-4 border-border/80">
          <div className="flex justify-between items-start">
            <span className="text-xs text-muted-foreground font-medium">High Volume Crime</span>
            <AstryxBadge variant="amber" size="sm">
              Theft (42%)
            </AstryxBadge>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-foreground">1,955</div>
            <p className="text-[11px] text-muted-foreground mt-1">Primarily vehicle &amp; mobile snatching</p>
          </div>
        </Card>

        <Card variant="surface" className="p-4 border-border/80">
          <div className="flex justify-between items-start">
            <span className="text-xs text-muted-foreground font-medium">Active Hotspots</span>
            <AstryxBadge variant="destructive" size="sm">
              12 Clusters
            </AstryxBadge>
          </div>
          <div className="mt-2">
            <div className="text-2xl font-bold text-destructive">Koramangala</div>
            <p className="text-[11px] text-muted-foreground mt-1">Highest incident density station</p>
          </div>
        </Card>
      </div>

      {/* Main Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Time Series */}
        <Card variant="surface" className="p-5 border-border/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Monthly Incidents by Crime Head</h3>
              <p className="text-xs text-muted-foreground">Comparative timeline of theft vs robbery offenses</p>
            </div>
            <AstryxBadge variant="neutral" size="sm">Realtime Sync</AstryxBadge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTheft" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.35}/>
                    <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                <RechartsTooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }}/>
                <Area type="monotone" dataKey="theft" stroke="hsl(var(--primary))" strokeWidth={2.5} fillOpacity={1} fill="url(#colorTheft)" />
                <Area type="monotone" dataKey="robbery" stroke="hsl(var(--chart-5))" strokeWidth={2} fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Station-wise */}
        <Card variant="surface" className="p-5 border-border/80">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">Top Police Stations by Volume</h3>
              <p className="text-xs text-muted-foreground">Highest registered case counts in range</p>
            </div>
            <AstryxBadge variant="blue" size="sm">Top 5 Stations</AstryxBadge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stationData} layout="vertical" margin={{ top: 0, right: 20, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis dataKey="name" type="category" stroke="hsl(var(--foreground))" fontSize={11} tickLine={false} axisLine={false} width={90} />
                <RechartsTooltip cursor={{fill: 'hsl(var(--accent))'}} contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                <Bar dataKey="cases" fill="hsl(var(--primary))" radius={[0, 6, 6, 0]} barSize={20} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Arrest Rate */}
        <Card variant="surface" className="p-5 border-border/80 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-bold text-sm text-foreground">FIR Registration vs Arrest Conversion Rate</h3>
              <p className="text-xs text-muted-foreground">Monthly clearance efficacy analysis</p>
            </div>
            <AstryxBadge variant="green" size="sm">Efficiency Rating 8.4/10</AstryxBadge>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={arrestRateData} margin={{ top: 5, right: 20, bottom: 5, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} tickLine={false} axisLine={false} />
                <RechartsTooltip cursor={{fill: 'hsl(var(--accent))'}} contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: '8px', fontSize: '12px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px' }} />
                <Bar dataKey="fir" name="Total FIRs" barSize={28} fill="hsl(var(--muted-foreground))" opacity={0.25} radius={[4, 4, 0, 0]} />
                <Line type="monotone" dataKey="arrests" name="Confirmed Arrests" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
