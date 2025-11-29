import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuthStore } from "@/lib/auth-store";
import {
  Home,
  LayoutDashboard,
  Activity,
  Bot,
  MessageSquare,
  ShoppingCart,
  Wrench,
  Users,
  Shield,
  Settings,
  LogOut,
  Package,
  Leaf,
  ClipboardList,
} from "lucide-react";

const roleColors: Record<string, string> = {
  superadmin: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400",
  admin: "bg-blue-500/20 text-blue-700 dark:text-blue-400",
  teknisi: "bg-orange-500/20 text-orange-700 dark:text-orange-400",
  customer: "bg-green-500/20 text-green-700 dark:text-green-400",
};

export function AppSidebar() {
  const [location] = useLocation();
  const { user, logout, hasRole } = useAuthStore();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${useAuthStore.getState().accessToken}`,
        },
      });
    } finally {
      logout();
    }
  };

  const mainMenuItems = [
    { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard },
    { title: "Monitoring", url: "/monitoring", icon: Activity },
    { title: "Robot Status", url: "/robots", icon: Bot },
    { title: "Forum", url: "/forum", icon: MessageSquare },
    { title: "Shop", url: "/shop", icon: ShoppingCart },
  ];

  // Adjust visible main menu items per role
  const role = user?.role;
  let visibleMainMenuItems = mainMenuItems;
  if (role === "teknisi") {
    // teknisi only sees Dashboard and Forum in main area (Maintenance is under Technician group)
    visibleMainMenuItems = mainMenuItems.filter((i) =>
      ["Dashboard", "Forum"].includes(i.title)
    );
  } else if (role === "customer") {
    // customer sees full normal main menu
    visibleMainMenuItems = mainMenuItems.filter((i) =>
      ["Dashboard", "Monitoring", "Robot Status", "Forum", "Shop"].includes(
        i.title
      )
    );
  } else if (!user) {
    // default for unauthenticated - show fewer items
    visibleMainMenuItems = mainMenuItems.filter((i) =>
      ["Dashboard", "Forum"].includes(i.title)
    );
  }

  const technicianMenuItems = [
    { title: "Maintenance", url: "/maintenance", icon: Wrench },
  ];

  const adminMenuItems = [
    { title: "Users", url: "/admin/users", icon: Users },
    { title: "Robots", url: "/admin/robots", icon: Bot },
    { title: "Products", url: "/admin/products", icon: Package },
    { title: "Orders", url: "/admin/orders", icon: ClipboardList },
  ];

  const superadminMenuItems = [
    { title: "System Logs", url: "/admin/logs", icon: Shield },
    { title: "Settings", url: "/admin/settings", icon: Settings },
  ];

  return (
    <Sidebar>
      <SidebarHeader className="p-4 border-b border-sidebar-border">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
            <Leaf className="w-5 h-5 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-lg text-sidebar-foreground">
              SAVI
            </span>
            <span className="text-xs text-sidebar-foreground/60">
              Smart Agriculture
            </span>
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {visibleMainMenuItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild isActive={location === item.url}>
                    <Link
                      href={item.url}
                      data-testid={`link-${item.title.toLowerCase()}`}
                    >
                      <item.icon className="w-4 h-4" />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {hasRole("teknisi", "admin", "superadmin") && (
          <SidebarGroup>
            <SidebarGroupLabel>Technician</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {technicianMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url}>
                      <Link
                        href={item.url}
                        data-testid={`link-${item.title.toLowerCase()}`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {hasRole("admin", "superadmin") && (
          <SidebarGroup>
            <SidebarGroupLabel>Administration</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {adminMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url}>
                      <Link
                        href={item.url}
                        data-testid={`link-${item.title.toLowerCase()}`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}

        {hasRole("superadmin") && (
          <SidebarGroup>
            <SidebarGroupLabel>Super Admin</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {superadminMenuItems.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={location === item.url}>
                      <Link
                        href={item.url}
                        data-testid={`link-${item.title.toLowerCase()}`}
                      >
                        <item.icon className="w-4 h-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>

      <SidebarFooter className="p-4 border-t border-sidebar-border">
        {user && (
          <div className="flex items-center gap-3">
            <Link href="/profile" className="flex items-center gap-3 min-w-0">
              <Avatar className="h-9 w-9 flex-shrink-0">
                {user.avatar ? (
                  <AvatarImage
                    src={user.avatar}
                    alt={user.fullName || user.username || "User avatar"}
                  />
                ) : (
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    {(() => {
                      const name = (
                        user.fullName ||
                        user.username ||
                        ""
                      ).trim();
                      const parts = name.split(/\s+/).filter(Boolean);
                      if (parts.length >= 2)
                        return (parts[0][0] + parts[1][0]).toUpperCase();
                      if (name) return name.charAt(0).toUpperCase();
                      return "?";
                    })()}
                  </AvatarFallback>
                )}
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-sidebar-foreground truncate">
                    {user.fullName || user.username}
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <Badge
                    variant="secondary"
                    className={`text-xs ${roleColors[user.role || "customer"]}`}
                  >
                    {user.role}
                  </Badge>
                  <span className="text-xs text-sidebar-foreground/60 truncate">
                    {user.email}
                  </span>
                </div>
              </div>
            </Link>
            <SidebarMenuButton
              size="sm"
              onClick={handleLogout}
              className="w-fit"
              data-testid="button-logout"
              aria-label="Logout"
            >
              <LogOut className="w-4 h-4" />
            </SidebarMenuButton>
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}
