import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import { apiRequest } from "@/lib/auth-store";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Bot,
  Battery,
  MapPin,
  Activity,
  Leaf,
  Package,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Zap,
  Wrench,
} from "lucide-react";
import type { Robot } from "@shared/schema";

const statusConfig: Record<
  string,
  { color: string; bgColor: string; icon: any }
> = {
  active: { color: "text-primary", bgColor: "bg-primary/10", icon: Activity },
  idle: {
    color: "text-muted-foreground",
    bgColor: "bg-muted",
    icon: CheckCircle,
  },
  charging: {
    color: "text-yellow-500",
    bgColor: "bg-yellow-500/10",
    icon: Zap,
  },
  maintenance: {
    color: "text-orange-500",
    bgColor: "bg-orange-500/10",
    icon: Wrench,
  },
  error: {
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    icon: AlertTriangle,
  },
};

function RobotCard({
  robot,
  onRemove,
}: {
  robot: Robot;
  onRemove?: () => void;
}) {
  const { hasRole } = useAuthStore();
  const config = statusConfig[robot.status] || statusConfig.idle;
  const StatusIcon = config.icon;

  return (
    <Card
      className={
        robot.status === "active"
          ? "border-primary/30"
          : robot.status === "error"
          ? "border-destructive/30"
          : ""
      }
    >
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-full ${
                config.bgColor
              } flex items-center justify-center ${
                robot.status === "active" ? "robot-active" : ""
              }`}
            >
              <Bot className={`w-6 h-6 ${config.color}`} />
            </div>
            <div>
              <CardTitle className="text-lg">{robot.name}</CardTitle>
              <CardDescription>{robot.serialNumber}</CardDescription>
            </div>
          </div>
          <Badge
            variant={
              robot.status === "active"
                ? "default"
                : robot.status === "error"
                ? "destructive"
                : "secondary"
            }
            className="flex items-center gap-1"
          >
            <StatusIcon className="w-3 h-3" />
            {robot.status}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Location</p>
              <p className="text-sm font-medium">
                {robot.location || "Unknown"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Battery className="w-4 h-4 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Battery</p>
              <div className="flex items-center gap-2">
                <Progress
                  value={robot.batteryLevel || 0}
                  className="w-16 h-2"
                />
                <span className="text-sm font-medium">
                  {robot.batteryLevel}%
                </span>
              </div>
            </div>
          </div>
        </div>

        {robot.currentTask && (
          <div className="p-3 rounded-lg bg-muted/50">
            <p className="text-xs text-muted-foreground mb-1">Current Task</p>
            <p className="text-sm font-medium">{robot.currentTask}</p>
          </div>
        )}

        {(robot.plantHeight ||
          robot.leafColor ||
          robot.leafCount ||
          robot.basketFill !== null) && (
          <div className="grid grid-cols-2 gap-3 pt-2 border-t">
            {robot.plantHeight && (
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Plant Height</p>
                  <p className="text-sm font-medium">{robot.plantHeight} cm</p>
                </div>
              </div>
            )}
            {robot.leafColor && (
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full border"
                  style={{
                    backgroundColor:
                      robot.leafColor === "green" ? "#22c55e" : robot.leafColor,
                  }}
                />
                <div>
                  <p className="text-xs text-muted-foreground">Leaf Color</p>
                  <p className="text-sm font-medium capitalize">
                    {robot.leafColor}
                  </p>
                </div>
              </div>
            )}
            {robot.leafCount && (
              <div className="flex items-center gap-2">
                <Leaf className="w-4 h-4 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Leaf Count</p>
                  <p className="text-sm font-medium">
                    {robot.leafCount} leaves
                  </p>
                </div>
              </div>
            )}
            {robot.basketFill !== null && (
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-accent-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Basket Fill</p>
                  <div className="flex items-center gap-2">
                    <Progress value={robot.basketFill} className="w-12 h-2" />
                    <span className="text-sm font-medium">
                      {robot.basketFill}%
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Calendar className="w-3 h-3" />
            {robot.nextMaintenance ? (
              <span>
                Next maintenance:{" "}
                {new Date(robot.nextMaintenance).toLocaleDateString()}
              </span>
            ) : (
              <span>No maintenance scheduled</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {hasRole("teknisi", "admin", "superadmin") &&
              robot.status === "error" && (
                <Button size="sm" variant="destructive">
                  Start Diagnosis
                </Button>
              )}
            {onRemove && (
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (
                    window.confirm(
                      `Remove your ownership of robot '${robot.name}'?`
                    )
                  ) {
                    onRemove();
                  }
                }}
              >
                Remove
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function RobotsPage() {
  const [wsRobots, setWsRobots] = useState<Robot[]>([]);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [serialNumber, setSerialNumber] = useState("");
  const { isAuthenticated, accessToken } = useAuthStore();

  const createRobotMutation = useMutation({
    mutationFn: async (payload: { serialNumber: string }) => {
      const res = await apiRequest("/api/robots", {
        method: "POST",
        body: JSON.stringify({ serialNumber: payload.serialNumber }),
      });
      if (!res.ok) throw new Error("Failed to create robot");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/robots"] });
      setIsCreateOpen(false);
      setSerialNumber("");
    },
  });

  const { toast } = useToast();
  const deleteOwnershipMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest(`/api/robots/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Failed to remove ownership");
      return res.json();
    },
    // Optimistic update: remove robot locally immediately
    onMutate: async (id: string) => {
      await queryClient.cancelQueries({ queryKey: ["/api/robots"] });
      const previous = queryClient.getQueryData<Robot[]>(["/api/robots"]);

      // update cached list immediately
      if (previous) {
        queryClient.setQueryData<Robot[]>(
          ["/api/robots"],
          previous.filter((r) => r.id !== id)
        );
      }

      // also update wsRobots local state if present
      setWsRobots((prev) => prev.filter((r) => r.id !== id));

      return { previous };
    },
    onError: (err: any, _vars, context: any) => {
      // rollback cache
      if (context?.previous) {
        queryClient.setQueryData(["/api/robots"], context.previous);
      }
      toast({ title: "Error", description: err?.message });
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/robots"] });
      toast({ title: "Robot unassigned" });
    },
  });

  const { data: initialRobots, isLoading } = useQuery<Robot[]>({
    queryKey: ["/api/robots"],
  });

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws`);

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "get_robots" }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "robot_update") {
          const incoming: Robot[] = message.data || [];
          // If current user is superadmin, show all incoming robots.
          // Otherwise, only show robots that are present in the cached `/api/robots`
          // (which represents robots owned by the current user).
          const { user } = useAuthStore.getState();
          if (user?.role === "superadmin") {
            setWsRobots(incoming);
          } else {
            const cached =
              queryClient.getQueryData<Robot[]>(["/api/robots"]) || [];
            const ownedIds = new Set(cached.map((r) => r.id));
            setWsRobots(incoming.filter((r) => ownedIds.has(r.id)));
          }
        }
      } catch (e) {
        console.error("WebSocket error:", e);
      }
    };

    ws.onerror = () => {
      console.log("WebSocket error, using HTTP fallback");
    };

    return () => {
      ws.close();
    };
  }, []);

  const robots = wsRobots.length > 0 ? wsRobots : initialRobots || [];

  const statusCounts = robots.reduce((acc, robot) => {
    acc[robot.status] = (acc[robot.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  if (isLoading) {
    return (
      <Layout title="Robot Status">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-72" />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Robot Status">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Harvesting Robots</h2>
            <p className="text-muted-foreground">
              Monitor and manage SAVI autonomous robots
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary sensor-pulse" />
            <span className="text-sm text-muted-foreground">Live Status</span>
          </div>
        </div>

        <div className="mb-4 flex justify-end">
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button disabled={!isAuthenticated}>Add Robot</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Robot</DialogTitle>
                <DialogDescription>
                  Add a new robot by its serial number and associate it with
                  your account.
                </DialogDescription>
              </DialogHeader>
              <div className="py-2">
                <Input
                  value={serialNumber}
                  onChange={(e) => setSerialNumber(e.target.value)}
                  placeholder="Serial Number"
                />
              </div>
              <DialogFooter>
                <Button
                  disabled={!serialNumber || createRobotMutation.isLoading}
                  onClick={() => createRobotMutation.mutate({ serialNumber })}
                >
                  Create
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {Object.entries(statusConfig).map(([status, config]) => {
            const Icon = config.icon;
            return (
              <Card
                key={status}
                className={statusCounts[status] ? "" : "opacity-50"}
              >
                <CardContent className="p-4 flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-full ${config.bgColor} flex items-center justify-center`}
                  >
                    <Icon className={`w-5 h-5 ${config.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {statusCounts[status] || 0}
                    </p>
                    <p className="text-xs text-muted-foreground capitalize">
                      {status}
                    </p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {robots.map((robot) => {
            return (
              <RobotCard
                key={robot.id}
                robot={robot}
                onRemove={() => deleteOwnershipMutation.mutate(robot.id)}
              />
            );
          })}
        </div>

        {robots.length === 0 && (
          <Card className="p-12 text-center">
            <Bot className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No Robots Found</h3>
            <p className="text-muted-foreground">
              No harvesting robots are currently registered in the system.
            </p>
          </Card>
        )}
      </div>
    </Layout>
  );
}
