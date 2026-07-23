import { useTheme, useAuth, useLang } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { AstryxBadge } from "@/components/ui/astryx-badge";
import { Settings as SettingsIcon, Sun, Moon, Shield, Lock, Globe, Key } from "lucide-react";

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { role } = useAuth();
  const { lang, setLang } = useLang();

  return (
    <div className="flex flex-col h-full bg-background overflow-auto">
      {/* Header */}
      <div className="p-4 md:p-5 border-b border-border bg-card/80 backdrop-blur-md shrink-0">
        <h1 className="font-bold text-lg text-foreground flex items-center gap-2">
          <SettingsIcon className="h-5 w-5 text-primary" /> System &amp; Security Preferences
        </h1>
        <p className="text-xs text-muted-foreground">Manage theme options, language settings, authorization PIN, and session security.</p>
      </div>

      <div className="p-4 md:p-6 max-w-3xl space-y-6">
        {/* Appearance Settings */}
        <Card variant="surface" className="p-5 border-border/80 space-y-4">
          <div className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Appearance &amp; Density</h3>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-xs text-foreground">Color Mode</div>
              <div className="text-xs text-muted-foreground">Switch between high-contrast dark theme and light theme.</div>
            </div>
            <div className="flex bg-muted/60 p-1 rounded-xl border border-border self-start sm:self-auto">
              <button 
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ${theme === 'dark' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                onClick={() => setTheme('dark')}
              >
                <Moon className="h-3.5 w-3.5 inline mr-1" /> Dark
              </button>
              <button 
                className={`px-3 py-1.5 text-xs rounded-lg font-semibold transition-all ${theme === 'light' ? 'bg-card text-primary shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                onClick={() => setTheme('light')}
              >
                <Sun className="h-3.5 w-3.5 inline mr-1" /> Light
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-border/60 pt-4 gap-3">
            <div>
              <div className="font-semibold text-xs text-foreground">Interface Language</div>
              <div className="text-xs text-muted-foreground">Toggle between English and Kannada (ಕನ್ನಡ) for officer workflows.</div>
            </div>
            <div className="flex gap-2 self-start sm:self-auto">
              <button
                onClick={() => setLang('en')}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-all ${lang === 'en' ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/50 text-muted-foreground border-border'}`}
              >
                English
              </button>
              <button
                onClick={() => setLang('kn')}
                className={`text-xs px-3 py-1.5 rounded-lg border font-semibold transition-all ${lang === 'kn' ? 'bg-primary text-primary-foreground border-primary' : 'bg-muted/50 text-muted-foreground border-border'}`}
              >
                ಕನ್ನಡ
              </button>
            </div>
          </div>
        </Card>

        {/* Profile Role Info */}
        <Card variant="surface" className="p-5 border-border/80 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Current Clearance Role</h3>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-xs text-foreground">Assigned Access Profile</div>
              <div className="text-xs text-muted-foreground">Your permissions are locked to your active demonstration role.</div>
            </div>
            <div className="self-start sm:self-auto">
              <AstryxBadge variant="blue" size="lg" dot pulse>
                {role}
              </AstryxBadge>
            </div>
          </div>
        </Card>

        {/* Security Settings */}
        <Card variant="surface" className="p-5 border-border/80 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-primary" />
            <h3 className="font-bold text-sm text-foreground">Security &amp; Supervisor Approvals</h3>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-semibold text-xs text-foreground">Supervisor Sign-off PIN</div>
              <div className="text-xs text-muted-foreground">Required to authorize high-risk criminal record overrides and exports.</div>
            </div>
            <Button variant="outline" size="sm" className="text-xs gap-1.5 self-start sm:self-auto">
              <Key className="h-3.5 w-3.5" /> Change PIN
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-t border-border/60 pt-4 gap-3">
            <div>
              <div className="font-semibold text-xs text-foreground">Active Session Key</div>
              <div className="text-xs text-muted-foreground">1 active session logged from this browser device.</div>
            </div>
            <Button variant="destructive" size="sm" className="text-xs self-start sm:self-auto">
              Sign Out All Sessions
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
