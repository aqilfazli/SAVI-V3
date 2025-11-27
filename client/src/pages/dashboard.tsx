import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/lib/auth-store";
import { Link } from "wouter";
import {
  Users,
  Package,
  ShoppingCart,
  Bot,
  Thermometer,
  Droplets,
  Sun,
  Sprout,
  Activity,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  Wrench,
  MessageSquare,
  Shield,
  TrendingUp,
} from "lucide-react";
import type { Robot, SensorData, Product } from "@shared/schema";

function SensorCard({ 
  icon: Icon, 
  label, 
  value, 
  unit, 
  status 
}: { 
  icon: any; 
  label: string; 
  value: string; 
  unit: string; 
  status: boolean;
}) {
  return (
    <Card className={`${status ? 'border-primary/30' : 'border-destructive/30'}`}>
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
            status ? 'bg-primary/10 text-primary' : 'bg-destructive/10 text-destructive'
          }`}>
            <Icon className="w-5 h-5" />
          </div>
          <div className="flex-1">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="text-xl font-bold">{value}{unit}</p>
          </div>
          <div className="flex items-center gap-1">
            <span className={`h-2 w-2 rounded-full ${status ? 'bg-primary sensor-pulse' : 'bg-destructive'}`} />
            <span className={`text-xs ${status ? 'text-primary' : 'text-destructive'}`}>
              {status ? 'Normal' : 'Warning'}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function CustomerDashboard() {
  const { data: sensors, isLoading: sensorsLoading } = useQuery<SensorData[]>({
    queryKey: ['/api/sensors'],
  });

  const { data: robots, isLoading: robotsLoading } = useQuery<Robot[]>({
    queryKey: ['/api/robots'],
  });

  const { data: products, isLoading: productsLoading } = useQuery<Product[]>({
    queryKey: ['/api/products'],
  });

  const sensorIcons: Record<string, any> = {
    temperature: Thermometer,
    humidity: Droplets,
    soil_moisture: Sprout,
    light: Sun,
  };

  const latestSensors = sensors?.reduce((acc, sensor) => {
    if (!acc[sensor.sensorType] || new Date(sensor.createdAt!) > new Date(acc[sensor.sensorType].createdAt!)) {
      acc[sensor.sensorType] = sensor;
    }
    return acc;
  }, {} as Record<string, SensorData>) || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Real-time Monitoring</h2>
        <p className="text-muted-foreground">Current greenhouse conditions</p>
      </div>

      {sensorsLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(latestSensors).map(([type, sensor]) => (
            <SensorCard
              key={type}
              icon={sensorIcons[type] || Activity}
              label={type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
              value={parseFloat(sensor.value).toFixed(1)}
              unit={sensor.unit || ''}
              status={sensor.isNormal ?? true}
            />
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Robot Status</CardTitle>
              <CardDescription>Active harvesting robots</CardDescription>
            </div>
            <Link href="/robots">
              <Button variant="ghost" size="sm">
                View All <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {robotsLoading ? (
              <div className="space-y-3">
                {[1, 2].map(i => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {robots?.slice(0, 3).map(robot => (
                  <div key={robot.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      robot.status === 'active' ? 'bg-accent robot-active' : 
                      robot.status === 'error' ? 'bg-destructive' : 'bg-muted'
                    }`}>
                      <Bot className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{robot.name}</p>
                      <p className="text-sm text-muted-foreground">{robot.location}</p>
                    </div>
                    <Badge variant={
                      robot.status === 'active' ? 'default' :
                      robot.status === 'error' ? 'destructive' : 'secondary'
                    }>
                      {robot.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <div>
              <CardTitle>Fresh Products</CardTitle>
              <CardDescription>Available for purchase</CardDescription>
            </div>
            <Link href="/shop">
              <Button variant="ghost" size="sm">
                Shop Now <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {productsLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {products?.slice(0, 4).map(product => (
                  <div key={product.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Sprout className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{product.name}</p>
                      <p className="text-sm text-muted-foreground">Stock: {product.stock}</p>
                    </div>
                    <p className="font-bold text-primary">
                      Rp {parseFloat(product.price).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/monitoring">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <Activity className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Monitoring</h3>
                <p className="text-sm text-muted-foreground">View sensor history</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/forum">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <MessageSquare className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Forum</h3>
                <p className="text-sm text-muted-foreground">Join discussions</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/shop">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <ShoppingCart className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Shop</h3>
                <p className="text-sm text-muted-foreground">Buy fresh produce</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

function TechnicianDashboard() {
  const { data: robots } = useQuery<Robot[]>({ queryKey: ['/api/robots'] });
  
  const errorRobots = robots?.filter(r => r.status === 'error') || [];
  const maintenanceRobots = robots?.filter(r => r.status === 'maintenance') || [];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-destructive/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Errors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-8 h-8 text-destructive" />
              <span className="text-3xl font-bold">{errorRobots.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-accent/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">In Maintenance</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Wrench className="w-8 h-8 text-accent-foreground" />
              <span className="text-3xl font-bold">{maintenanceRobots.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-primary/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-8 h-8 text-primary" />
              <span className="text-3xl font-bold">{robots?.filter(r => r.status === 'active').length || 0}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {errorRobots.length > 0 && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="w-5 h-5" />
              Robots Requiring Attention
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {errorRobots.map(robot => (
                <div key={robot.id} className="flex items-center gap-3 p-3 rounded-lg bg-destructive/10">
                  <Bot className="w-8 h-8 text-destructive" />
                  <div className="flex-1">
                    <p className="font-medium">{robot.name}</p>
                    <p className="text-sm text-muted-foreground">{robot.location}</p>
                  </div>
                  <Link href={`/maintenance`}>
                    <Button variant="destructive" size="sm">
                      Start Diagnosis
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>All Robots</CardTitle>
          <Link href="/robots">
            <Button variant="outline" size="sm">View All</Button>
          </Link>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {robots?.map(robot => (
              <div key={robot.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  robot.status === 'active' ? 'bg-primary/20 text-primary' :
                  robot.status === 'error' ? 'bg-destructive/20 text-destructive' :
                  robot.status === 'maintenance' ? 'bg-accent/20 text-accent-foreground' :
                  'bg-muted text-muted-foreground'
                }`}>
                  <Bot className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium">{robot.name}</p>
                  <p className="text-sm text-muted-foreground">{robot.currentTask || robot.location}</p>
                </div>
                <div className="text-right">
                  <Badge variant={
                    robot.status === 'active' ? 'default' :
                    robot.status === 'error' ? 'destructive' : 'secondary'
                  }>
                    {robot.status}
                  </Badge>
                  <p className="text-xs text-muted-foreground mt-1">Battery: {robot.batteryLevel}%</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ['/api/stats'],
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-32" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.totalUsers || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.usersByRole?.customer || 0} customers
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Products</CardTitle>
            <Package className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.activeProducts || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.totalProducts || 0} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Orders</CardTitle>
            <ShoppingCart className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.totalOrders || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.ordersByStatus?.pending || 0} pending
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Robots</CardTitle>
            <Bot className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats?.activeRobots || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stats?.totalRobots || 0} total
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/admin/users">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <Users className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Manage Users</h3>
                <p className="text-sm text-muted-foreground">View and manage users</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/products">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <Package className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Manage Products</h3>
                <p className="text-sm text-muted-foreground">Add and edit products</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/orders">
          <Card className="hover-elevate cursor-pointer h-full">
            <CardContent className="p-6 flex items-center gap-4">
              <ShoppingCart className="w-10 h-10 text-primary" />
              <div>
                <h3 className="font-semibold">Manage Orders</h3>
                <p className="text-sm text-muted-foreground">Process orders</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}

function SuperAdminDashboard() {
  const { data: stats, isLoading } = useQuery<any>({
    queryKey: ['/api/stats'],
  });

  return (
    <div className="space-y-6">
      <AdminDashboard />

      <Card className="border-yellow-500/30 bg-yellow-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-yellow-600" />
            Super Admin Controls
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Link href="/admin/logs">
              <Card className="hover-elevate cursor-pointer">
                <CardContent className="p-4 flex items-center gap-3">
                  <Activity className="w-8 h-8 text-yellow-600" />
                  <div>
                    <h4 className="font-medium">System Logs</h4>
                    <p className="text-sm text-muted-foreground">View activity logs</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Card className="hover-elevate cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <TrendingUp className="w-8 h-8 text-yellow-600" />
                <div>
                  <h4 className="font-medium">Analytics</h4>
                  <p className="text-sm text-muted-foreground">View system metrics</p>
                </div>
              </CardContent>
            </Card>
            <Card className="hover-elevate cursor-pointer">
              <CardContent className="p-4 flex items-center gap-3">
                <Users className="w-8 h-8 text-yellow-600" />
                <div>
                  <h4 className="font-medium">Role Management</h4>
                  <p className="text-sm text-muted-foreground">Manage user roles</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function DashboardPage() {
  const { user, hasRole } = useAuthStore();

  const getDashboardTitle = () => {
    if (hasRole('superadmin')) return 'Super Admin Dashboard';
    if (hasRole('admin')) return 'Admin Dashboard';
    if (hasRole('teknisi')) return 'Technician Dashboard';
    return 'Dashboard';
  };

  const renderDashboard = () => {
    if (hasRole('superadmin')) return <SuperAdminDashboard />;
    if (hasRole('admin')) return <AdminDashboard />;
    if (hasRole('teknisi')) return <TechnicianDashboard />;
    return <CustomerDashboard />;
  };

  return (
    <Layout title={getDashboardTitle()}>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">
          Welcome back, {user?.fullName || user?.username}!
        </h1>
        <p className="text-muted-foreground">
          Here's what's happening with your SAVI system today.
        </p>
      </div>
      {renderDashboard()}
    </Layout>
  );
}
