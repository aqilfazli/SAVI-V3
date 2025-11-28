import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2 } from "lucide-react";

interface ProfileHeaderProps {
  user: {
    fullName?: string;
    email?: string;
    avatar?: string | null;
    role: string;
    status: string;
  };
}

export function ProfileHeader({ user }: ProfileHeaderProps) {
  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      superadmin: "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200",
      admin: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
      teknisi: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
      customer: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
    };
    return colors[role] || "bg-gray-100 text-gray-800";
  };

  const getStatusIcon = (status: string) => {
    if (status === "active") return <CheckCircle2 className="w-4 h-4" />;
    return <AlertCircle className="w-4 h-4" />;
  };

  const getStatusColor = (status: string) => {
    if (status === "active") return "text-green-600 dark:text-green-400";
    if (status === "pending") return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-4">
        <Avatar className="w-20 h-20">
          <AvatarImage src={user.avatar || ""} alt={user.fullName} />
          <AvatarFallback>{user.fullName?.[0] || "U"}</AvatarFallback>
        </Avatar>

        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-2xl font-bold">{user.fullName || "User"}</h1>
            <Badge className={getRoleColor(user.role)}>
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </Badge>
          </div>
          <p className="text-muted-foreground mb-2">{user.email}</p>
          <div className="flex items-center gap-2">
            <div className={`flex items-center gap-1 ${getStatusColor(user.status)}`}>
              {getStatusIcon(user.status)}
              <span className="capitalize text-sm">{user.status}</span>
            </div>
          </div>
        </div>
      </div>

      {user.role === "teknisi" && user.status === "pending" && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Akun Anda sedang menunggu persetujuan admin. Silakan hubungi administrator.
          </AlertDescription>
        </Alert>
      )}

      {user.status === "suspended" && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Akun Anda telah dinonaktifkan. Silakan hubungi administrator.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
}
