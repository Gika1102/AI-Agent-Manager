import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Redirect, Router as WouterRouter } from 'wouter';

import { Shell } from '@/components/layout/Shell';
import { Dashboard } from '@/pages/Dashboard';
import { Agents } from '@/pages/Agents';
import { AgentDetail } from '@/pages/AgentDetail';
import { Runs } from '@/pages/Runs';
import { TestRecords } from '@/pages/TestRecords';
import { Landing } from '@/pages/Landing';
import { Login } from '@/pages/Login';
import { useSession } from '@/lib/session';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  const session = useSession();

  return (
    <Switch>
      <Route path="/landing">
        {session ? <Redirect to="/" /> : <Landing />}
      </Route>
      <Route path="/login">
        {session ? <Redirect to="/" /> : <Login />}
      </Route>
      <Route>
        {session ? (
          <Shell>
            <Switch>
              <Route path="/" component={Dashboard} />
              <Route path="/agents" component={Agents} />
              <Route path="/agents/:id" component={AgentDetail} />
              <Route path="/runs" component={Runs} />
              <Route path="/test-records" component={TestRecords} />
              <Route component={NotFound} />
            </Switch>
          </Shell>
        ) : (
          <Redirect to="/landing" />
        )}
      </Route>
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
