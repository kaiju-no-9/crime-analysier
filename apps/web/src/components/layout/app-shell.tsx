import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, useLang, useTheme } from "@/hooks/use-auth";
import { 
  ShieldAlert, MessageSquare, Search, 
  Map, TrendingUp, BarChart3, Network, 
  Users, ClipboardList, Settings,
  LogOut, User as UserIcon, Menu, X,
  Moon, Sun, Sparkles, Command
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { CommandPalette } from "@/components/ui/command-palette";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { role, logout } = useAuth();
  const { lang, setLang } = useLang();
  const { theme, setTheme } = useTheme();
  const [location, setLocation] = useLocation();
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1280) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    };
    window.addEventListener("resize", handleResize);
    handleResize();
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  if (!role) {
    if (location !== "/login") setLocation("/login");
    return <>{children}</>;
  }

  const handleLogout = () => {
    logout();
    setLocation("/login");
  };

  const navItems = [
    { section: "Workspace", roles: ["Investigator", "Analyst", "Supervisor", "Policymaker"] },
    { label: "AI Chat", icon: MessageSquare, href: "/chat", roles: ["Investigator", "Analyst", "Supervisor", "Policymaker"] },
    { label: "Case Search", icon: Search, href: "/case/search", roles: ["Investigator", "Analyst", "Supervisor", "Policymaker"] },
    
    { section: "Analytics", roles: ["Analyst", "Supervisor", "Policymaker", "Investigator"] },
    { label: "Hotspot Map", icon: Map, href: "/dashboard/hotspots", roles: ["Analyst", "Supervisor", "Policymaker", "Investigator"] },
    { label: "Crime Trends", icon: TrendingUp, href: "/dashboard/trends", roles: ["Analyst", "Supervisor", "Policymaker"] },
    { label: "Demographics", icon: BarChart3, href: "/dashboard/demographics", roles: ["Policymaker"] },
    
    { section: "Intelligence", roles: ["Investigator", "Analyst", "Supervisor"] },
    { label: "Network Graph", icon: Network, href: "/network", roles: ["Investigator", "Analyst", "Supervisor"] },
    
    { section: "Administration", roles: ["Supervisor", "Policymaker"] },
    { label: "Users", icon: Users, href: "/admin/users", roles: ["Supervisor", "Policymaker"] },
    { label: "Audit Log", icon: ClipboardList, href: "/admin/audit", roles: ["Supervisor", "Policymaker"] },
  ];

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden text-foreground">
      <CommandPalette open={commandPaletteOpen} onOpenChange={setCommandPaletteOpen} />

      {/* Mobile Sidebar Backdrop Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-background/80 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed inset-y-0 left-0 z-40 flex flex-col border-r border-border bg-sidebar transition-all duration-200 shrink-0
        lg:static lg:translate-x-0 lg:z-20
        ${isSidebarOpen 
          ? "w-60 translate-x-0" 
          : "w-60 -translate-x-full lg:w-16 lg:translate-x-0"
        }
      `}>
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-border bg-sidebar/50 backdrop-blur-sm">
          {isSidebarOpen ? (
            <div className="flex items-center gap-2.5">
              <div className="h-8 w-8 rounded-lg bg-black border border-primary/25 flex items-center justify-center p-0.5 shadow-sm overflow-hidden shrink-0">
                <img src="/logo.png" alt="Nithya Drishti Logo" className="h-full w-full object-contain" />
              </div>
              <div className="flex flex-col">
                <span className="font-bold tracking-tight text-xs text-foreground leading-none">ನಿತ್ಯ ದೃಷ್ಟಿ</span>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest leading-tight">Nithya Drishti</span>
              </div>
            </div>
          ) : (
            <div className="h-8 w-8 rounded-lg bg-black border border-primary/25 flex items-center justify-center p-0.5 mx-auto shadow-sm overflow-hidden shrink-0">
              <img src="/logo.png" alt="Nithya Drishti Logo" className="h-full w-full object-contain" />
            </div>
          )}

          {isSidebarOpen && (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground lg:hidden"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close Sidebar"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Role badge pill */}
        {isSidebarOpen && (
          <div className="px-3.5 py-2.5 border-b border-border/50 bg-muted/20 flex items-center justify-between">
            <AstryxBadge variant={role === "SuperAdmin" || role === "Admin" ? "green" : "blue"} size="sm" dot pulse>
              {role} Mode
            </AstryxBadge>
            <span className="text-[10px] font-mono text-muted-foreground">KSP-v2.4</span>
          </div>
        )}

        {/* Navigation Items */}
        <ScrollArea className="flex-1 py-2">
          <nav className="space-y-1 px-2.5">
            {navItems.map((item, i) => {
              const hasAccess = item.roles.includes(role) || role === "SuperAdmin" || role === "Admin";
              if (!hasAccess) return null;

              if (item.section) {
                return isSidebarOpen ? (
                  <div key={i} className="px-2 pt-3 pb-1 text-[10px] font-bold text-muted-foreground/70 uppercase tracking-widest">
                    {item.section}
                  </div>
                ) : (
                  <div key={i} className="h-2" />
                );
              }

              const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href + "/"));
              return (
                <Link key={i} href={item.href!}>
                  <div 
                    onClick={() => {
                      if (window.innerWidth < 1024) {
                        setSidebarOpen(false);
                      }
                    }}
                    className={`flex items-center gap-3 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-all duration-150
                      ${isActive 
                        ? "bg-primary text-primary-foreground shadow-sm font-semibold" 
                        : "text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                      }
                      ${!isSidebarOpen ? "justify-center px-0" : ""}
                    `}
                  >
                    <item.icon className={`h-4 w-4 shrink-0 ${isActive ? "text-primary-foreground" : "text-muted-foreground"}`} />
                    {isSidebarOpen && <span>{item.label}</span>}
                  </div>
                </Link>
              );
            })}
          </nav>
        </ScrollArea>

        {/* Sidebar Footer */}
        <div className="p-2.5 border-t border-border bg-sidebar/50 backdrop-blur-sm mt-auto space-y-1">
          <Link href="/settings">
            <div 
              onClick={() => {
                if (window.innerWidth < 1024) {
                  setSidebarOpen(false);
                }
              }}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-colors text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-foreground ${!isSidebarOpen ? "justify-center" : ""}`}
            >
              <Settings className="h-4 w-4 text-muted-foreground" />
              {isSidebarOpen && <span>Settings</span>}
            </div>
          </Link>
          <div 
            onClick={() => {
              handleLogout();
              if (window.innerWidth < 1024) {
                setSidebarOpen(false);
              }
            }}
            className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer transition-colors text-destructive/90 hover:bg-destructive/10 hover:text-destructive ${!isSidebarOpen ? "justify-center" : ""}`}
          >
            <LogOut className="h-4 w-4" />
            {isSidebarOpen && <span>Logout</span>}
          </div>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Astryx Style Top Header */}
        <header className="h-14 flex items-center justify-between px-4 border-b border-border bg-card/90 backdrop-blur-md z-10 shrink-0">
          <div className="flex items-center gap-3">
            <Button 
              variant="ghost" 
              size="icon" 
              className="h-8 w-8 text-muted-foreground hover:text-foreground" 
              onClick={() => setSidebarOpen(!isSidebarOpen)}
              aria-label="Toggle Sidebar"
            >
              {isSidebarOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </Button>

            <div className="flex items-center gap-2 lg:hidden">
              <div className="h-7 w-7 rounded-md bg-black border border-primary/25 flex items-center justify-center p-0.5 shadow-sm overflow-hidden shrink-0">
                <img src="/logo.png" alt="Nithya Drishti Logo" className="h-full w-full object-contain" />
              </div>
              <span className="font-bold text-xs text-foreground tracking-tight">Nithya Drishti</span>
            </div>

            {/* Astryx Spotlight Command Button */}
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs text-muted-foreground hover:text-foreground transition-all duration-150 w-64 justify-between group"
            >
              <div className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
                <span>Search cases, suspects...</span>
              </div>
              <kbd className="astryx-kbd gap-0.5">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>
          </div>

          {/* Top Actions & Quick Pills */}
          <div className="flex items-center gap-2.5">
            {/* Language Switcher Pill */}
            <button
              onClick={() => setLang(lang === 'en' ? 'kn' : 'en')}
              className="text-xs font-semibold px-2.5 py-1 rounded-full border border-border bg-muted/50 hover:bg-accent hover:border-primary/40 transition-all tabular-nums text-foreground"
            >
              {lang === 'en' ? '🇬🇧 English' : '🇮🇳 ಕನ್ನಡ'}
            </button>

            {/* Dark / Light Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-slate-700" />}
            </Button>

            {/* User Profile Avatar */}
            <div className="flex items-center gap-2 pl-2 border-l border-border">
              <div className="w-8 h-8 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary font-semibold text-xs shadow-sm">
                <UserIcon className="h-4 w-4 text-primary" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Workspace Router Content */}
        <main className="flex-1 overflow-auto bg-background">
          {children}
        </main>
      </div>
    </div>
  );
}
