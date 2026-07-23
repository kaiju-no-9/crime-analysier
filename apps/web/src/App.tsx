import { AppShell } from "@/components/layout/app-shell";
import { Route, Switch, Router as WouterRouter } from "wouter";
import Login from "@/pages/login";
import Chat from "@/pages/chat";
import NetworkGraph from "@/pages/network";
import HotspotsMap from "@/pages/hotspots";
import TrendsDashboard from "@/pages/trends";
import DemographicsDashboard from "@/pages/demographics";
import CaseSearch from "@/pages/case-search";
import CaseDetail from "@/pages/case-detail";
import UsersList from "@/pages/users";
import AuditLog from "@/pages/audit";
import Settings from "@/pages/settings";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      <Route path="/">
        <AppShell>
          <Chat />
        </AppShell>
      </Route>

      <Route path="/chat">
        <AppShell>
          <Chat />
        </AppShell>
      </Route>
      
      <Route path="/case/search">
        <AppShell>
          <CaseSearch />
        </AppShell>
      </Route>

      <Route path="/case/:caseId">
        <AppShell>
          <CaseDetail />
        </AppShell>
      </Route>

      <Route path="/dashboard/hotspots">
        <AppShell>
          <HotspotsMap />
        </AppShell>
      </Route>

      <Route path="/dashboard/trends">
        <AppShell>
          <TrendsDashboard />
        </AppShell>
      </Route>

      <Route path="/dashboard/demographics">
        <AppShell>
          <DemographicsDashboard />
        </AppShell>
      </Route>

      <Route path="/network">
        <AppShell>
          <NetworkGraph />
        </AppShell>
      </Route>

      <Route path="/admin/users">
        <AppShell>
          <UsersList />
        </AppShell>
      </Route>

      <Route path="/admin/audit">
        <AppShell>
          <AuditLog />
        </AppShell>
      </Route>

      <Route path="/settings">
        <AppShell>
          <Settings />
        </AppShell>
      </Route>

      <Route>
        <AppShell>
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <h2 className="text-lg font-semibold">404 - Not Found</h2>
              <p className="text-sm text-muted-foreground">The page you're looking for does not exist.</p>
            </div>
          </div>
        </AppShell>
      </Route>
    </Switch>
  );
}

export default function App() {
  return (
    <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <Router />
    </WouterRouter>
  );
}
