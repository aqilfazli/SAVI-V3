import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/auth-store";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/lib/auth-store";
import { useToast } from "@/hooks/use-toast";
import { Loader2, User, Lock, Activity, Settings } from "lucide-react";

import { ProfileHeader } from "@/components/profile/ProfileHeader";
import { ProfileInfoTab } from "@/components/profile/ProfileInfoTab";
import { ProfileSecurityTab } from "@/components/profile/ProfileSecurityTab";
import { ProfileActivityTab } from "@/components/profile/ProfileActivityTab";
import { ProfilePreferencesTab } from "@/components/profile/ProfilePreferencesTab";
import {
  RolePanelSuperadmin,
  RolePanelAdmin,
  RolePanelTeknisi,
  RolePanelCustomer,
} from "@/components/profile/RolePanels";
import { Layout } from "@/components/layout";

export default function ProfilePage() {
  const { user, logout } = useAuthStore();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [updatedUser, setUpdatedUser] = useState(user);

  // Redirect if not logged in
  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data: profileData, isLoading } = useQuery({
    queryKey: ["auth/me"],
    enabled: !!user?.id,
    queryFn: async () => {
      const res = await apiRequest("/api/auth/me");
      if (!res.ok) throw new Error("Failed to load profile");
      return res.json();
    },
  });

  const { data: statsData } = useQuery({
    queryKey: ["admin/stats", user?.role],
    enabled:
      !!user?.id && (user?.role === "admin" || user?.role === "superadmin"),
    queryFn: async () => {
      const res = await apiRequest("/api/stats");
      if (!res.ok) return null;
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-2">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Memuat profil...</p>
        </div>
      </div>
    );
  }

  const displayUser = updatedUser || user;
  const stats = statsData?.stats || {};

  return (
    <Layout title="Profile">
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Breadcrumb */}
        <div className="mb-6 text-sm text-muted-foreground">
          <a href="/dashboard" className="hover:text-primary">
            Dashboard
          </a>
          {" > "}
          <span>Profile</span>
        </div>

        {/* Profile Header */}
        <div className="mb-8">
          <ProfileHeader user={displayUser} />
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="account" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="account" className="gap-2">
              <User className="w-4 h-4" />
              <span className="hidden sm:inline">Akun</span>
            </TabsTrigger>
            <TabsTrigger value="security" className="gap-2">
              <Lock className="w-4 h-4" />
              <span className="hidden sm:inline">Keamanan</span>
            </TabsTrigger>
            <TabsTrigger value="activity" className="gap-2">
              <Activity className="w-4 h-4" />
              <span className="hidden sm:inline">Aktivitas</span>
            </TabsTrigger>
            <TabsTrigger value="preferences" className="gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Preferensi</span>
            </TabsTrigger>
          </TabsList>

          {/* Tab: Informasi Akun */}
          <TabsContent value="account" className="mt-6">
            <ProfileInfoTab user={displayUser} onUpdate={setUpdatedUser} />
          </TabsContent>

          {/* Tab: Keamanan */}
          <TabsContent value="security" className="mt-6">
            <ProfileSecurityTab user={displayUser} />
          </TabsContent>

          {/* Tab: Aktivitas */}
          <TabsContent value="activity" className="mt-6">
            <ProfileActivityTab userId={user?.id} />
          </TabsContent>

          {/* Tab: Preferensi */}
          <TabsContent value="preferences" className="mt-6">
            <ProfilePreferencesTab user={displayUser} />
          </TabsContent>
        </Tabs>

        {/* Role-Specific Panels */}
        <div className="mt-8 space-y-6">
          {displayUser?.role === "superadmin" && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Panel Superadmin</h2>
              <RolePanelSuperadmin stats={stats} />
            </div>
          )}

          {displayUser?.role === "admin" && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Panel Admin</h2>
              <RolePanelAdmin />
            </div>
          )}

          {displayUser?.role === "teknisi" && (
            <div>
              <h2 className="text-lg font-semibold mb-4">
                Ringkasan Maintenance
              </h2>
              <RolePanelTeknisi stats={stats} />
            </div>
          )}

          {displayUser?.role === "customer" && (
            <div>
              <h2 className="text-lg font-semibold mb-4">Aktivitas Belanja</h2>
              <RolePanelCustomer stats={stats} />
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
