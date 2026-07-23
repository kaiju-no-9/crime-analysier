import { Search, Plus, UserCog, Users, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Card } from "@/components/ui/card";
import { useUsers } from "@/hooks/use-admin";
import { MOCK_OFFICERS } from "@/data/mock";


export default function UsersList() {
  const { data, isLoading } = useUsers({ limit: 50 });

  // Fall back to static mock officers when API is offline
  const users = (data?.items && data.items.length > 0)
    ? data.items
    : MOCK_OFFICERS.map(o => ({
        id: o.id,
        name: o.name,
        email: `${o.id.toLowerCase()}@ksp.gov.in`,
        role: o.role,
        status: o.status,
        lastLogin: o.lastLogin,
        rank: o.rank,
        station: o.station,
      }));
  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="p-4 md:p-5 border-b border-border bg-card/80 backdrop-blur-md shrink-0 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="font-bold text-lg text-foreground flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" /> Personnel Management &amp; Role Directory
          </h1>
          <p className="text-xs text-muted-foreground">Manage authorized police officer accounts, access clearances, and active sessions.</p>
        </div>
        <Button size="sm" className="gap-2 shadow-sm">
          <Plus className="h-4 w-4" /> Add Officer
        </Button>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col p-4 md:p-5">
        <div className="mb-4 relative max-w-xs">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input 
            type="text"
            placeholder="Search by officer name, ID, or rank..."
            className="w-full h-9 bg-background border border-border rounded-lg pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>

        {/* Desktop Table View */}
        <div className="hidden lg:block flex-1 overflow-auto">
          <Card variant="surface" className="overflow-hidden border-border/80 shadow-sm">
            <table className="w-full text-sm text-left border-collapse">
              <thead className="bg-muted/60 border-b border-border text-muted-foreground text-xs font-bold uppercase tracking-wider sticky top-0 backdrop-blur-md">
                <tr>
                  <th className="px-4 py-3.5">Officer ID</th>
                  <th className="px-4 py-3.5">Name</th>
                  <th className="px-4 py-3.5">Rank</th>
                  <th className="px-4 py-3.5">Station</th>
                  <th className="px-4 py-3.5">Role Mode</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Last Login</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {isLoading ? (
                  <tr><td colSpan={7} className="text-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-primary mx-auto" />
                  </td></tr>
                ) : users.map((u) => (
                  <tr key={u.id} className="hover:bg-primary/5 transition-colors duration-150">
                    <td className="px-4 py-3.5 font-mono text-xs font-semibold text-primary">{u.id}</td>
                    <td className="px-4 py-3.5 font-semibold text-foreground">{u.name}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{(u as any).rank ?? '—'}</td>
                    <td className="px-4 py-3.5 text-muted-foreground">{(u as any).station ?? '—'}</td>
                    <td className="px-4 py-3.5">
                      <AstryxBadge variant="blue" size="sm">
                        {u.role}
                      </AstryxBadge>
                    </td>
                    <td className="px-4 py-3.5">
                      {u.status === 'Active' ? (
                        <AstryxBadge variant="green" size="sm" dot pulse>
                          Active
                        </AstryxBadge>
                      ) : (
                        <AstryxBadge variant="neutral" size="sm">
                          Offline
                        </AstryxBadge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-muted-foreground tabular-nums">
                      {u.lastLogin ? new Date(u.lastLogin).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' }) : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary">
                        <UserCog className="h-4 w-4" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        {/* Mobile/Tablet Cards List View */}
        <div className="lg:hidden flex-1 overflow-auto space-y-3">
          {users.map((u) => (
            <Card key={u.id} variant="surface" className="p-4 border-border/80 space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold text-sm text-foreground">{u.name}</h3>
                  <p className="text-xs font-mono text-primary mt-0.5">{u.id}</p>
                </div>
                {u.status === 'Active' ? (
                  <AstryxBadge variant="green" size="sm" dot pulse>Active</AstryxBadge>
                ) : (
                  <AstryxBadge variant="neutral" size="sm">Offline</AstryxBadge>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5 text-xs border-t border-border/50 pt-2 text-muted-foreground">
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/80 block">Rank</span>
                  <span className="font-medium text-foreground">{u.rank}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/80 block">Station</span>
                  <span className="font-medium text-foreground">{u.station}</span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/80 block">Clearance</span>
                  <span className="inline-block mt-0.5"><AstryxBadge variant="blue" size="sm">{u.role}</AstryxBadge></span>
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-muted-foreground/80 block">Last Active</span>
                  <span className="font-medium text-foreground tabular-nums">
                  {new Date(u.lastLogin ?? '').toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end pt-2 border-t border-border/40">
                <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 h-8">
                  <UserCog className="h-4 w-4" /> Manage Account
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
