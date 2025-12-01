import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth-store";
import { apiRequest } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, CheckCircle, XCircle, Copy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Layout } from "@/components/layout";

const createAdminSchema = z.object({
  email: z.string().email("Invalid email"),
  fullName: z.string().optional(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .optional(),
});

type CreateAdminForm = z.infer<typeof createAdminSchema>;

export default function AdminUsersPage() {
  const { user } = useAuthStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [tempPassword, setTempPassword] = useState<string | null>(null);

  // Check authorization
  if (!user || (user.role !== "superadmin" && user.role !== "admin")) {
    return (
      <div className="container py-10 text-center">
        <p className="text-destructive">Unauthorized access</p>
      </div>
    );
  }

  // Fetch pending teknisi
  const { data: pendingTeknisi, refetch: refetchPending } = useQuery({
    queryKey: ["/api/admin/pending-teknisi"],
  });

  // Fetch all users
  const { data: allUsers } = useQuery({
    queryKey: ["/api/users"],
  });

  // Create admin mutation
  const createAdminForm = useForm<CreateAdminForm>({
    resolver: zodResolver(createAdminSchema),
    defaultValues: {
      email: "",
      fullName: "",
      password: "",
    },
  });

  const createAdminMutation = useMutation({
    mutationFn: async (data: CreateAdminForm) => {
      const res = await apiRequest("/api/admin/create-user", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create admin");
      }
      return res.json();
    },
    onSuccess: (data) => {
      setTempPassword(data.temporaryPassword);
      toast({
        title: "Success",
        description: "Admin created successfully",
      });
      createAdminForm.reset();
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({
        queryKey: ["/api/admin/pending-teknisi"],
      });
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create admin",
      });
    },
  });

  // Approve teknisi mutation
  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest(`/api/admin/approve-teknisi/${id}`, {
        method: "POST",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to approve teknisi");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Teknisi approved" });
      refetchPending();
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to approve",
      });
    },
  });

  // Reject teknisi mutation
  const rejectMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest(`/api/admin/reject-teknisi/${id}`, {
        method: "POST",
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to reject teknisi");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Teknisi rejected" });
      refetchPending();
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to reject",
      });
    },
  });

  return (
    <Layout title="User Management">
      <div>
        <h1 className="text-3xl font-bold">User Management</h1>
        <p className="text-muted-foreground">
          Manage admins and approve teknisi
        </p>
      </div>

      <Tabs defaultValue="teknisi" className="w-full">
        <TabsList>
          <TabsTrigger value="teknisi">
            Pending Teknisi ({pendingTeknisi?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="users">All Users</TabsTrigger>
        </TabsList>

        <TabsContent value="teknisi" className="space-y-4">
          {!pendingTeknisi || pendingTeknisi.length === 0 ? (
            <Card>
              <CardContent className="pt-6 text-center text-muted-foreground">
                No pending teknisi to review
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {pendingTeknisi.map((teknisi: any) => (
                <Card
                  key={teknisi.id}
                  className="transition-shadow hover:shadow-lg"
                >
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">
                          {teknisi.fullName || teknisi.email}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {teknisi.email}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Registered:{" "}
                          {new Date(teknisi.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex gap-2 items-start">
                        <Button
                          size="sm"
                          variant="default"
                          onClick={() => approveMutation.mutate(teknisi.id)}
                          disabled={approveMutation.isPending}
                          data-testid={`button-approve-${teknisi.id}`}
                        >
                          <CheckCircle className="w-4 h-4 mr-2" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => rejectMutation.mutate(teknisi.id)}
                          disabled={rejectMutation.isPending}
                          data-testid={`button-reject-${teknisi.id}`}
                        >
                          <XCircle className="w-4 h-4 mr-2" />
                          Reject
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">All Users</h3>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                {user.role !== "superadmin" ? null : (
                  <Button data-testid="button-create-admin">
                    <Plus className="w-4 h-4 mr-2" />
                    Create Admin
                  </Button>
                )}
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Admin User</DialogTitle>
                  <DialogDescription>
                    Add a new admin. Password will be auto-generated and shown
                    once.
                  </DialogDescription>
                </DialogHeader>
                {tempPassword ? (
                  <div className="space-y-4">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 p-4 rounded">
                      <p className="text-sm font-semibold mb-2">
                        Temporary Password:
                      </p>
                      <div className="flex gap-2 items-center">
                        <code className="flex-1 bg-white dark:bg-slate-800 p-2 rounded font-mono text-sm">
                          {tempPassword}
                        </code>
                        <Button
                          size="icon"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(tempPassword);
                            toast({ title: "Copied to clipboard" });
                          }}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2">
                        Share this with the new admin. They should change it
                        after login.
                      </p>
                    </div>
                    <Button
                      onClick={() => {
                        setTempPassword(null);
                        setIsDialogOpen(false);
                      }}
                      className="w-full"
                    >
                      Done
                    </Button>
                  </div>
                ) : (
                  <Form {...createAdminForm}>
                    <form
                      onSubmit={createAdminForm.handleSubmit((data) =>
                        createAdminMutation.mutate(data)
                      )}
                      className="space-y-4"
                    >
                      <FormField
                        control={createAdminForm.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="admin@example.com"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={createAdminForm.control}
                        name="fullName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Full Name (Optional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Admin Name" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={createAdminForm.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password (optional)</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="Leave blank to auto-generate"
                                type="password"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <Button
                        type="submit"
                        disabled={createAdminMutation.isPending}
                        className="w-full"
                      >
                        {createAdminMutation.isPending && (
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        )}
                        Create Admin
                      </Button>
                    </form>
                  </Form>
                )}
              </DialogContent>
            </Dialog>
          </div>

          {!allUsers ? (
            <div className="text-center py-10">
              <Loader2 className="w-8 h-8 animate-spin mx-auto" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {allUsers.map((u: any) => (
                <Card key={u.id} className="transition-shadow hover:shadow-lg">
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <p className="font-semibold text-sm">
                          {u.fullName || u.email}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {u.email}
                        </p>
                        <div className="flex gap-2 mt-2 items-center">
                          <Badge
                            variant="outline"
                            data-testid={`badge-role-${u.id}`}
                          >
                            {u.role}
                          </Badge>
                          <Badge
                            variant={
                              u.status === "active" ? "default" : "secondary"
                            }
                            data-testid={`badge-status-${u.id}`}
                          >
                            {u.status}
                          </Badge>
                          <span className="text-xs text-muted-foreground ml-2">
                            {new Date(u.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col gap-2 items-end">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            navigator.clipboard.writeText(u.email);
                            toast({
                              title: "Copied",
                              description: "Email copied to clipboard",
                            });
                          }}
                        >
                          <Copy className="w-4 h-4 mr-2" />
                          Copy
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </Layout>
  );
}
