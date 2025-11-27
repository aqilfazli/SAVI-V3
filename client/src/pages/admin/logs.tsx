import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Activity, 
  LogIn,
  LogOut,
  UserPlus,
  Shield,
  Package,
  ShoppingCart,
  MessageSquare
} from "lucide-react";
import type { ActivityLog } from "@shared/schema";

const actionIcons: Record<string, any> = {
  login: LogIn,
  logout: LogOut,
  register: UserPlus,
  update_role: Shield,
  create: Package,
  update: Package,
  delete: Package,
};

const actionColors: Record<string, string> = {
  login: "bg-green-500/10 text-green-700 dark:text-green-400",
  logout: "bg-muted text-muted-foreground",
  register: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
  update_role: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  create: "bg-primary/10 text-primary",
  update: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  delete: "bg-destructive/10 text-destructive",
};

export default function AdminLogsPage() {
  const { data: logs, isLoading } = useQuery<ActivityLog[]>({
    queryKey: ['/api/logs'],
  });

  if (isLoading) {
    return (
      <Layout title="System Logs">
        <Skeleton className="h-96" />
      </Layout>
    );
  }

  return (
    <Layout title="System Logs">
      <div className="space-y-6">
        <Card className="border-yellow-500/30 bg-yellow-500/5">
          <CardContent className="p-4 flex items-center gap-3">
            <Shield className="w-6 h-6 text-yellow-600" />
            <div>
              <p className="font-medium">Super Admin Access</p>
              <p className="text-sm text-muted-foreground">
                Viewing system activity logs. This data is only accessible to super administrators.
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5" />
              Activity Logs
            </CardTitle>
            <CardDescription>
              Recent system activity and user actions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action</TableHead>
                  <TableHead>Entity</TableHead>
                  <TableHead>User ID</TableHead>
                  <TableHead>IP Address</TableHead>
                  <TableHead>Timestamp</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs?.map(log => {
                  const Icon = actionIcons[log.action] || Activity;
                  const color = actionColors[log.action] || "bg-muted text-muted-foreground";
                  return (
                    <TableRow key={log.id}>
                      <TableCell>
                        <Badge className={`${color} gap-1`}>
                          <Icon className="w-3 h-3" />
                          {log.action.replace('_', ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize">{log.entity || '-'}</span>
                        {log.entityId && (
                          <span className="text-xs text-muted-foreground ml-1">
                            ({log.entityId.slice(0, 8)}...)
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-sm">
                        {log.userId ? `${log.userId.slice(0, 8)}...` : '-'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {log.ipAddress || '-'}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {log.createdAt ? new Date(log.createdAt).toLocaleString() : '-'}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            {(!logs || logs.length === 0) && (
              <div className="text-center py-8">
                <Activity className="w-10 h-10 mx-auto text-muted-foreground mb-2" />
                <p className="text-muted-foreground">No activity logs found</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
