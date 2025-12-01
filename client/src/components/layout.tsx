import { type ReactNode } from "react";
import {
  SidebarProvider,
  SidebarTrigger,
  SidebarInset,
} from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import { Separator } from "@/components/ui/separator";
import { Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { useAuthStore } from "@/lib/auth-store";

interface LayoutProps {
  children: ReactNode;
  title?: string;
}

export function Layout({ children, title }: LayoutProps) {
  const { user } = useAuthStore();
  const [, setLocation] = useLocation();

  const [notifications, setNotifications] = useState<Array<any>>([]);

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws`);

    ws.onopen = () => {
      // optionally identify or request initial notifications
      // console.log("notifications websocket open");
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data);
        if (msg?.type === "notification") {
          // new notification
          setNotifications((prev) =>
            [
              { ...msg.data, id: Date.now() + Math.random(), read: false },
              ...prev,
            ].slice(0, 50)
          );
        }
      } catch (e) {
        // ignore parsing errors
      }
    };

    ws.onclose = () => {
      // console.log("notifications websocket closed");
    };

    return () => ws.close();
  }, []);

  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex flex-col flex-1 overflow-hidden">
          <header className="flex h-14 items-center justify-between gap-4 border-b bg-background px-4 sticky top-0 z-50">
            <div className="flex items-center gap-2">
              <SidebarTrigger data-testid="button-sidebar-toggle" />
              <Separator orientation="vertical" className="h-6" />
              {title && <h1 className="text-lg font-semibold">{title}</h1>}
            </div>
            <div className="flex items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    data-testid="button-notifications"
                  >
                    <Bell className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent sideOffset={8} className="w-80">
                  <DropdownMenuLabel>Notifications</DropdownMenuLabel>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 && (
                      <div className="px-3 py-2 text-sm text-muted-foreground">
                        No notifications
                      </div>
                    )}
                    {notifications.map((n) => (
                      <DropdownMenuItem
                        key={n.id}
                        onSelect={() => {
                          // mark read and navigate if order link present
                          setNotifications((prev) =>
                            prev.map((p) =>
                              p.id === n.id ? { ...p, read: true } : p
                            )
                          );
                        }}
                      >
                        <div className="flex flex-col">
                          <span className="text-sm">{n.message}</span>
                          {n.order?.id && (
                            <span className="text-xs text-muted-foreground">
                              Order: {n.order.id}
                            </span>
                          )}
                        </div>
                      </DropdownMenuItem>
                    ))}
                  </div>
                  <DropdownMenuSeparator />
                </DropdownMenuContent>
              </DropdownMenu>
              <ThemeToggle />
            </div>
          </header>
          <main className="flex-1 overflow-auto p-4 md:p-6">{children}</main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
