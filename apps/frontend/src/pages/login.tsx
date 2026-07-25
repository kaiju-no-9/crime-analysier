import * as React from 'react';
import { useLocation } from 'wouter';
import { Helmet } from 'react-helmet-async';
import { PiShieldCheck, PiLockKey } from 'react-icons/pi';
import { authApi } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [email, setEmail] = React.useState('malini.k@ksp.gov.in');
  const [password, setPassword] = React.useState('password');
  const [isLoading, setIsLoading] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({
        title: 'Error',
        description: 'Please enter both email and password.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      await authApi.login(email, password);
      toast({
        title: 'Success',
        description: 'Successfully signed in via Keycloak.',
      });
      setLocation('/dashboard');
    } catch (err: any) {
      console.error('[Login] Auth failed:', err);
      toast({
        title: 'Authentication Failed',
        description: err.response?.data?.error?.message || err.message || 'Invalid credentials',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-background">
      <Helmet>
        <title>Sign In — CACIP</title>
        <meta name="description" content="Sign in to the Crime Analytics and Case Intelligence Platform with your Karnataka State Police credentials." />
        <meta property="og:title" content="Sign In — CACIP" />
        <meta property="og:description" content="Secure access to the Karnataka State Police crime analytics and case management platform." />
      </Helmet>
      {/* Brand Panel */}
      <div className="hidden lg:flex flex-1 bg-primary flex-col justify-between p-12 text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-white to-transparent"></div>
        <div className="relative z-10">
          <div className="flex items-center gap-3.5 mb-16">
            <img src="/logo.png" alt="CACIP Logo" className="h-12 w-12 object-contain rounded-lg border border-white/20 shadow-md bg-black/40 p-1" />
            <div>
              <h1 className="text-2xl font-bold tracking-tight">CACIP</h1>
              <p className="text-sm font-medium uppercase tracking-widest text-primary-foreground/80">Crime Intelligence</p>
            </div>
          </div>

          <div className="space-y-6 max-w-md">
            <h2 className="text-3xl font-semibold leading-tight">
              Institutional grade analytics and case intelligence.
            </h2>
            <p className="text-primary-foreground/80 text-lg leading-relaxed">
              Equipping Karnataka State Police with multi-dimensional network graphs, AI-assisted case analysis, and real-time operational insights.
            </p>
          </div>
        </div>
        
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur">
            <img src="https://upload.wikimedia.org/wikipedia/commons/4/41/Karnataka_Police_Logo.png" alt="KSP" className="h-6 w-6 object-contain mix-blend-screen opacity-90" />
            <span className="text-sm font-semibold tracking-wide text-white">Karnataka State Police</span>
          </div>
        </div>
      </div>

      {/* Login Panel */}
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">Sign in to your account</h2>
            <p className="text-sm text-muted-foreground mt-2">Enter your KSP credentials to access the platform</p>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Email or ID</label>
                <input 
                  type="email" 
                  className="w-full h-11 px-3 rounded-md border border-input bg-card text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. malini.k@ksp.gov.in"
                  disabled={isLoading}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Password</label>
                <input 
                  type="password" 
                  className="w-full h-11 px-3 rounded-md border border-input bg-card text-foreground shadow-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  disabled={isLoading}
                />
              </div>
            </div>

            <button 
              type="submit"
              disabled={isLoading}
              className="w-full h-11 rounded-md bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-55"
            >
              <PiLockKey className="h-5 w-5" />
              {isLoading ? 'Signing In...' : 'Sign In via Keycloak'}
            </button>
          </form>

          <div className="text-center text-xs text-muted-foreground pt-8">
            This system is for authorized law enforcement personnel only.
            <br />All activities are monitored and logged.
          </div>
        </div>
      </div>
    </div>
  );
}
