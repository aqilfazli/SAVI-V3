import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/lib/theme-provider";
import { useAuthStore } from "@/lib/auth-store";
import { useEffect } from "react";
import type { UserRole } from "@shared/schema";

import LandingPage from "@/pages/landing";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import DashboardPage from "@/pages/dashboard";
import MonitoringPage from "@/pages/monitoring";
import RobotsPage from "@/pages/robots";
import ShopPage from "@/pages/shop";
import ForumPage from "@/pages/forum";
import MaintenancePage from "@/pages/maintenance";
import ProfilePage from "@/pages/profile";
import AdminUsersPage from "@/pages/admin/users";
import AdminProductsPage from "@/pages/admin/products";
import AdminOrdersPage from "@/pages/admin/orders";
import AdminLogsPage from "@/pages/admin/logs";
import NotFound from "@/pages/not-found";
import AdminRobotsPage from "./pages/admin/robots";

function ProtectedRoute({
  component: Component,
  roles,
}: {
  component: React.ComponentType;
  roles?: UserRole[];
}) {
  const { isAuthenticated, hasRole, isLoading } = useAuthStore();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setLocation("/login");
    }
  }, [isAuthenticated, isLoading, setLocation]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  if (roles && roles.length > 0 && !hasRole(...roles)) {
    return <NotFound />;
  }

  return <Component />;
}

function Router() {
  const { isAuthenticated } = useAuthStore();

  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <LoginPage />}
      </Route>
      <Route path="/register">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <RegisterPage />}
      </Route>

      <Route path="/dashboard">
        <ProtectedRoute
          component={DashboardPage}
          roles={["customer", "superadmin", "admin", "teknisi"]}
        />
      </Route>
      <Route path="/monitoring">
        <ProtectedRoute
          component={MonitoringPage}
          roles={["customer", "superadmin", "admin"]}
        />
      </Route>
      <Route path="/robots">
        <ProtectedRoute
          component={RobotsPage}
          roles={["customer", "superadmin", "admin", "teknisi"]}
        />
      </Route>
      <Route path="/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>
      <Route path="/shop" component={ShopPage} />
      <Route path="/forum" component={ForumPage} />
      <Route path="/maintenance">
        <ProtectedRoute
          component={MaintenancePage}
          roles={["teknisi", "admin", "superadmin"]}
        />
      </Route>
      <Route path="/profile">
        <ProtectedRoute component={ProfilePage} />
      </Route>

      <Route path="/admin/users">
        <ProtectedRoute
          component={AdminUsersPage}
          roles={["admin", "superadmin"]}
        />
      </Route>
      <Route path="/admin/products">
        <ProtectedRoute
          component={AdminProductsPage}
          roles={["admin", "superadmin"]}
        />
      </Route>
      <Route path="/admin/robots">
        <ProtectedRoute
          component={AdminRobotsPage}
          roles={["admin", "superadmin"]}
        />
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute
          component={AdminOrdersPage}
          roles={["admin", "superadmin"]}
        />
      </Route>
      <Route path="/admin/logs">
        <ProtectedRoute component={AdminLogsPage} roles={["superadmin"]} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const { setLoading } = useAuthStore();

  useEffect(() => {
    setLoading(false);
  }, [setLoading]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
