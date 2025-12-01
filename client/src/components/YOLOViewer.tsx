import React, { useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";

interface YOLOViewerProps {
  serverUrl?: string; // Default: http://localhost:5000
  deviceId?: string; // ID Alat yang ingin dimonitor (wajib diisi)
}

export default function YOLOViewer({
  serverUrl = "http://localhost:5000",
  deviceId,
}: YOLOViewerProps) {
  const [status, setStatus] = useState("disconnected");
  const [annotatedSrc, setAnnotatedSrc] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    // Jangan connect jika tidak ada deviceId yang dipilih
    if (!deviceId) return;

    console.log(`Connecting to ${serverUrl} monitoring ${deviceId}...`);
    setStatus("connecting...");

    // 1. Inisialisasi Socket dari library npm
    const socket = io(serverUrl, {
      transports: ["websocket", "polling"],
    });
    socketRef.current = socket;

    // 2. Event Listeners
    socket.on("connect", () => {
      setStatus("connected");
      console.log("Socket Connected. Joining room...");

      // PENTING: Minta server untuk mengirim data spesifik alat ini
      // Sesuai logika server Flask sebelumnya (handle_join_monitor)
      socket.emit("join_monitor", { device_id: deviceId });
    });

    socket.on("disconnect", () => {
      setStatus("disconnected");
    });

    socket.on("connect_error", (err) => {
      console.error("Socket connection error:", err);
      setStatus("error");
    });

    // 3. Menerima Stream Gambar
    // Server mengirim event 'stream_frame' berisi { image: base64String }
    socket.on("stream_frame", (data: any) => {
      if (data && data.image) {
        // Tambahkan header data URI untuk base64
        setAnnotatedSrc("data:image/jpeg;base64," + data.image);
      }
    });

    // Handle jika alat offline (Server mengirim event 'device_status')
    socket.on("device_status", (data: any) => {
      if (data.status === "offline") {
        setStatus("device offline");
        setAnnotatedSrc(null); // Kosongkan gambar jika alat mati
      }
    });

    // 4. Cleanup saat unmount atau deviceId berubah
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [serverUrl, deviceId]); // Re-run jika server atau deviceId berubah

  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-between items-center text-sm text-gray-500 mb-2">
        <span>
          Monitoring: <strong>{deviceId || "None"}</strong>
        </span>
        <span
          style={{
            color:
              status === "connected"
                ? "green"
                : status === "device offline"
                ? "orange"
                : "red",
          }}
        >
          ● {status}
        </span>
      </div>

      <div className="border rounded-lg overflow-hidden bg-black aspect-[4/3] flex items-center justify-center relative shadow-lg">
        {annotatedSrc ? (
          <img
            src={annotatedSrc}
            alt="YOLO Stream"
            className="w-full h-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-gray-400">
            <svg
              className="w-10 h-10 mb-2 animate-pulse"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
            <p className="text-sm">
              {status === "connected"
                ? "Menunggu frame..."
                : "Tidak ada sinyal"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
