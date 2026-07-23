import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Search, Filter, Download, FileText, Network, SlidersHorizontal, Loader2, AlertCircle, RefreshCw } from "lucide-react";
import { useState } from "react";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Card } from "@/components/ui/card";
import { useCasesList } from "@/hooks/use-cases";

export default function CaseSearch() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  // Debounce search input to avoid hammering the API on every keystroke
  const handleSearchChange = (value: string) => {
    setSearchTerm(value);
    clearTimeout((window as any).__caseSearchTimer);
    (window as any).__caseSearchTimer = setTimeout(() => setDebouncedSearch(value), 400);
  };

  const { data, isLoading, isError, refetch } = useCasesList({
    q: debouncedSearch || undefined,
    status: statusFilter !== "all" ? statusFilter : undefined,
    limit: 50,
  });

  const cases = data?.items ?? [];

  const getStatusBadge = (status: string) => {
    switch(status) {
      case "Under Investigation": return <AstryxBadge variant="blue" size="sm" dot>Under Investigation</AstryxBadge>;
      case "Chargesheeted": return <AstryxBadge variant="amber" size="sm">Chargesheeted</AstryxBadge>;
      case "Disposed": return <AstryxBadge variant="green" size="sm">Disposed</AstryxBadge>;
      case "Rejected": return <AstryxBadge variant="neutral" size="sm">Rejected</AstryxBadge>;
      default: return <AstryxBadge variant="neutral" size="sm">{status}</AstryxBadge>;
    }
  };

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header Bar */}
      <div className="p-4 md:p-5 border-b border-border bg-card/80 backdrop-blur-md shrink-0 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h1 className="font-bold text-lg text-foreground flex items-center gap-2">
              <FileText className="h-5 w-5 text-primary" /> State Crime Records Database
            </h1>
            <p className="text-xs text-muted-foreground">Search and filter active FIR files, chargesheets, and police station logs.</p>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => refetch()}>
              <RefreshCw className="h-3.5 w-3.5" /> Refresh
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="h-3.5 w-3.5" /> Export Data
            </Button>
          </div>
        </div>

        {/* Input & Quick Filter Pills */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input 
              type="text"
              placeholder="Search by CrimeNo, Station, Type, or Accused..."
              className="w-full h-9 bg-background border border-border rounded-lg pl-9 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              value={searchTerm}
              onChange={(e) => handleSearchChange(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {["all", "investigation", "chargesheeted", "disposed"].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold capitalize transition-all duration-150 whitespace-nowrap ${
                  statusFilter === st 
                    ? "bg-primary text-primary-foreground border-primary shadow-2xs" 
                    : "bg-muted/50 text-muted-foreground border-border hover:bg-accent hover:text-foreground"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* State: Loading */}
      {isLoading && (
        <div className="flex-1 flex items-center justify-center gap-3">
          <Loader2 className="h-6 w-6 text-primary animate-spin" />
          <span className="text-sm text-muted-foreground">Fetching cases from database...</span>
        </div>
      )}

      {/* State: Error */}
      {isError && (
        <div className="flex-1 flex flex-col items-center justify-center gap-4 p-8">
          <AlertCircle className="h-12 w-12 text-destructive/60" />
          <div className="text-center">
            <p className="font-semibold text-foreground">Unable to load cases</p>
            <p className="text-xs text-muted-foreground mt-1">The API server may be offline. Make sure the backend is running on port 3000.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-3.5 w-3.5 mr-1.5" /> Retry
          </Button>
        </div>
      )}

      {/* Table Data Grid */}
      {!isLoading && !isError && (
        <div className="flex-1 overflow-hidden flex flex-col">
          {/* Desktop Table View */}
          <div className="hidden md:block flex-1 overflow-auto p-4 md:p-5">
            <Card variant="surface" className="overflow-hidden border-border/80 shadow-sm">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-muted/60 border-b border-border text-muted-foreground text-xs font-bold uppercase tracking-wider sticky top-0 backdrop-blur-md">
                  <tr>
                    <th className="px-4 py-3.5">Crime No</th>
                    <th className="px-4 py-3.5">Date Registered</th>
                    <th className="px-4 py-3.5">Crime Head</th>
                    <th className="px-4 py-3.5">Police Station</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Accused Count</th>
                    <th className="px-4 py-3.5 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {cases.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-10 text-sm text-muted-foreground">
                        No matching records found.
                      </td>
                    </tr>
                  ) : cases.map((c) => (
                    <tr key={c.id} className="hover:bg-primary/5 transition-colors duration-150 group">
                      <td className="px-4 py-3.5 font-mono font-semibold text-xs text-foreground">
                        <Link href={`/case/${c.id}`} className="text-primary hover:underline flex items-center gap-1">
                          <span>{c.crimeNo}</span>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 tabular-nums text-xs text-muted-foreground">
                        {new Date(c.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                      </td>
                      <td className="px-4 py-3.5 font-medium text-foreground">{c.crimeType}</td>
                      <td className="px-4 py-3.5 text-muted-foreground">{c.station}</td>
                      <td className="px-4 py-3.5">{getStatusBadge(c.status)}</td>
                      <td className="px-4 py-3.5 tabular-nums text-foreground font-semibold">
                        <span className="inline-flex items-center justify-center h-6 min-w-6 px-1.5 rounded-full bg-muted border border-border text-xs">
                          {c.accusedCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <Link href={`/case/${c.id}`}>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary">
                              <FileText className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/network?case=${c.id}`}>
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary">
                              <Network className="h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>

            {data?.meta && (
              <p className="text-xs text-muted-foreground mt-3 text-right">
                Showing {cases.length} of {data.meta.total} records
              </p>
            )}
          </div>

          {/* Mobile Cards List View */}
          <div className="md:hidden flex-1 overflow-auto p-4 space-y-3">
            {cases.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground text-xs bg-card border border-border rounded-xl">
                No matching records found.
              </div>
            ) : cases.map((c) => (
              <Card key={c.id} variant="surface" className="p-4 border-border/80 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <Link href={`/case/${c.id}`} className="text-xs font-mono font-semibold text-primary hover:underline">
                    {c.crimeNo}
                  </Link>
                  {getStatusBadge(c.status)}
                </div>
                
                <div className="space-y-1">
                  <div className="text-xs font-semibold text-foreground">{c.crimeType}</div>
                  <div className="text-[11px] text-muted-foreground">{c.station}</div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px] text-muted-foreground">
                  <div className="flex items-center gap-1.5">
                    <span>Accused Count:</span>
                    <span className="inline-flex items-center justify-center h-5 min-w-5 px-1 rounded-full bg-muted border border-border text-[10px] font-semibold text-foreground">
                      {c.accusedCount}
                    </span>
                  </div>
                  <span className="tabular-nums">
                    {new Date(c.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </span>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1.5">
                  <Link href={`/case/${c.id}`} className="flex-1">
                    <Button variant="outline" size="sm" className="w-full text-xs gap-1.5 h-8">
                      <FileText className="h-3.5 w-3.5" /> Details
                    </Button>
                  </Link>
                  <Link href={`/network?case=${c.id}`}>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary border border-border/60">
                      <Network className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
