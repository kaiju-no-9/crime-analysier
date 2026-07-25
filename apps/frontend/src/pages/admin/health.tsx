import { Helmet } from 'react-helmet-async';
import { PiArrowsClockwise, PiDatabase, PiFolder, PiUsers, PiChatTeardropText, PiFileText } from 'react-icons/pi';

export default function SystemHealth() {
  const services = [
    { name: 'Core Database', icon: PiDatabase, status: 'OK', latency: 12, records: '1.2M', desc: 'Main PostgreSQL instance' },
    { name: 'Case Index', icon: PiFolder, status: 'OK', latency: 45, records: '450K', desc: 'Elasticsearch document store' },
    { name: 'Directory (Keycloak)', icon: PiUsers, status: 'OK', latency: 85, records: '12K', desc: 'Authentication provider' },
    { name: 'Inference Engine', icon: PiChatTeardropText, status: 'WARN', latency: 1250, records: '-', desc: 'LLM RAG backend' },
    { name: 'Audit Log Stream', icon: PiFileText, status: 'OK', latency: 5, records: '8.4M', desc: 'Kafka event stream' }
  ];

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      <Helmet>
        <title>System Health — CACIP Admin</title>
        <meta name="description" content="Real-time service health diagnostics across database, case index, employee records, chat sessions, and audit log systems." />
        <meta property="og:title" content="System Health — CACIP Admin" />
        <meta property="og:description" content="Service health monitoring for the Karnataka State Police crime analytics platform." />
      </Helmet>
      <div className="flex justify-between items-end mb-2">
        <div>
          <h1 className="text-2xl font-bold">System Health</h1>
          <p className="text-sm text-muted-foreground mt-1">Infrastructure status and latencies</p>
        </div>
        <button className="h-9 px-4 rounded-md bg-secondary text-secondary-foreground hover:bg-muted text-sm font-medium flex items-center gap-2 transition-colors">
          <PiArrowsClockwise /> Refresh
        </button>
      </div>

      <div className="text-xs text-muted-foreground font-mono mb-6">
        Last checked: {new Date().toISOString()}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map(svc => (
          <div key={svc.name} className="bg-card border border-border rounded-xl p-5 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-muted-foreground">
                  <svc.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground leading-tight">{svc.name}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{svc.desc}</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-2 gap-4 mt-6">
              <div>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Status</div>
                <div className="flex items-center gap-2 text-sm font-bold">
                  <div className={`w-2.5 h-2.5 rounded-full ${svc.status === 'OK' ? 'bg-success' : 'bg-warning animate-pulse'}`}></div>
                  {svc.status}
                </div>
              </div>
              <div>
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Latency</div>
                <div className="text-sm font-mono tabular-nums">{svc.latency} ms</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
