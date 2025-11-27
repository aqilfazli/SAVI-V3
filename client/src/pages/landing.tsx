import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import { 
  Leaf, 
  Bot, 
  Activity, 
  ShoppingCart, 
  ChevronRight,
  Thermometer,
  Droplets,
  Sun,
  ArrowRight,
  Shield,
  Zap,
  Users
} from "lucide-react";

export default function LandingPage() {
  const features = [
    {
      icon: Bot,
      title: "Autonomous Robot",
      description: "Robots pintar yang dapat memanen sayuran secara otomatis dengan presisi tinggi.",
    },
    {
      icon: Activity,
      title: "Real-time Monitoring",
      description: "Pantau kondisi greenhouse secara real-time dengan sensor IoT terintegrasi.",
    },
    {
      icon: ShoppingCart,
      title: "Direct Purchase",
      description: "Beli hasil panen segar langsung dari greenhouse ke rumah Anda.",
    },
  ];

  const sensors = [
    { icon: Thermometer, label: "Temperature", value: "28°C", status: "optimal" },
    { icon: Droplets, label: "Humidity", value: "65%", status: "optimal" },
    { icon: Sun, label: "Light", value: "12000 lux", status: "optimal" },
  ];

  const benefits = [
    {
      icon: Zap,
      title: "Efisiensi Tinggi",
      description: "Otomatisasi proses pertanian meningkatkan efisiensi hingga 80%",
    },
    {
      icon: Shield,
      title: "Kualitas Terjamin",
      description: "Kontrol lingkungan presisi menghasilkan sayuran berkualitas premium",
    },
    {
      icon: Users,
      title: "Multi-User Access",
      description: "Sistem role-based untuk customer, teknisi, admin, dan superadmin",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
              <Leaf className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl">SAVI</span>
          </Link>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/login">
              <Button variant="ghost" data-testid="button-login-nav">Login</Button>
            </Link>
            <Link href="/register">
              <Button data-testid="button-register-nav">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden py-20 md:py-32">
        <div className="absolute inset-0 gradient-hero opacity-10" />
        <div className="container mx-auto px-4 relative z-10">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary mb-6">
              <Leaf className="w-4 h-4" />
              <span className="text-sm font-medium">Smart Agriculture Technology</span>
            </div>
            <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
              Smart Autonomous
              <span className="text-primary block">Vegetable Integrator</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Sistem pertanian otomatis berbasis IoT dan robot untuk memaksimalkan hasil panen sayuran dengan efisiensi tinggi dan kualitas terjamin.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/register">
                <Button size="lg" className="gap-2" data-testid="button-explore-savi">
                  Explore SAVI
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline" data-testid="button-login-hero">
                  Login
                </Button>
              </Link>
            </div>
          </div>
        </div>

        <div className="container mx-auto px-4 mt-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-3xl mx-auto">
            {sensors.map((sensor, i) => (
              <Card key={i} className="bg-card/50 backdrop-blur border-primary/20">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <sensor.icon className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">{sensor.label}</p>
                    <p className="text-lg font-bold">{sensor.value}</p>
                  </div>
                  <div className="ml-auto">
                    <span className="inline-flex h-2 w-2 rounded-full bg-primary sensor-pulse" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Fitur Utama</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              SAVI mengintegrasikan teknologi IoT, robotik, dan e-commerce dalam satu platform
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {features.map((feature, i) => (
              <Card key={i} className="hover-elevate">
                <CardHeader>
                  <div className="w-12 h-12 rounded-lg gradient-primary flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <CardTitle>{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-bold mb-4">Keunggulan SAVI</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Mengapa memilih sistem pertanian otomatis kami?
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {benefits.map((benefit, i) => (
              <div key={i} className="flex gap-4 p-6">
                <div className="w-12 h-12 rounded-lg bg-accent/20 flex items-center justify-center flex-shrink-0">
                  <benefit.icon className="w-6 h-6 text-accent-foreground" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-2">{benefit.title}</h3>
                  <p className="text-muted-foreground">{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 gradient-hero text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-4">
            Mulai Perjalanan Pertanian Cerdas Anda
          </h2>
          <p className="text-white/80 max-w-2xl mx-auto mb-8">
            Bergabunglah dengan komunitas petani modern yang menggunakan teknologi SAVI
          </p>
          <Link href="/register">
            <Button size="lg" variant="secondary" className="gap-2" data-testid="button-start-now">
              Mulai Sekarang
              <ChevronRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-12 border-t">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 rounded-lg gradient-primary flex items-center justify-center">
                  <Leaf className="w-5 h-5 text-white" />
                </div>
                <span className="font-bold text-xl">SAVI</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Smart Autonomous Vegetable Integrator - Solusi pertanian cerdas masa depan.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Product</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><Link href="/shop" className="hover:text-primary">Shop</Link></li>
                <li><Link href="/monitoring" className="hover:text-primary">Monitoring</Link></li>
                <li><Link href="/forum" className="hover:text-primary">Forum</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Company</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">About</a></li>
                <li><a href="#" className="hover:text-primary">Contact</a></li>
                <li><a href="#" className="hover:text-primary">Careers</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-4">Legal</h4>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li><a href="#" className="hover:text-primary">Privacy Policy</a></li>
                <li><a href="#" className="hover:text-primary">Terms of Service</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-12 pt-8 border-t text-center text-sm text-muted-foreground">
            <p>&copy; 2024 SAVI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
