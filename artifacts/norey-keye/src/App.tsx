import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';

import Welcome from '@/pages/welcome';
import Home from '@/pages/home';
import Admin from '@/pages/admin';
import Medicines from '@/pages/medicines';
import Payments from '@/pages/payments';
import BaharHome from '@/pages/bahar-home';
import BaharAdmin from '@/pages/bahar-admin';
import { RealtimeNotifier } from '@/components/RealtimeNotifier';
import { NotificationProvider } from '@/contexts/NotificationContext';

const queryClient = new QueryClient();

// Set RTL globally
document.documentElement.dir = 'rtl';

function Router() {
  return (
    <Switch>
      <Route path="/" component={Welcome} />
      <Route path="/home" component={Home} />
      <Route path="/admin" component={Admin} />
      <Route path="/bahar/home" component={BaharHome} />
      <Route path="/bahar/admin" component={BaharAdmin} />
      <Route path="/hapakan" component={Medicines} />
      <Route path="/paredan" component={Payments} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <NotificationProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <RealtimeNotifier />
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </NotificationProvider>
    </QueryClientProvider>
  );
}

export default App;