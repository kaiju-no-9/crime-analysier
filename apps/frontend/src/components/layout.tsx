import * as React from 'react';
import { 
  PiHouse,
  PiFolder,
  PiGridFour, 
  PiChatTeardropText, 
  PiMagnifyingGlass, 
  PiMapPin, 
  PiTrendUp, 
  PiUsers, 
  PiGraph, 
  PiShieldWarning,
  PiWarningCircle, 
  PiClockCounterClockwise,
  PiUserList, 
  PiFileText, 
  PiHeartbeat, 
  PiGear, 
  PiSignOut,
  PiTranslate
} from 'react-icons/pi';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { Link, useLocation } from 'wouter';
import { tokenStore, authApi } from '@/lib/api';

const navItems = [
  { group: 'Operations', items: [
    { name: 'Dashboard', path: '/dashboard', icon: PiHouse },
    { name: 'Cases', path: '/case/search', icon: PiFolder },
  ]},
  { group: 'AI', items: [
    { name: 'Chat', path: '/chat', icon: PiChatTeardropText },
  ]},
  { group: 'Analytics', items: [
    { name: 'Hotspots', path: '/analytics/hotspots', icon: PiMapPin },
    { name: 'Trends', path: '/analytics/trends', icon: PiTrendUp },
    { name: 'Demographics', path: '/analytics/demographics', icon: PiUsers },
    { name: 'Risk Flags', path: '/analytics/risk-flags', icon: PiWarningCircle },
  ]},
  { group: 'Network', items: [
    { name: 'Network Graph', path: '/network', icon: PiGraph },
  ]},
  { group: 'Admin', items: [
    { name: 'Audit Log', path: '/admin/audit', icon: PiClockCounterClockwise },
    { name: 'Users', path: '/admin/users', icon: PiUsers },
    { name: 'System Health', path: '/admin/health', icon: PiHeartbeat },
  ]},
];

export function Sidebar({ children }: { children: React.ReactNode }) {
  return <Layout>{children}</Layout>;
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { i18n, t } = useTranslation(['common', 'nav']);
  const isLogin = location === '/login' || location === '/';

  const user = tokenStore.getUser<{ name?: string; email: string; role: string }>();
  const userName = user?.name || user?.email?.split('@')[0] || 'Malini K';
  const userRole = user?.role || 'Analyst';
  const initials = userName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'MK';

  const handleSignOut = async (e: React.MouseEvent) => {
    e.preventDefault();
    try {
      await authApi.logout();
    } catch (err) {
      console.error('[SignOut] Failed:', err);
    }
    setLocation('/login');
  };

  if (isLogin) return <>{children}</>;

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col border-r border-border bg-sidebar text-sidebar-foreground flex-shrink-0">
        <div className="h-16 flex items-center px-5 border-b border-border hero-stripe-band gap-3">
          <img src="/logo.png" alt="CACIP Logo" className="h-9 w-9 object-contain rounded-md shrink-0 border border-white/10 shadow-sm" />
          <div className="flex flex-col">
            <span className="font-bold text-[18px] tracking-tight leading-none text-white">CACIP</span>
            <span className="text-[12px] uppercase tracking-wider text-muted-foreground font-semibold mt-1">Crime Intelligence</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto py-4 px-3 flex flex-col gap-6">
          {navItems.map((group) => (
            <div key={group.group}>
              <div className="px-3 mb-2 text-[12px] font-semibold uppercase tracking-wider text-muted-foreground/70">
                {group.group}
              </div>
              <nav className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const isActive = location === item.path || (item.path !== '/dashboard' && location.startsWith(item.path));
                  return (
                    <Link
                      key={item.path}
                      href={item.path}
                      className={cn(
                        'flex items-center gap-3 px-3 py-2 rounded-md text-[14px] font-medium transition-colors',
                        isActive 
                          ? 'bg-primary/10 text-primary relative before:absolute before:left-0 before:top-1 before:bottom-1 before:w-[3px] before:bg-primary before:rounded-r-full' 
                          : 'text-sidebar-foreground/80 hover:bg-muted hover:text-sidebar-foreground'
                      )}
                    >
                      <item.icon className={cn('h-5 w-5', isActive ? 'text-primary' : 'text-muted-foreground')} />
                      {item.name}
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-border space-y-1">
          <Link href="/settings" className="flex items-center gap-3 px-3 py-2 rounded-md text-[14px] font-medium text-sidebar-foreground/80 hover:bg-muted transition-colors">
            <PiGear className="h-5 w-5 text-muted-foreground" />
            Settings
          </Link>
          <a href="/login" onClick={handleSignOut} className="flex items-center gap-3 px-3 py-2 rounded-md text-[14px] font-medium text-destructive/80 hover:bg-destructive/10 hover:text-destructive transition-colors">
            <PiSignOut className="h-5 w-5" />
            Sign out
          </a>
          <div className="mt-4 px-3 py-2 flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-sm">
              {initials}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold truncate max-w-[120px]">{userName}</span>
              <span className="text-[12px] text-muted-foreground capitalize">{userRole}</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-[100dvh] overflow-hidden relative">
        <header className="h-16 flex items-center justify-between px-6 border-b border-border bg-card shrink-0">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="CACIP Logo" className="h-7 w-7 object-contain rounded-sm shrink-0 border border-border" />
            <div className="text-sm font-semibold text-foreground">
              {location.split('/').filter(Boolean).map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' / ') || 'Dashboard'}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 bg-secondary px-2.5 py-1 rounded-md border border-border text-xs text-foreground">
              <PiTranslate className="text-muted-foreground h-3.5 w-3.5" />
              <select
                value={i18n.language?.startsWith('kn') ? 'kn' : 'en'}
                onChange={(e) => i18n.changeLanguage(e.target.value)}
                className="bg-transparent border-none focus:outline-none text-xs font-medium cursor-pointer"
              >
                <option value="en">English</option>
                <option value="kn">ಕನ್ನಡ (Kannada)</option>
              </select>
            </div>

            <button className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-border text-sm text-muted-foreground hover:bg-muted transition-colors"
              onClick={() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}>
              <PiMagnifyingGlass />
              <span>Search...</span>
              <kbd className="keycap ml-2">⌘ K</kbd>
            </button>
          </div>
        </header>
        <div className="flex-1 overflow-auto bg-background">
          {children}
        </div>
      </main>
    </div>
  );
}
