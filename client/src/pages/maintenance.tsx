import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Layout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle,
  AlertTriangle,
  Calendar,
  Bot,
  ClipboardList,
} from "lucide-react";
import type { MaintenanceTask, Robot } from "@shared/schema";

const taskSchema = z.object({
  title: z.string().min(3, "Title is required"),
  description: z.string().optional(),
  robotId: z.string().optional(),
  priority: z.string().default("medium"),
  scheduledDate: z.string().optional(),
});

type TaskForm = z.infer<typeof taskSchema>;

const statusConfig: Record<string, { color: string; icon: any }> = {
  scheduled: {
    color: "bg-blue-500/10 text-blue-700 dark:text-blue-400",
    icon: Calendar,
  },
  in_progress: {
    color: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
    icon: Clock,
  },
  completed: {
    color: "bg-green-500/10 text-green-700 dark:text-green-400",
    icon: CheckCircle,
  },
  cancelled: { color: "bg-muted text-muted-foreground", icon: AlertTriangle },
};

const priorityConfig: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-yellow-500/10 text-yellow-700 dark:text-yellow-400",
  high: "bg-orange-500/10 text-orange-700 dark:text-orange-400",
  critical: "bg-destructive/10 text-destructive",
};

function TaskCard({
  task,
  onUpdateStatus,
}: {
  task: MaintenanceTask;
  onUpdateStatus: (id: string, status: string) => void;
}) {
  const config = statusConfig[task.status] || statusConfig.scheduled;
  const StatusIcon = config.icon;

  return (
    <Card
      className={task.priority === "critical" ? "border-destructive/30" : ""}
    >
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full ${config.color} flex items-center justify-center`}
            >
              <StatusIcon className="w-5 h-5" />
            </div>
            <div>
              <CardTitle className="text-base">{task.title}</CardTitle>
              <CardDescription>
                {task.scheduledDate
                  ? `Scheduled: ${new Date(
                      task.scheduledDate
                    ).toLocaleDateString()}`
                  : `Created: ${new Date(
                      task.createdAt!
                    ).toLocaleDateString()}`}
              </CardDescription>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Badge className={config.color}>
              {task.status.replace("_", " ")}
            </Badge>
            <Badge
              variant="outline"
              className={priorityConfig[task.priority || "medium"]}
            >
              {task.priority}
            </Badge>
          </div>
        </div>
      </CardHeader>
      {task.description && (
        <CardContent>
          <p className="text-sm text-muted-foreground">{task.description}</p>
        </CardContent>
      )}
      <CardFooter className="flex flex-wrap gap-2">
        {task.status === "scheduled" && (
          <Button
            size="sm"
            onClick={() => onUpdateStatus(task.id, "in_progress")}
            data-testid={`button-start-task-${task.id}`}
          >
            Start Task
          </Button>
        )}
        {task.status === "in_progress" && (
          <Button
            size="sm"
            onClick={() => onUpdateStatus(task.id, "completed")}
            data-testid={`button-complete-task-${task.id}`}
          >
            <CheckCircle className="w-4 h-4 mr-1" />
            Mark Complete
          </Button>
        )}
        {task.status !== "completed" && task.status !== "cancelled" && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onUpdateStatus(task.id, "cancelled")}
            data-testid={`button-cancel-task-${task.id}`}
          >
            Cancel
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}

export default function MaintenancePage() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const { toast } = useToast();
  const { accessToken } = useAuthStore();

  const { data: tasks, isLoading } = useQuery<MaintenanceTask[]>({
    queryKey: ["/api/maintenance"],
  });

  const { data: robots } = useQuery<Robot[]>({
    queryKey: [
      useAuthStore.getState().user?.role === "teknisi"
        ? "/api/robots/all"
        : "/api/robots",
    ],
  });

  const form = useForm<TaskForm>({
    resolver: zodResolver(taskSchema),
    defaultValues: {
      title: "",
      description: "",
      priority: "medium",
    },
  });

  const createTaskMutation = useMutation({
    mutationFn: async (data: TaskForm) => {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          ...data,
          scheduledDate: data.scheduledDate
            ? new Date(data.scheduledDate)
            : undefined,
        }),
      });
      if (!response.ok) throw new Error("Failed to create task");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance"] });
      setIsCreateOpen(false);
      form.reset();
      toast({
        title: "Task Created",
        description: "Maintenance task has been scheduled.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create task.",
      });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const response = await fetch(`/api/maintenance/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          status,
          completedDate: status === "completed" ? new Date() : undefined,
        }),
      });
      if (!response.ok) throw new Error("Failed to update task");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/maintenance"] });
      toast({
        title: "Task Updated",
        description: "Task status has been updated.",
      });
    },
  });

  const tasksByStatus = {
    scheduled: tasks?.filter((t) => t.status === "scheduled") || [],
    in_progress: tasks?.filter((t) => t.status === "in_progress") || [],
    completed: tasks?.filter((t) => t.status === "completed") || [],
    cancelled: tasks?.filter((t) => t.status === "cancelled") || [],
  };

  if (isLoading) {
    return (
      <Layout title="Maintenance">
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Maintenance Management">
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold">Robot Maintenance</h2>
            <p className="text-muted-foreground">
              Schedule and track maintenance tasks for SAVI robots
            </p>
          </div>
          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-new-task">
                <Plus className="w-4 h-4 mr-2" />
                New Task
              </Button>
            </DialogTrigger>
            <DialogContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit((data) =>
                    createTaskMutation.mutate(data)
                  )}
                >
                  <DialogHeader>
                    <DialogTitle>Create Maintenance Task</DialogTitle>
                    <DialogDescription>
                      Schedule a new maintenance task for a robot
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <FormField
                      control={form.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Task title"
                              {...field}
                              data-testid="input-task-title"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="robotId"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Robot (Optional)</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-robot">
                                <SelectValue placeholder="Select robot" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {robots?.map((robot) => (
                                <SelectItem key={robot.id} value={robot.id}>
                                  {robot.name} ({robot.serialNumber})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="priority"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Priority</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger data-testid="select-priority">
                                <SelectValue placeholder="Select priority" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="low">Low</SelectItem>
                              <SelectItem value="medium">Medium</SelectItem>
                              <SelectItem value="high">High</SelectItem>
                              <SelectItem value="critical">Critical</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="scheduledDate"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scheduled Date (Optional)</FormLabel>
                          <FormControl>
                            <Input
                              type="date"
                              {...field}
                              data-testid="input-scheduled-date"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Task details..."
                              {...field}
                              data-testid="input-task-description"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <DialogFooter>
                    <Button
                      type="submit"
                      disabled={createTaskMutation.isPending}
                      data-testid="button-create-task"
                    >
                      Create Task
                    </Button>
                  </DialogFooter>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-blue-500/10 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {tasksByStatus.scheduled.length}
                </p>
                <p className="text-xs text-muted-foreground">Scheduled</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-yellow-500/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-yellow-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {tasksByStatus.in_progress.length}
                </p>
                <p className="text-xs text-muted-foreground">In Progress</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {tasksByStatus.completed.length}
                </p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">
                  {tasksByStatus.cancelled.length}
                </p>
                <p className="text-xs text-muted-foreground">Cancelled</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Tasks</TabsTrigger>
            <TabsTrigger value="scheduled">Scheduled</TabsTrigger>
            <TabsTrigger value="in_progress">In Progress</TabsTrigger>
            <TabsTrigger value="completed">Completed</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="space-y-4">
            {tasks?.length === 0 ? (
              <Card className="p-12 text-center">
                <ClipboardList className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No Tasks</h3>
                <p className="text-muted-foreground mb-4">
                  No maintenance tasks have been created yet.
                </p>
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Create Task
                </Button>
              </Card>
            ) : (
              tasks?.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onUpdateStatus={(id, status) =>
                    updateStatusMutation.mutate({ id, status })
                  }
                />
              ))
            )}
          </TabsContent>

          {["scheduled", "in_progress", "completed"].map((status) => (
            <TabsContent key={status} value={status} className="space-y-4">
              {tasksByStatus[status as keyof typeof tasksByStatus].length ===
              0 ? (
                <Card className="p-6 text-center">
                  <p className="text-muted-foreground">
                    No {status.replace("_", " ")} tasks
                  </p>
                </Card>
              ) : (
                tasksByStatus[status as keyof typeof tasksByStatus].map(
                  (task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onUpdateStatus={(id, status) =>
                        updateStatusMutation.mutate({ id, status })
                      }
                    />
                  )
                )
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </Layout>
  );
}
