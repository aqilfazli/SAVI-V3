import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/auth-store";
import { queryClient } from "@/lib/queryClient";
import { useAuthStore } from "@/lib/auth-store";

type Robot = {
  id: number;
  name: string;
  serialNumber: string;
  status?: string;
  createdAt?: string;
  updatedAt?: string;
};

export default function AdminRobotsPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", serialNumber: "" });
  const [editingId, setEditingId] = useState<number | null>(null);

  const { data: robots = [], isLoading } = useQuery<Robot[]>({
    queryKey: ["admin/robots"],
    queryFn: async () => {
      const res = await apiRequest("/api/admin/robots");
      if (!res.ok) throw new Error("Failed to load robots");
      return res.json();
    },
  });

  const createMutation = useMutation({
    mutationFn: async (payload: Partial<Robot>) => {
      const res = await apiRequest("/api/admin/robots", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Create failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin/robots"] });
      setForm({ name: "", serialNumber: "" });
      toast({ title: "Robot created" });
    },
    onError: (err: any) => toast({ title: "Error", description: err?.message }),
  });

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
    }: {
      id: number;
      payload: Partial<Robot>;
    }) => {
      const res = await apiRequest(`/api/admin/robots/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      console.log("Update response:", res);
      if (!res.ok) throw new Error("Update failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin/robots"] });
      setEditingId(null);
      setForm({ name: "", serialNumber: "" });
      toast({ title: "Robot updated" });
    },
    onError: (err: any) => toast({ title: "Error", description: err?.message }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const res = await apiRequest(`/api/admin/robots/${id}`, {
        method: "DELETE",
      });
      console.log(res);
      if (!res.ok) throw new Error("Delete failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin/robots"] });
      toast({ title: "Robot deleted" });
    },
    onError: (err: any) => toast({ title: "Error", description: err?.message }),
  });

  const startEdit = (r: Robot) => {
    setEditingId(r.id);
    setForm({
      name: r.name || "",
      serialNumber: r.serialNumber || "",
    });
  };

  return (
    <Layout title="Admin - Robots">
      <div className="max-w-5xl mx-auto py-8">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold">Robots</h2>
        </div>

        <div className="mb-6 p-4 border rounded-md">
          <h3 className="font-medium mb-3">
            {editingId ? "Edit Robot" : "Create Robot"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))}
            />
            <Input
              placeholder="Serial Number"
              value={form.serialNumber}
              onChange={(e) =>
                setForm((s) => ({ ...s, serialNumber: e.target.value }))
              }
            />
          </div>
          <div className="mt-3 flex gap-2">
            {editingId ? (
              <>
                <Button
                  onClick={() =>
                    updateMutation.mutate({ id: editingId, payload: form })
                  }
                  disabled={updateMutation.isLoading}
                >
                  Save
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditingId(null);
                    setForm({ name: "", serialNumber: "" });
                  }}
                >
                  Cancel
                </Button>
              </>
            ) : (
              <Button
                onClick={() => createMutation.mutate(form)}
                disabled={createMutation.isLoading}
              >
                Create
              </Button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border rounded-md">
          <table className="w-full text-sm">
            <thead className="">
              <tr>
                <th className="px-4 py-2 text-left">Name</th>
                <th className="px-4 py-2 text-left">Serial</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-4 text-center text-sm text-muted-foreground"
                  >
                    Loading...
                  </td>
                </tr>
              ) : robots.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="p-4 text-center text-sm text-muted-foreground"
                  >
                    No robots found.
                  </td>
                </tr>
              ) : (
                robots.map((r) => (
                  <tr key={r.id} className="border-t">
                    <td className="px-4 py-2">{r.name}</td>
                    <td className="px-4 py-2">{r.serialNumber}</td>
                    <td className="px-4 py-2">{r.status || "-"}</td>
                    <td className="px-4 py-2 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <Button size="sm" onClick={() => startEdit(r)}>
                          Edit
                        </Button>
                        {useAuthStore.getState().hasRole("superadmin") ? (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => {
                              if (
                                window.confirm(
                                  `Are you sure you want to delete robot '${r.name}'? This action cannot be undone.`
                                )
                              ) {
                                deleteMutation.mutate(r.id);
                              }
                            }}
                          >
                            Delete
                          </Button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
