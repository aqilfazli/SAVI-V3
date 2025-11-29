import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { useAuthStore } from "@/lib/auth-store";
import { Layout } from "@/components/layout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Thermometer,
  Droplets,
  Sun,
  Sprout,
  AlertTriangle,
} from "lucide-react";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import type { SensorData, Robot } from "@shared/schema";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

const sensorConfig: Record<
  string,
  {
    icon: any;
    label: string;
    color: string;
    bgColor: string;
    min: number;
    max: number;
    unit: string;
  }
> = {
  temperature: {
    icon: Thermometer,
    label: "Temperature",
    color: "rgb(239, 68, 68)",
    bgColor: "rgba(239, 68, 68, 0.1)",
    min: 20,
    max: 35,
    unit: "°C",
  },
  humidity: {
    icon: Droplets,
    label: "Humidity",
    color: "rgb(59, 130, 246)",
    bgColor: "rgba(59, 130, 246, 0.1)",
    min: 40,
    max: 80,
    unit: "%",
  },
  soil_moisture: {
    icon: Sprout,
    label: "Soil Moisture",
    color: "rgb(34, 197, 94)",
    bgColor: "rgba(34, 197, 94, 0.1)",
    min: 30,
    max: 70,
    unit: "%",
  },
  light: {
    icon: Sun,
    label: "Light Intensity",
    color: "rgb(234, 179, 8)",
    bgColor: "rgba(234, 179, 8, 0.1)",
    min: 5000,
    max: 15000,
    unit: "lux",
  },
};

function SensorChart({
  data,
  sensorType,
  timeRange,
}: {
  data: SensorData[];
  sensorType: string;
  timeRange: string;
}) {
  const config = sensorConfig[sensorType];

  const filteredData = data
    .filter((d) => d.sensorType === sensorType)
    .sort(
      (a, b) =>
        new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime()
    )
    .slice(-24);

  const chartData = {
    labels: filteredData.map((d) => {
      const date = new Date(d.createdAt!);
      return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
      });
    }),
    datasets: [
      {
        label: config.label,
        data: filteredData.map((d) => parseFloat(d.value)),
        borderColor: config.color,
        backgroundColor: config.bgColor,
        fill: true,
        tension: 0.4,
        pointRadius: 2,
        pointHoverRadius: 6,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          label: (context: any) =>
            `${context.parsed.y.toFixed(1)}${config.unit}`,
        },
      },
    },
    scales: {
      y: {
        min: config.min * 0.8,
        max: config.max * 1.2,
        grid: {
          color: "rgba(0, 0, 0, 0.05)",
        },
      },
      x: {
        grid: {
          display: false,
        },
      },
    },
  };

  return (
    <div className="h-64">
      <Line data={chartData} options={options} />
    </div>
  );
}

function SensorCard({
  sensorType,
  latestValue,
  isNormal,
  data,
}: {
  sensorType: string;
  latestValue: string;
  isNormal: boolean;
  data: SensorData[];
}) {
  const config = sensorConfig[sensorType];
  const Icon = config.icon;

  return (
    <Card className={`${isNormal ? "" : "border-destructive/50"}`}>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{ backgroundColor: config.bgColor }}
            >
              <Icon className="w-5 h-5" style={{ color: config.color }} />
            </div>
            <div>
              <CardTitle className="text-base">{config.label}</CardTitle>
              <CardDescription>Greenhouse Zone A</CardDescription>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">
              {parseFloat(latestValue).toFixed(1)}
              {config.unit}
            </p>
            <Badge
              variant={isNormal ? "default" : "destructive"}
              className="mt-1"
            >
              {isNormal ? "Normal" : "Warning"}
            </Badge>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <SensorChart data={data} sensorType={sensorType} timeRange="day" />
      </CardContent>
    </Card>
  );
}

export default function MonitoringPage() {
  const [wsData, setWsData] = useState<SensorData[]>([]);
  const { user } = useAuthStore();

  const { data: initialSensors, isLoading } = useQuery<SensorData[]>({
    queryKey: ["/api/sensors"],
  });

  const { data: robots } = useQuery<Robot[]>({
    queryKey: ["/api/robots"],
  });

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws`);

    ws.onopen = () => {
      console.log("WebSocket connected");
      ws.send(JSON.stringify({ type: "get_latest_sensors" }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        if (message.type === "sensor_update") {
          setWsData(message.data);
        }
      } catch (e) {
        console.error("WebSocket message error:", e);
      }
    };

    ws.onerror = () => {
      console.log("WebSocket error, using HTTP fallback");
    };

    return () => {
      ws.close();
    };
  }, []);

  const sensorData = wsData.length > 0 ? wsData : initialSensors || [];

  const latestByType = sensorData.reduce((acc, sensor) => {
    if (
      !acc[sensor.sensorType] ||
      new Date(sensor.createdAt!) > new Date(acc[sensor.sensorType].createdAt!)
    ) {
      acc[sensor.sensorType] = sensor;
    }
    return acc;
  }, {} as Record<string, SensorData>);

  const hasWarning = Object.values(latestByType).some((s) => !s.isNormal);

  if (isLoading) {
    return (
      <Layout title="Monitoring">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      </Layout>
    );
  }

  // If the current user is a customer and they have not added any robots yet,
  // show a friendly message instead of the monitoring dashboard. Superadmin
  // should still see the (empty) monitoring page.
  if (user?.role === "customer" && (!robots || robots.length === 0)) {
    return (
      <Layout title="Sensor Monitoring">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Robot Belum Ditambahkan</CardTitle>
              <CardDescription>
                Sepertinya Anda belum menambahkan robot.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                Silahkan menambahkan robot terlebih dahulu untuk dapat melihat
                data monitoring.
              </p>
              <Link href="/robots">
                <button className="inline-flex items-center rounded-md bg-primary px-4 py-2 text-sm text-white">
                  Tambah Robot
                </button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Sensor Monitoring">
      <div className="space-y-6">
        {hasWarning && (
          <Card className="border-destructive bg-destructive/5">
            <CardContent className="p-4 flex items-center gap-3">
              <AlertTriangle className="w-6 h-6 text-destructive" />
              <div>
                <p className="font-medium text-destructive">Sensor Alert</p>
                <p className="text-sm text-muted-foreground">
                  Some sensor values are outside normal range. Please check the
                  details below.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Real-time Sensor Data</h2>
            <p className="text-muted-foreground">
              Live monitoring from {robots?.length || 0} active sensors
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary sensor-pulse" />
            <span className="text-sm text-muted-foreground">Live</span>
          </div>
        </div>

        <Tabs defaultValue="all" className="space-y-4">
          <TabsList>
            <TabsTrigger value="all">All Sensors</TabsTrigger>
            <TabsTrigger value="temperature">Temperature</TabsTrigger>
            <TabsTrigger value="humidity">Humidity</TabsTrigger>
            <TabsTrigger value="soil_moisture">Soil Moisture</TabsTrigger>
            <TabsTrigger value="light">Light</TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {Object.entries(latestByType).map(([type, sensor]) => (
                <SensorCard
                  key={type}
                  sensorType={type}
                  latestValue={sensor.value}
                  isNormal={sensor.isNormal ?? true}
                  data={sensorData}
                />
              ))}
            </div>
          </TabsContent>

          {Object.keys(sensorConfig).map((type) => (
            <TabsContent key={type} value={type}>
              <div className="max-w-3xl">
                <SensorCard
                  sensorType={type}
                  latestValue={latestByType[type]?.value || "0"}
                  isNormal={latestByType[type]?.isNormal ?? true}
                  data={sensorData}
                />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </Layout>
  );
}
