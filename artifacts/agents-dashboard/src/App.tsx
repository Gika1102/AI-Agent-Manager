import { useEffect, useState } from 'react';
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
import { getSession, useSession, ROLE_DASHBOARD_PATHS } from '@/lib/session';
import { verifySession } from '@/lib/auth';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

/** Validates a persisted session against the server before rendering routes. */
function useAuthBootstrap(): boolean {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (getSession()) {
        await verifySession();
      }
      if (!cancelled) setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return ready;
}

function BootSplash() {
  return (
    <div className="min-h-[100dvh] flex items-center justify-center bg-background">
      <div className="flex items-center gap-3 text-muted-foreground">
        <span className="material-symbols-outlined animate-spin text-primary">
          progress_activity
        </span>
        <span className="text-sm uppercase tracking-widest">Verificando sessão…</span>
      </div>
    </div>
  );
}

function Router() {
  const session = useSession();
  const ready = useAuthBootstrap();

  if (!ready) return <BootSplash />;

  return (
    <Switch>
      <Route path="/landing">
        {session ? <Redirect to={session.redirect} /> : <Landing />}
      </Route>
      <Route path="/login">
        {session ? <Redirect to={session.redirect} /> : <Login />}
      </Route>
      <Route>
        {session ? (
          <Shell>
            <Switch>
              <Route path="/">
                <Redirect to={session.redirect} />
              </Route>
              {ROLE_DASHBOARD_PATHS.map((path) => (
                <Route key={path} path={path}>
                  {path === session.redirect ? (
                    <Dashboard />
                  ) : (
                    <Redirect to={session.redirect} />
                  )}
                </Route>
              ))}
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
