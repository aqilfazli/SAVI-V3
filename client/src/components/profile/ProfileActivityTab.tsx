import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface ProfileActivityTabProps {
  userId?: string;
}

export function ProfileActivityTab({ userId }: ProfileActivityTabProps) {
  const { data: activities, isLoading } = useQuery({
    queryKey: ["/api/users/activity", userId],
    enabled: !!userId,
  });

  const getActivityIcon = (action: string) => {
    const icons: Record<string, string> = {
      login: "🔓",
      register: "📝",
      update_profile: "👤",
      create_thread: "💬",
      create_comment: "💭",
      create_order: "🛒",
      complete_maintenance: "🔧",
      approve_user: "✅",
    };
    return icons[action] || "📋";
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const activityList = activities?.activities || [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Aktivitas Terbaru</CardTitle>
        <CardDescription>Riwayat aktivitas Anda di SAVI</CardDescription>
      </CardHeader>
      <CardContent>
        {activityList.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada aktivitas</p>
        ) : (
          <div className="space-y-4">
            {activityList.map((activity: any, idx: number) => (
              <div key={idx} className="flex items-start gap-3 pb-4 border-b last:border-b-0">
                <span className="text-lg mt-1">{getActivityIcon(activity.action)}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium capitalize">{activity.action.replace(/_/g, " ")}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {new Date(activity.createdAt).toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
