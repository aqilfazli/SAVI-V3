import { useEffect, useState, useRef } from "react";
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
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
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
import YOLOViewer from "@/components/YOLOViewer";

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
  tick,
}: {
  data: SensorData[];
  sensorType: string;
  timeRange: string;
  tick?: number;
}) {
  const config = sensorConfig[sensorType];

  // data is an array of rows where each row contains multiple sensor columns
  const sorted = [...data].sort(
    (a, b) =>
      new Date(a.createdAt!).getTime() - new Date(b.createdAt!).getTime()
  );
  const filteredData = sorted.slice(-24);

  const getValue = (d: any) => {
    switch (sensorType) {
      case "temperature":
        return Number(d.temperature || 0);
      case "humidity":
        return Number(d.humidity || 0);
      case "soil_moisture":
        return Number(d.soilMoisture || d.soil_moisture || 0);
      case "light":
        return Number(d.light || 0);
      default:
        return 0;
    }
  };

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
        data: filteredData.map((d) => getValue(d)),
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
      <Line
        data={chartData}
        options={options}
        redraw={true}
        key={`${filteredData.length}-${
          filteredData[filteredData.length - 1]?.createdAt || ""
        }`}
      />
    </div>
  );
}

function SensorCard({
  sensorType,
  latestValue,
  isNormal,
  data,
  tick,
}: {
  sensorType: string;
  latestValue: number;
  isNormal: boolean;
  data: SensorData[];
  tick?: number;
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
              {Number(latestValue).toFixed(1)}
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
        {/* YOLO Viewer intentionally not rendered inside SensorCard */}
      </CardHeader>
      <CardContent>
        <SensorChart
          data={data}
          sensorType={sensorType}
          timeRange="day"
          tick={tick}
        />
      </CardContent>
    </Card>
  );
}

export default function MonitoringPage() {
  const [wsData, setWsData] = useState<SensorData[]>([]);
  const [wsTick, setWsTick] = useState(0);
  const [selectedRobotId, setSelectedRobotId] = useState<string>("all");
  const wsRef = useRef<WebSocket | null>(null);
  const { user } = useAuthStore();

  const sensorQueryKey =
    selectedRobotId === "all"
      ? ["/api/sensors"]
      : ["/api/sensors", selectedRobotId];
  const { data: sensorsForSelection, isLoading } = useQuery<SensorData[]>({
    queryKey: sensorQueryKey,
  });

  const { data: robots } = useQuery<Robot[]>({
    queryKey: ["/api/robots"],
  });

  useEffect(() => {
    const protocol = window.location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${protocol}://${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      console.log("WebSocket connected");
      ws.send(JSON.stringify({ type: "get_latest_sensors" }));
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("[ws] message received:", message.type);
        if (message.type === "sensor_update") {
          setWsData(message.data);
          // bump tick so charts/components depending on ws data will re-render
          setWsTick((t) => t + 1);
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

  // subscribe/unsubscribe over websocket when the selected robot changes
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws) return;
    const send = (obj: any) => {
      try {
        if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(obj));
      } catch (e) {
        /* ignore */
      }
    };

    // clear existing wsData to avoid showing stale data from previous subscription
    setWsData([]);

    if (selectedRobotId === "all") {
      send({ type: "unsubscribe_robot" });
    } else {
      send({ type: "subscribe_robot", robotId: selectedRobotId });
    }

    return () => {
      // optionally unsubscribe on cleanup
      try {
        if (ws.readyState === WebSocket.OPEN)
          ws.send(JSON.stringify({ type: "unsubscribe_robot" }));
      } catch (e) {}
    };
  }, [selectedRobotId]);

  // prefer robot-specific HTTP data when a robot is selected; for 'all' prefer websocket live data
  const selectedSensorData =
    // When 'all' is selected we prefer websocket aggregated latest rows (wsData).
    // When a specific robot is selected we prefer websocket data (the server
    // sends the full history on subscribe) and fall back to the HTTP result.
    selectedRobotId === "all"
      ? wsData.length > 0
        ? wsData
        : sensorsForSelection || []
      : wsData.length > 0
      ? wsData
      : sensorsForSelection || [];

  // Determine latest values per sensor type from the most recent row
  const latestRow = selectedSensorData.reduce((best, cur) => {
    if (!best) return cur;
    return new Date(cur.createdAt!).getTime() >
      new Date(best.createdAt!).getTime()
      ? cur
      : best;
  }, undefined as SensorData | undefined);

  const latestByType: Record<string, any> = {};
  Object.keys(sensorConfig).forEach((type) => {
    const cfg = sensorConfig[type];
    let value = 0;
    if (latestRow) {
      if (type === "temperature")
        value = Number((latestRow as any).temperature || 0);
      if (type === "humidity") value = Number((latestRow as any).humidity || 0);
      if (type === "soil_moisture")
        value = Number(
          (latestRow as any).soilMoisture ||
            (latestRow as any).soil_moisture ||
            0
        );
      if (type === "light") value = Number((latestRow as any).light || 0);
    }
    const isNormal = value >= cfg.min && value <= cfg.max;
    latestByType[type] = { value: String(value), isNormal };
  });

  const hasWarning = Object.values(latestByType).some((s: any) => !s.isNormal);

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
          <div className="flex items-center gap-4">
            <div className="w-56">
              <Select
                value={selectedRobotId}
                onValueChange={(v) => setSelectedRobotId(v)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Pilih alat (All)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Alat</SelectItem>
                  {robots?.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.name || r.serialNumber || r.id}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-primary sensor-pulse" />
              <span className="text-sm text-muted-foreground">Live</span>
            </div>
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
                  latestValue={Number(sensor.value)}
                  isNormal={sensor.isNormal ?? true}
                  data={selectedSensorData}
                  tick={wsTick}
                />
              ))}
            </div>
          </TabsContent>

          {Object.keys(sensorConfig).map((type) => (
            <TabsContent key={type} value={type}>
              <div className="max-w-3xl">
                <SensorCard
                  sensorType={type}
                  latestValue={Number(latestByType[type]?.value || 0)}
                  isNormal={latestByType[type]?.isNormal ?? true}
                  data={selectedSensorData}
                  tick={wsTick}
                />
              </div>
            </TabsContent>
          ))}
        </Tabs>

        {/* YOLO Viewer: only show when a specific robot/device is selected */}
        {selectedRobotId && selectedRobotId !== "all" && (
          <div className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>YOLO Viewer</CardTitle>
                <CardDescription>
                  Real-time annotated images and predictions for the selected
                  device.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <YOLOViewer
                  deviceId={selectedRobotId}
                  serverUrl="http://localhost:5001"
                />
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </Layout>
  );
}
