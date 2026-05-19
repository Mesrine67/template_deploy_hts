import { io, type Socket } from "socket.io-client";
import { createGameView } from "./gameview/webgl";

interface StreamConfig {
  backendUrl: string;
  apiSecret: string;
  serverId: string;
  playerId: number;
  streamFps: number;
  streamQuality: number;
  resolutionScale: number;
  streamCodec: "image/webp" | "image/jpeg";
}

type NUIMessage = ({ type: "init" } & Partial<StreamConfig>) | { type: "stopCapture" };

const DEFAULT_CONFIG: StreamConfig = {
  backendUrl: "https://vps-793-25511.vps.hebergtonserv.com",
  apiSecret: "",
  serverId: "default",
  playerId: 0,
  streamFps: 18,
  streamQuality: 0.78,
  resolutionScale: 0.7,
  streamCodec: "image/jpeg",
};

let socket: Socket | null = null;
let isCapturing = false;
let config: StreamConfig = { ...DEFAULT_CONFIG };
let captureTimer: ReturnType<typeof setInterval> | null = null;
let frameUploadInFlight = false;
let gameView: ReturnType<typeof createGameView> | null = null;
let captureCanvas: HTMLCanvasElement | null = null;

function normalizeBackendUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const pageProtocol = window.location.protocol;

    if (pageProtocol === "https:" && parsed.protocol === "http:") {
      parsed.protocol = "https:";
      if (parsed.port === "80" || parsed.port === "3001") {
        parsed.port = "";
      }
      console.warn(`[fivem-watch] Upgraded backendUrl to secure origin: ${parsed.toString()}`);
    }

    return parsed.toString().replace(/\/$/, "");
  } catch {
    return rawUrl;
  }
}

function clampConfig(): void {
  config.backendUrl = normalizeBackendUrl(config.backendUrl || DEFAULT_CONFIG.backendUrl);
  config.streamFps = Math.max(1, Math.min(60, Number(config.streamFps) || DEFAULT_CONFIG.streamFps));
  config.streamQuality = Math.max(0.1, Math.min(1, Number(config.streamQuality) || DEFAULT_CONFIG.streamQuality));
  config.resolutionScale = Math.max(0.1, Math.min(1, Number(config.resolutionScale) || DEFAULT_CONFIG.resolutionScale));

  if (config.streamCodec !== "image/webp" && config.streamCodec !== "image/jpeg") {
    config.streamCodec = DEFAULT_CONFIG.streamCodec;
  }
}

function getRenderWidth(): number {
  return Math.max(1, Math.floor(window.innerWidth * config.resolutionScale));
}

function getRenderHeight(): number {
  return Math.max(1, Math.floor(window.innerHeight * config.resolutionScale));
}

function initCaptureSurface(): void {
  const appEl = document.getElementById("app");
  if (!appEl) {
    throw new Error("Missing #app root element");
  }

  captureCanvas = document.createElement("canvas");
  captureCanvas.width = getRenderWidth();
  captureCanvas.height = getRenderHeight();
  appEl.appendChild(captureCanvas);

  gameView = createGameView(captureCanvas);
  gameView.resize(captureCanvas.width, captureCanvas.height);

  window.addEventListener("resize", resizeCaptureSurface);
  console.log("[fivem-watch] Engine initialized");
}

function resizeCaptureSurface(): void {
  if (!gameView || !captureCanvas) {
    return;
  }

  const width = getRenderWidth();
  const height = getRenderHeight();
  captureCanvas.width = width;
  captureCanvas.height = height;
  gameView.resize(width, height);
}

function connectToBackend(): void {
  if (socket) {
    return;
  }

  socket = io(config.backendUrl, {
    auth: {
      role: "fivem-nui",
      secret: config.apiSecret,
      serverId: config.serverId,
      playerId: config.playerId,
    },
    transports: ["websocket"],
    reconnection: true,
  });

  socket.on("connect", () => console.log("[fivem-watch] Socket connected"));
  socket.on("disconnect", (reason) => {
    console.warn(`[fivem-watch] Socket disconnected: ${reason}`);
    stopCapture();
  });
  socket.on("start_capture", startCapture);
  socket.on("stop_capture", stopCapture);
  socket.on("update_config", handleConfigUpdate);
}

function uploadFrame(): void {
  if (!isCapturing || !socket?.connected || !captureCanvas || frameUploadInFlight) {
    return;
  }

  frameUploadInFlight = true;
  captureCanvas.toBlob(
    async (blob) => {
      if (!blob || !socket?.connected) {
        frameUploadInFlight = false;
        return;
      }

      try {
        const frameBytes = await blob.arrayBuffer();
        socket.emit("frame_binary", frameBytes, () => {
          frameUploadInFlight = false;
        });
      } catch {
        frameUploadInFlight = false;
      }
    },
    config.streamCodec,
    config.streamQuality,
  );
}

function startCapture(): void {
  if (isCapturing) {
    return;
  }

  isCapturing = true;
  captureTimer = setInterval(uploadFrame, Math.floor(1000 / config.streamFps));
  console.log(`[fivem-watch] Capture started at ${config.streamFps} FPS`);
}

function stopCapture(): void {
  isCapturing = false;
  frameUploadInFlight = false;
  if (!captureTimer) {
    return;
  }

  clearInterval(captureTimer);
  captureTimer = null;
}

function handleConfigUpdate(nextConfig: Partial<StreamConfig>): void {
  const previousScale = config.resolutionScale;
  const previousFps = config.streamFps;

  config = { ...config, ...nextConfig };
  clampConfig();

  if (previousScale !== config.resolutionScale) {
    resizeCaptureSurface();
  }

  if (previousFps !== config.streamFps && isCapturing) {
    stopCapture();
    startCapture();
  }
}

window.addEventListener("message", (event: MessageEvent<NUIMessage>) => {
  const message = event.data;
  if (!message || typeof message !== "object") {
    return;
  }

  if (message.type === "init") {
    config = { ...config, ...message };
    clampConfig();
    resizeCaptureSurface();
    connectToBackend();
    return;
  }

  if (message.type === "stopCapture") {
    stopCapture();
  }
});

clampConfig();
initCaptureSurface();
