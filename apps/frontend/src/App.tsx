import { Route, Switch, Router as WouterRouter } from 'wouter';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import { ThemeProvider } from '@/components/theme-provider';
import { CommandPalette } from '@/components/command-palette';
import { Sidebar } from '@/components/layout';

import NotFound from '@/pages/not-found';
import Login from '@/pages/login';
import Dashboard from '@/pages/dashboard';
import CaseSearch from '@/pages/case-search';
import CaseDetail from '@/pages/case-detail';
import Chat from '@/pages/chat';
import NetworkGraph from '@/pages/network';
import Hotspots from '@/pages/analytics/hotspots';
import Trends from '@/pages/analytics/trends';
import Demographics from '@/pages/analytics/demographics';
import RiskFlags from '@/pages/analytics/risk-flags';
import AuditLog from '@/pages/admin/audit';
import Users from '@/pages/admin/users';
import SystemHealth from '@/pages/admin/health';
import Settings from '@/pages/settings';

const queryClient = new QueryClient();

function Router() {
  return (
    <Sidebar>
      <Switch>
        <Route path="/" component={Login} />
        <Route path="/login" component={Login} />
        <Route path="/dashboard" component={Dashboard} />
        
        <Route path="/case/search" component={CaseSearch} />
        <Route path="/case/:id" component={CaseDetail} />
        
        <Route path="/chat" component={Chat} />
        <Route path="/network" component={NetworkGraph} />
        
        <Route path="/analytics/hotspots" component={Hotspots} />
        <Route path="/analytics/trends" component={Trends} />
        <Route path="/analytics/demographics" component={Demographics} />
        <Route path="/analytics/risk-flags" component={RiskFlags} />
        
        <Route path="/admin/audit" component={AuditLog} />
        <Route path="/admin/users" component={Users} />
        <Route path="/admin/health" component={SystemHealth} />
        
        <Route path="/settings" component={Settings} />
        
        <Route component={NotFound} />
      </Switch>
    </Sidebar>
  );
}

import { useHashLocation } from 'wouter/use-hash-location';

function App() {
  return (
    <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="system">
        <WouterRouter hook={useHashLocation}>
          <CommandPalette />
          <Router />
        </WouterRouter>
      </ThemeProvider>
    </QueryClientProvider>
    </HelmetProvider>
  );
}

export default App;
