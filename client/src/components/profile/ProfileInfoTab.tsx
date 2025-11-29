import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/auth-store";
import { Loader2, Upload } from "lucide-react";
// Note: avatar upload now handled by server endpoint `/api/users/me/avatar`
import { useAuthStore } from "@/lib/auth-store";

const profileSchema = z.object({
  fullName: z.string().min(1, "Nama lengkap diperlukan"),
  phone: z.string().optional(),
});

type ProfileForm = z.infer<typeof profileSchema>;

interface ProfileInfoTabProps {
  user: any;
  onUpdate?: (updated: any) => void;
}

export function ProfileInfoTab({ user, onUpdate }: ProfileInfoTabProps) {
  const { toast } = useToast();
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    user.avatar || null
  );

  const form = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user.fullName || "",
      phone: user.phone || "",
    },
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // Preview immediately
      const reader = new FileReader();
      reader.onload = (ev) => setPreviewUrl(ev.target?.result as string);
      reader.readAsDataURL(file);

      // Send as multipart/form-data to server which will save under public/image/profile
      const fd = new FormData();
      fd.append("avatar", file);

      const response = await apiRequest("/api/users/me/avatar", {
        method: "POST",
        body: fd,
      });

      if (!response.ok) {
        let errMsg = "Failed to upload photo";
        try {
          const err = await response.json();
          errMsg = err.message || errMsg;
        } catch (e) {}
        throw new Error(errMsg);
      }

      const text = await response.text();
      let result: any;
      try {
        result = JSON.parse(text || "null");
      } catch (e) {
        throw new Error(text || "Server returned invalid response");
      }
      const updated = result.user;
      if (updated) {
        useAuthStore.getState().setUser(updated);
        onUpdate?.(updated);
        setPreviewUrl((updated as any).avatar || previewUrl);
      }

      toast({
        title: "Success",
        description: "Foto profil berhasil diperbarui",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Gagal upload foto",
      });
      setPreviewUrl(user.avatar || null);
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = async (data: ProfileForm) => {
    setIsLoading(true);
    try {
      const response = await apiRequest("/api/users/me", {
        method: "PUT",
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        let errMsg = "Failed to update profile";
        try {
          const error = await response.json();
          errMsg = error.message || errMsg;
        } catch (e) {}
        throw new Error(errMsg);
      }

      const text = await response.text();
      let result: any;
      try {
        result = JSON.parse(text || "null");
      } catch (e) {
        throw new Error(text || "Server returned invalid response");
      }
      const updated = result.user || null;
      if (updated) {
        useAuthStore.getState().setUser(updated);
        onUpdate?.(updated);
      }
      toast({
        title: "Success",
        description: "Profil berhasil diperbarui",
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
          <CardTitle>Foto Profil</CardTitle>
          <CardDescription>
            Upload foto profil baru (JPG, PNG max 5MB)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="w-24 h-24">
              <AvatarImage src={previewUrl || ""} alt={user.fullName} />
              <AvatarFallback>{user.fullName?.[0] || "U"}</AvatarFallback>
            </Avatar>
            <div>
              <label className="relative inline-block">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isUploading}
                  className="gap-2"
                  data-testid="button-upload-photo"
                >
                  {isUploading && <Loader2 className="w-4 h-4 animate-spin" />}
                  {isUploading ? (
                    "Uploading..."
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Upload Foto
                    </>
                  )}
                </Button>
                <input
                  type="file"
                  accept="image/*"
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={handlePhotoUpload}
                  disabled={isUploading}
                />
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Informasi Dasar</CardTitle>
          <CardDescription>Perbarui informasi pribadi Anda</CardDescription>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="fullName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nama Lengkap</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="John Doe"
                        data-testid="input-fullname"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nomor Telepon</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="+62 812 3456 7890"
                        type="tel"
                        data-testid="input-phone"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div>
                <FormLabel>Email</FormLabel>
                <Input value={user.email} disabled className="mt-2 bg-muted" />
                <p className="text-xs text-muted-foreground mt-1">
                  Email tidak dapat diubah
                </p>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                data-testid="button-save-profile"
              >
                {isLoading && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                {isLoading ? "Menyimpan..." : "Simpan Perubahan"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
