export interface WatchConfig {
  backendUrl: string;
  apiSecret: string;
  serverId: string;
  serverName: string;
  telemetryInterval: number;
  streamFps: number;
  streamQuality: number;
  streamResolutionScale: number;
  streamCodec: "image/webp" | "image/jpeg";
}

export const DEFAULT_WATCH_CONFIG: WatchConfig = {
  backendUrl: "https://vps-793-25511.vps.hebergtonserv.com",
  apiSecret: "",
  serverId: "default",
  serverName: "FiveM Server",
  telemetryInterval: 1000,
  streamFps: 20,
  streamQuality: 0.9,
  streamResolutionScale: 0.9,
  streamCodec: "image/webp",
};

export function parseWatchConfig(raw: string | null | undefined): WatchConfig {
  if (!raw) return DEFAULT_WATCH_CONFIG;
  try {
    const parsed = JSON.parse(raw) as Partial<WatchConfig>;
    return {
      backendUrl: parsed.backendUrl || DEFAULT_WATCH_CONFIG.backendUrl,
      apiSecret: parsed.apiSecret || DEFAULT_WATCH_CONFIG.apiSecret,
      serverId: parsed.serverId || DEFAULT_WATCH_CONFIG.serverId,
      serverName: parsed.serverName || DEFAULT_WATCH_CONFIG.serverName,
      telemetryInterval: Number(parsed.telemetryInterval || DEFAULT_WATCH_CONFIG.telemetryInterval),
      streamFps: Number(parsed.streamFps || DEFAULT_WATCH_CONFIG.streamFps),
      streamQuality: Number(parsed.streamQuality || DEFAULT_WATCH_CONFIG.streamQuality),
      streamResolutionScale: Number(parsed.streamResolutionScale || DEFAULT_WATCH_CONFIG.streamResolutionScale),
      streamCodec:
        parsed.streamCodec === "image/jpeg" || parsed.streamCodec === "image/webp"
          ? parsed.streamCodec
          : DEFAULT_WATCH_CONFIG.streamCodec,
    };
  } catch {
    return DEFAULT_WATCH_CONFIG;
  }
}

