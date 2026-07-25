import { Helmet } from 'react-helmet-async';
import { useTheme } from '@/components/theme-provider';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/hooks/use-toast';

export default function Settings() {
  const { theme, setTheme } = useTheme();
  const { i18n, t } = useTranslation(['common']);
  const { toast } = useToast();

  const handleLanguageChange = (lng: string) => {
    i18n.changeLanguage(lng);
    toast({
      title: 'Language Updated',
      description: lng === 'kn' ? 'ಭಾಷೆಯನ್ನು ಕನ್ನಡಕ್ಕೆ ಬದಲಾಯಿಸಲಾಗಿದೆ' : 'Language updated to English',
    });
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-12 bg-background text-foreground">
      <Helmet>
        <title>Settings — CACIP</title>
        <meta name="description" content="Manage your profile, language preference (English / Kannada), display theme, and account security settings." />
        <meta property="og:title" content="Settings — CACIP" />
        <meta property="og:description" content="User preferences and account settings for the CACIP platform." />
      </Helmet>
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-muted-foreground mt-2">Manage your preferences and platform configuration.</p>
      </div>

      <div className="space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-2 text-foreground">Profile</h2>
        <div className="flex items-center gap-6 bg-card p-6 rounded-xl border border-border shadow-sm">
          <div className="h-20 w-20 rounded-full bg-primary/10 text-primary flex items-center justify-center text-2xl font-bold shrink-0">
            MK
          </div>
          <div className="space-y-1">
            <h3 className="text-xl font-bold text-foreground">Malini K</h3>
            <p className="text-muted-foreground">malini.k@ksp.gov.in</p>
            <div className="flex gap-3 pt-2">
              <span className="text-xs font-semibold uppercase tracking-wider bg-secondary text-secondary-foreground px-2.5 py-1 rounded border border-border">Analyst</span>
              <span className="text-xs font-semibold uppercase tracking-wider bg-secondary text-secondary-foreground px-2.5 py-1 rounded border border-border">State Intelligence</span>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-2 text-foreground">Preferences</h2>
        
        <div className="space-y-8">
          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <label className="font-medium text-foreground">Language</label>
              <p className="text-sm text-muted-foreground">Platform interface language (English / Kannada)</p>
            </div>
            <select 
              value={i18n.language?.startsWith('kn') ? 'kn' : 'en'}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="h-10 w-48 px-3 rounded-md border border-input bg-card shadow-sm text-foreground text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            >
              <option value="en">English</option>
              <option value="kn">ಕನ್ನಡ (Kannada)</option>
            </select>
          </div>

          <div className="flex justify-between items-start">
            <div className="space-y-1">
              <label className="font-medium text-foreground">Theme Override</label>
              <p className="text-sm text-muted-foreground">Force light or dark mode globally</p>
            </div>
            <select 
              className="h-10 w-48 px-3 rounded-md border border-input bg-card shadow-sm text-foreground text-sm font-medium focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              value={theme}
              onChange={(e) => setTheme(e.target.value as any)}
            >
              <option value="system">App Default</option>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        <h2 className="text-lg font-semibold border-b border-border pb-2 text-danger">Security</h2>
        <div className="flex justify-between items-center bg-card p-6 rounded-xl border border-border shadow-sm">
          <div className="space-y-1">
            <h3 className="font-medium text-foreground">Change Password</h3>
            <p className="text-sm text-muted-foreground">Managed via KSP Identity Provider</p>
          </div>
          <button className="h-10 px-4 rounded-md border border-input bg-background hover:bg-muted font-medium transition-colors text-foreground text-sm">
            Manage Security
          </button>
        </div>
      </div>
    </div>
  );
}
