import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FormLabel } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

interface ProfilePreferencesTabProps {
  user: any;
  theme?: "light" | "dark";
  onThemeChange?: (theme: "light" | "dark") => void;
}

export function ProfilePreferencesTab({
  user,
  theme = "light",
  onThemeChange,
}: ProfilePreferencesTabProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [preferences, setPreferences] = useState({
    emailNotifications: true,
    pushNotifications: false,
    language: "id",
  });

  const handleSavePreferences = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/users/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ preferences }),
      });

      if (!response.ok) throw new Error("Failed to save preferences");

      toast({
        title: "Success",
        description: "Preferensi berhasil disimpan",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Tema</CardTitle>
          <CardDescription>Pilih tema tampilan aplikasi</CardDescription>
        </CardHeader>
        <CardContent>
          <Select value={theme} onValueChange={(val) => onThemeChange?.(val as any)}>
            <SelectTrigger data-testid="select-theme">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="light">Terang</SelectItem>
              <SelectItem value="dark">Gelap</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Bahasa</CardTitle>
          <CardDescription>Pilih bahasa aplikasi</CardDescription>
        </CardHeader>
        <CardContent>
          <Select
            value={preferences.language}
            onValueChange={(val) => setPreferences({ ...preferences, language: val })}
          >
            <SelectTrigger data-testid="select-language">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="id">Bahasa Indonesia</SelectItem>
              <SelectItem value="en">English</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Notifikasi</CardTitle>
          <CardDescription>Atur pengaturan notifikasi Anda</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <FormLabel>Notifikasi Email</FormLabel>
            <Switch
              checked={preferences.emailNotifications}
              onCheckedChange={(checked) =>
                setPreferences({ ...preferences, emailNotifications: checked })
              }
              data-testid="switch-email-notifications"
            />
          </div>
          <div className="flex items-center justify-between">
            <FormLabel>Notifikasi Push</FormLabel>
            <Switch
              checked={preferences.pushNotifications}
              onCheckedChange={(checked) =>
                setPreferences({ ...preferences, pushNotifications: checked })
              }
              data-testid="switch-push-notifications"
            />
          </div>
        </CardContent>
      </Card>

      <Button
        onClick={handleSavePreferences}
        disabled={isLoading}
        data-testid="button-save-preferences"
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
        {isLoading ? "Menyimpan..." : "Simpan Preferensi"}
      </Button>
    </div>
  );
}
