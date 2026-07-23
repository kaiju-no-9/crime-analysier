import { authApi, tokenStore } from "@workspace/api-client";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ShieldAlert, UserCheck, Search, Activity, Shield, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function Login() {
  const [, setLocation] = useLocation();
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // If already logged in redirect straight to chat
  useEffect(() => {
    const token = tokenStore.getToken();
    if (token) setLocation("/chat");
  }, [setLocation]);

  // Role → demo credentials mapping (works with DEV_AUTH_BYPASS=true)
  const roleMap: Record<string, { email: string; role: string }> = {
    Investigator: { email: "officer@ksp.gov.in", role: "officer" },
    Analyst: { email: "analyst@ksp.gov.in", role: "analyst" },
    Supervisor: { email: "supervisor@ksp.gov.in", role: "supervisor" },
    Policymaker: { email: "admin@ksp.gov.in", role: "admin" },
  };

  const handleRoleSelect = async (displayRole: string) => {
    setLoading(displayRole);
    setError(null);
    try {
      const { email, role } = roleMap[displayRole] ?? { email: `${displayRole.toLowerCase()}@ksp.gov.in`, role: displayRole.toLowerCase() };
      await authApi.login(email, role);
      // Also keep legacy role key for existing useAuth() consumers
      localStorage.setItem("user_role", displayRole);
      setLocation("/chat");
    } catch (err: any) {
      // If API is down, fall back to local-only role so dev still works
      console.warn("Auth API unreachable, falling back to local role:", err.message);
      localStorage.setItem("user_role", displayRole);
      localStorage.setItem("nd_dev_bypass", "true");
      setLocation("/chat");
    } finally {
      setLoading(null);
    }
  };

  const roles = [
    { name: "Investigator", icon: Search, desc: "Case files, queries, network" },
    { name: "Analyst", icon: Activity, desc: "Patterns, hotspots, associations" },
    { name: "Supervisor", icon: Shield, desc: "Overrides, approvals, audit" },
    { name: "Policymaker", icon: UserCheck, desc: "Demographics, trends, allocation" },
  ];

  return (
    <div className="min-h-screen w-full flex bg-background text-foreground">
      <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-16 lg:px-24 xl:px-32 relative z-10">
        <div className="max-w-md w-full mx-auto space-y-8">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="h-12 w-12 rounded-xl bg-black border border-primary/25 flex items-center justify-center p-1 shadow-md shrink-0 overflow-hidden">
                <img src="/logo.png" alt="Nithya Drishti Logo" className="h-full w-full object-contain" />
              </div>
              <h1 className="text-2xl font-bold tracking-tight">ನಿತ್ಯ ದೃಷ್ಟಿ <br/><span className="text-lg font-medium text-muted-foreground uppercase tracking-widest">Nithya Drishti</span></h1>
            </div>
            <p className="text-muted-foreground text-sm leading-relaxed mb-8">
              Karnataka Police Crime Intelligence Platform. Authorized personnel only. 
              All interactions are logged and audited.
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground uppercase">Officer ID / PIN</label>
                <input 
                  type="text" 
                  disabled
                  placeholder="Demonstration Mode Active" 
                  className="w-full h-10 bg-muted/50 border border-border rounded-md px-3 text-sm opacity-50 cursor-not-allowed"
                />
              </div>
            </div>

            <div className="pt-4">
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <span className="w-full border-t border-border" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground font-medium">Select Demo Role</span>
                </div>
              </div>
            </div>

            {error && (
              <p className="text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-md px-3 py-2">
                {error}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {roles.map((r) => (
                <button
                  key={r.name}
                  onClick={() => handleRoleSelect(r.name)}
                  disabled={!!loading}
                  className="flex flex-col text-left p-4 rounded-lg border border-border bg-card hover:bg-accent hover:border-primary/50 transition-colors group disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-2 mb-2">
                    {loading === r.name ? (
                      <Loader2 className="h-4 w-4 animate-spin text-primary" />
                    ) : (
                      <r.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    )}
                    <span className="font-semibold text-sm">{r.name}</span>
                  </div>
                  <span className="text-xs text-muted-foreground">{r.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      
      <div className="hidden lg:flex w-1/2 bg-sidebar border-l border-border items-center justify-center relative overflow-hidden">
        <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(hsl(var(--border)) 1px, transparent 1px)', backgroundSize: '32px 32px', opacity: 0.2 }}></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-destructive/5 rounded-full blur-3xl"></div>
        
        <div className="relative z-10 max-w-lg text-center space-y-6">
          <div className="h-28 w-28 mx-auto rounded-2xl bg-black/60 border border-primary/20 p-3 shadow-xl flex items-center justify-center backdrop-blur-sm">
            <img src="/logo.png" alt="Nithya Drishti Logo" className="h-full w-full object-contain opacity-90" />
          </div>
          <h2 className="text-2xl font-mono tracking-tighter text-muted-foreground">COMMAND &amp; CONTROL</h2>
          <div className="flex flex-wrap justify-center gap-2 text-xs font-mono text-muted-foreground/50">
            <span>[SYS.SECURE]</span>
            <span>[256-BIT.ENC]</span>
            <span>[KSP.AUTH]</span>
            <span>[AUDIT.ON]</span>
          </div>
        </div>
      </div>
    </div>
  );
}
