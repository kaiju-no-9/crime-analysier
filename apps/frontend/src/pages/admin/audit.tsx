import { Helmet } from 'react-helmet-async';
import { mockAuditLogs } from '@/lib/mock-data';
import { PiDownloadSimple } from 'react-icons/pi';

export default function AuditLog() {
  return (
    <div className="p-6 max-w-[1400px] mx-auto h-full flex flex-col">
      <Helmet>
        <title>Audit Log — CACIP Admin</title>
        <meta name="description" content="System audit log of all user actions, data modifications, and access events. Filter by user, action type, and date range." />
        <meta property="og:title" content="Audit Log — CACIP Admin" />
        <meta property="og:description" content="Operational audit trail for Karnataka State Police platform administrators and supervisors." />
      </Helmet>
      <div className="flex justify-between items-end mb-6 shrink-0">
        <div>
          <h1 className="text-2xl font-bold">System Audit Log</h1>
          <p className="text-sm text-muted-foreground mt-1">Immutable record of all user actions</p>
        </div>
        <div className="flex items-center gap-3">
          <select className="h-9 px-3 rounded-md border border-input bg-background text-sm">
            <option>All Actions</option>
            <option>VIEW</option>
            <option>UPDATE</option>
            <option>EXPORT</option>
          </select>
          <button 
            className="h-9 px-4 rounded-md border border-input bg-card hover:bg-muted text-sm font-medium flex items-center gap-2 transition-colors"
            onClick={() => alert("501 Not Implemented")}
          >
            <PiDownloadSimple /> Export CSV
          </button>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg shadow-sm flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead className="sticky top-0 bg-muted/95 backdrop-blur z-10">
              <tr className="border-b border-border">
                <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[180px]">Timestamp (UTC)</th>
                <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[120px]">User ID</th>
                <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[100px]">Action</th>
                <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[100px]">Entity</th>
                <th className="px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {mockAuditLogs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/30 transition-colors">
                  <td className="px-5 py-3 text-sm tabular-nums text-muted-foreground">
                    {log.timestamp.replace('T', ' ').replace('Z', '')}
                  </td>
                  <td className="px-5 py-3 font-mono text-[13px]">{log.userId}</td>
                  <td className="px-5 py-3">
                    <span className="text-xs font-bold bg-secondary text-secondary-foreground px-2 py-0.5 rounded-sm">
                      {log.action}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-sm">{log.entity}</td>
                  <td className="px-5 py-3 text-sm font-mono text-muted-foreground truncate max-w-[400px]">
                    {log.details}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
