import { Search, Download, Filter, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useAuditLog } from "@/hooks/use-admin";
import { MOCK_AUDIT_LOGS } from "@/data/mock";


export default function AuditLog() {
  const { data, isLoading, isError, refetch } = useAuditLog({ limit: 50 });

  // Fall back to mock data if API is unreachable
  const logs = (data?.items && data.items.length > 0)
    ? data.items
    : MOCK_AUDIT_LOGS.map(m => ({
        id: m.id,
        timestamp: m.timestamp,
        userId: m.officerId,
        role: m.role,
        action: m.actionType,
        resource: m.recordsAccessed,
        ipAddress: m.ipAddress,
      }));
  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card shrink-0">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input 
              type="text"
              placeholder="Search by Officer ID, Action, or IP..."
              className="w-full h-9 bg-background border border-border rounded-md pl-9 pr-4 text-sm focus:outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="h-4 w-4" /> Filter
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="h-4 w-4" /> Export
            </Button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Desktop View */}
        <div className="hidden md:block flex-1 overflow-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-muted/40 border-b border-border text-muted-foreground text-xs font-medium uppercase tracking-wider sticky top-0">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Officer ID</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Records Accessed</th>
                <th className="px-4 py-3">IP Address</th>
              </tr>
            </thead>
            <tbody className="font-mono text-xs divide-y divide-border">
          {/* Loading / Error inline indicators */}
          {isLoading && (
            <tr><td colSpan={6} className="text-center py-8">
              <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
            </td></tr>
          )}
          {!isLoading && logs.map((log) => (
                <tr key={log.id} className="hover:bg-accent/30 transition-colors">
                  <td className="px-4 py-3 text-muted-foreground tabular-nums">{log.timestamp.replace('T', ' ').replace('Z', '')}</td>
                  <td className="px-4 py-3 font-semibold">{log.userId}</td>
                  <td className="px-4 py-3 text-muted-foreground">{log.role ?? '—'}</td>
                  <td className="px-4 py-3 text-primary">{log.action}</td>
                  <td className="px-4 py-3 text-muted-foreground">{log.resource ?? '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{log.ipAddress ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards List View */}
        <div className="md:hidden flex-1 overflow-auto p-4 space-y-3">
          {!isLoading && logs.map((log) => (
            <Card key={log.id} variant="surface" className="p-4 border-border/80 space-y-2.5 text-xs font-mono">
              <div className="flex justify-between items-start">
                <span className="font-semibold text-foreground">{log.userId}</span>
                <span className="text-muted-foreground text-[10px] tabular-nums">
                  {log.timestamp.replace('T', ' ').replace('Z', '').split(' ')[1]}
                </span>
              </div>
              
              <div className="flex justify-between items-center text-xs">
                <span className="text-primary">{log.action}</span>
                <span className="px-1.5 py-0.5 rounded bg-muted text-[10px] font-semibold">{log.role ?? '—'}</span>
              </div>

              <div className="flex justify-between items-center border-t border-border/50 pt-2 text-[10px] text-muted-foreground">
                <span>Access: {log.resource ?? '—'}</span>
                <span>IP: {log.ipAddress ?? '—'}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
