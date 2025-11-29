import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { useToast } from "@/hooks/use-toast";
import { useAuthStore } from "@/lib/auth-store";
import { ThemeToggle } from "@/components/theme-toggle";
import { Leaf, ArrowLeft, Loader2, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { initializeApp } from "firebase/app";
import { getAuth, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { firebaseApp } from "@/lib/firebase-config";

const firebaseAuth = getAuth(firebaseApp);

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { login } = useAuthStore();
  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "error" | "warning";
    message: string;
  } | null>(null);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginForm) => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      // Firebase login
      const userCredential = await signInWithEmailAndPassword(
        firebaseAuth,
        data.email,
        data.password
      );

      const idToken = await userCredential.user.getIdToken();

      // Sync with backend
      const syncResponse = await fetch("/api/auth/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uid: userCredential.user.uid,
          email: userCredential.user.email,
          idToken,
        }),
      });

      const syncData = await syncResponse.json();

      if (!syncResponse.ok) {
        toast({
          variant: "destructive",
          title: "Login Failed",
          description: syncData.message || "Backend sync failed",
        });
        return;
      }

      // Check status
      if (syncData.user.status === "pending") {
        setStatusMessage({
          type: "warning",
          message:
            "Akun sedang menunggu verifikasi admin. Silakan hubungi administrator.",
        });
        await signOut(firebaseAuth);
        return;
      }

      if (syncData.user.status === "suspended") {
        setStatusMessage({
          type: "error",
          message: "Akun Anda telah dinonaktifkan.",
        });
        await signOut(firebaseAuth);
        return;
      }

      // Require server-issued JWTs for API access. If backend did not return
      // access/refresh tokens, fail the login — falling back to Firebase idToken
      // will cause API calls protected by server JWTs to 403.
      if (syncData.accessToken && syncData.refreshToken) {
        login(syncData.user, syncData.accessToken, syncData.refreshToken);
      } else {
        toast({
          variant: "destructive",
          title: "Login Failed",
          description:
            "Backend did not return server access tokens. Please try again or contact the administrator.",
        });
        await signOut(firebaseAuth);
        return;
      }
      setLocation("/dashboard");
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Login Failed",
        description: error.message || "Invalid credentials",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#f5f5f5] to-white dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <div className="w-full max-w-md space-y-6">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="w-4 h-4" />
            Kembali
          </Button>
        </Link>

        <Card>
          <CardHeader className="space-y-2">
            <div className="flex items-center gap-2">
              <Leaf className="w-6 h-6 text-green-600" />
              <CardTitle className="text-2xl">SAVI Login</CardTitle>
            </div>
            <CardDescription>
              Masuk dengan email dan password Anda
            </CardDescription>
          </CardHeader>

          <CardContent>
            {statusMessage && (
              <Alert
                variant={
                  statusMessage.type === "error" ? "destructive" : "default"
                }
                className="mb-4"
              >
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{statusMessage.message}</AlertDescription>
              </Alert>
            )}

            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="your@email.com"
                          type="email"
                          data-testid="input-email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="••••••••"
                          type="password"
                          data-testid="input-password"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isLoading}
                  data-testid="button-login"
                >
                  {isLoading && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  {isLoading ? "Logging in..." : "Login"}
                </Button>
              </form>
            </Form>
          </CardContent>

          <CardFooter className="flex flex-col space-y-2">
            <p className="text-sm text-muted-foreground text-center">
              Belum punya akun?{" "}
              <Link href="/register">
                <button
                  className="text-green-600 hover:underline font-medium"
                  data-testid="link-register"
                >
                  Daftar sekarang
                </button>
              </Link>
            </p>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
