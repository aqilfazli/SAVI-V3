import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";

interface RolePanelsProps {
  role: string;
  stats?: Record<string, any>;
}

export function RolePanelSuperadmin({ stats }: { stats?: Record<string, any> }) {
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Hak Akses Superadmin</CardTitle>
          <CardDescription>Daftar hak akses superadmin di sistem</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Kelola semua user
            </li>
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Kelola admin
            </li>
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Ubah role dan status user
            </li>
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Lihat system logs
            </li>
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Kelola produk & forum
            </li>
            <li className="flex items-center gap-2">
              <Badge variant="outline">✓</Badge> Akses semua sensor & robot logs
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Statistik Sistem</CardTitle>
          <CardDescription>Ringkasan data sistem SAVI</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Total User</p>
            <p className="text-2xl font-bold">{stats?.totalUsers || 0}</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Total Admin</p>
            <p className="text-2xl font-bold">{stats?.totalAdmins || 0}</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Teknisi Pending</p>
            <p className="text-2xl font-bold">{stats?.pendingTechs || 0}</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="text-sm text-muted-foreground">Customer Aktif</p>
            <p className="text-2xl font-bold">{stats?.activeCustomers || 0}</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function RolePanelAdmin() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Kemampuan Admin</CardTitle>
        <CardDescription>Daftar aksi yang dapat Anda lakukan</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <Badge variant="outline">✓</Badge> Verifikasi teknisi baru
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="outline">✓</Badge> Suspend/aktivasi customer & teknisi
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="outline">✓</Badge> Kelola produk e-commerce
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="outline">✓</Badge> Moderasi forum diskusi
          </li>
          <li className="flex items-center gap-2">
            <Badge variant="outline">✓</Badge> Lihat laporan maintenance
          </li>
        </ul>
      </CardContent>
    </Card>
  );
}

export function RolePanelTeknisi({ stats }: { stats?: Record<string, any> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ringkasan Maintenance</CardTitle>
        <CardDescription>Performa maintenance Anda</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4">
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Total Task</p>
          <p className="text-2xl font-bold">{stats?.totalTasks || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Selesai</p>
          <p className="text-2xl font-bold text-green-600">{stats?.completedTasks || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Dalam Proses</p>
          <p className="text-2xl font-bold text-blue-600">{stats?.inProgressTasks || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Pending</p>
          <p className="text-2xl font-bold text-yellow-600">{stats?.pendingTasks || 0}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export function RolePanelCustomer({ stats }: { stats?: Record<string, any> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Ringkasan Pesanan</CardTitle>
        <CardDescription>Aktivitas belanja Anda</CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4">
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Total Pesanan</p>
          <p className="text-2xl font-bold">{stats?.totalOrders || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Dalam Proses</p>
          <p className="text-2xl font-bold text-blue-600">{stats?.activeOrders || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Selesai</p>
          <p className="text-2xl font-bold text-green-600">{stats?.completedOrders || 0}</p>
        </div>
        <div className="p-3 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">Total Belanja</p>
          <p className="text-xl font-bold">Rp {(stats?.totalSpent || 0).toLocaleString("id-ID")}</p>
        </div>
      </CardContent>
    </Card>
  );
}
