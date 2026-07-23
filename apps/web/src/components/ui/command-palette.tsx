import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { 
  Search, MessageSquare, FileText, Map, TrendingUp, 
  BarChart3, Network, Users, ClipboardList, Settings, 
  User, ShieldAlert, ArrowRight, X
} from "lucide-react";
import { MOCK_CASES, MOCK_OFFICERS } from "@/data/mock";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [, setLocation] = useLocation();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const navigateTo = (href: string) => {
    setLocation(href);
    onOpenChange(false);
    setQuery("");
  };

  const navCommands = [
    { title: "AI Intelligence Chat", category: "Navigation", href: "/chat", icon: MessageSquare },
    { title: "Case Search & Files", category: "Navigation", href: "/case/search", icon: Search },
    { title: "Hotspots Crime Map", category: "Analytics", href: "/dashboard/hotspots", icon: Map },
    { title: "Crime Trends Dashboard", category: "Analytics", href: "/dashboard/trends", icon: TrendingUp },
    { title: "Socio-Demographic Analytics", category: "Analytics", href: "/dashboard/demographics", icon: BarChart3 },
    { title: "Linkage Network Graph", category: "Intelligence", href: "/network", icon: Network },
    { title: "Personnel Management", category: "Admin", href: "/admin/users", icon: Users },
    { title: "Audit Trail Log", category: "Admin", href: "/admin/audit", icon: ClipboardList },
    { title: "System Settings", category: "Preferences", href: "/settings", icon: Settings },
  ].filter(c => c.title.toLowerCase().includes(query.toLowerCase()));

  const matchedCases = MOCK_CASES.filter(c => 
    c.crimeNo.toLowerCase().includes(query.toLowerCase()) ||
    c.crimeType.toLowerCase().includes(query.toLowerCase()) ||
    c.station.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 4);

  const matchedOfficers = MOCK_OFFICERS.filter(o =>
    o.name.toLowerCase().includes(query.toLowerCase()) ||
    o.id.toLowerCase().includes(query.toLowerCase())
  ).slice(0, 3);

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-background/80 backdrop-blur-md animate-in fade-in duration-150">
      <div 
        className="w-full max-w-2xl bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[80vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Search Input */}
        <div className="flex items-center px-4 border-b border-border bg-muted/30">
          <Search className="h-4 w-4 text-muted-foreground shrink-0 mr-3" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search commands, cases, suspects, or officers... (Press ESC to close)"
            className="w-full py-3.5 bg-transparent text-sm text-foreground focus:outline-none placeholder:text-muted-foreground"
          />
          {query && (
            <button 
              onClick={() => setQuery("")} 
              className="p-1 rounded text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="astryx-kbd ml-2">ESC</kbd>
        </div>

        {/* Command Body */}
        <div className="flex-1 overflow-y-auto p-2 space-y-4">
          {/* Quick Navigation Commands */}
          {navCommands.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Quick Navigation
              </div>
              <div className="space-y-0.5">
                {navCommands.map((cmd, i) => (
                  <button
                    key={i}
                    onClick={() => navigateTo(cmd.href)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm hover:bg-accent hover:text-accent-foreground transition-colors group text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="p-1.5 rounded-md bg-muted group-hover:bg-primary/10 group-hover:text-primary transition-colors">
                        <cmd.icon className="h-4 w-4" />
                      </div>
                      <span className="font-medium text-foreground">{cmd.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-muted-foreground">{cmd.category}</span>
                      <ArrowRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-primary" />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Cases Search */}
          {query.trim().length > 0 && matchedCases.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Matching Case Files
              </div>
              <div className="space-y-0.5">
                {matchedCases.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => navigateTo(`/case/${c.id}`)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="h-4 w-4 text-primary shrink-0" />
                      <div>
                        <div className="font-mono font-medium text-xs text-foreground">{c.crimeNo}</div>
                        <div className="text-xs text-muted-foreground">{c.crimeType} • {c.station}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                      {c.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Officers Search */}
          {query.trim().length > 0 && matchedOfficers.length > 0 && (
            <div>
              <div className="px-3 py-1.5 text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Matching Officers
              </div>
              <div className="space-y-0.5">
                {matchedOfficers.map((o) => (
                  <button
                    key={o.id}
                    onClick={() => navigateTo("/admin/users")}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm hover:bg-accent transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5">
                      <User className="h-4 w-4 text-muted-foreground shrink-0" />
                      <div>
                        <div className="font-medium text-xs text-foreground">{o.name} ({o.rank})</div>
                        <div className="text-xs text-muted-foreground">{o.station} • ID: {o.id}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-muted text-muted-foreground border border-border">
                      {o.role}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim().length > 0 && navCommands.length === 0 && matchedCases.length === 0 && matchedOfficers.length === 0 && (
            <div className="py-12 text-center text-sm text-muted-foreground">
              No matching commands or records found for &quot;{query}&quot;.
            </div>
          )}
        </div>

        {/* Footer Shortcut Bar */}
        <div className="px-4 py-2 border-t border-border bg-muted/40 flex items-center justify-between text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="astryx-kbd">↑</kbd> <kbd className="astryx-kbd">↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="astryx-kbd">↵</kbd> Select
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-4 w-4 rounded bg-black border border-primary/20 flex items-center justify-center overflow-hidden shrink-0">
              <img src="/logo.png" alt="Logo" className="h-full w-full object-contain" />
            </div>
            <span className="font-semibold text-foreground">Astryx Command Spotlight</span>
          </div>
        </div>
      </div>

      {/* Backdrop overlay listener */}
      <div className="fixed inset-0 -z-10" onClick={() => onOpenChange(false)} />
    </div>
  );
}
