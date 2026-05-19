/// <reference types="@citizenfx/client" />

import type { WatchConfig } from "../shared/runtime-config";

interface NUIInitMessage {
  type: "init";
  backendUrl: string;
  apiSecret: string;
  serverId: string;
  playerId: number;
  streamFps: number;
  streamQuality: number;
  resolutionScale: number;
  streamCodec: "image/webp" | "image/jpeg";
}

let hasInitializedNui = false;
let initIntervalId: ReturnType<typeof setInterval> | undefined;
let runtimeConfig: WatchConfig | null = null;

const clearInitInterval = () => {
  if (!initIntervalId) {
    return;
  }
  clearInterval(initIntervalId);
  initIntervalId = undefined;
};

const isClientReadyForInit = () => {
  return NetworkIsSessionStarted() && GetPlayerServerId(PlayerId()) > 0;
};

const sendNuiInit = () => {
  if (!runtimeConfig || !isClientReadyForInit()) {
    return false;
  }
  const playerId = GetPlayerServerId(PlayerId());
  const initMessage: NUIInitMessage = {
    type: "init",
    backendUrl: runtimeConfig.backendUrl,
    apiSecret: runtimeConfig.apiSecret,
    serverId: runtimeConfig.serverId,
    playerId,
    streamFps: runtimeConfig.streamFps,
    streamQuality: runtimeConfig.streamQuality,
    resolutionScale: runtimeConfig.streamResolutionScale,
    streamCodec: runtimeConfig.streamCodec,
  };
  SendNUIMessage(initMessage);
  console.log(`[fivem-watch] Client initialized for player ${playerId} - NUI connecting to backend`);
  hasInitializedNui = true;
  return true;
};

const scheduleNuiInit = () => {
  if (hasInitializedNui) {
    return;
  }
  if (sendNuiInit()) {
    return;
  }
  if (initIntervalId) {
    return;
  }
  initIntervalId = setInterval(() => {
    if (hasInitializedNui) {
      clearInitInterval();
      return;
    }
    if (sendNuiInit()) {
      clearInitInterval();
    }
  }, 1000);
};

on("onClientResourceStart", (resourceName: string) => {
  if (GetCurrentResourceName() !== resourceName) {
    return;
  }
  emitNet("fivem-watch:requestConfig");
});

on("playerSpawned", () => {
  emitNet("fivem-watch:requestConfig");
});

on("onClientResourceStop", (resourceName: string) => {
  if (GetCurrentResourceName() !== resourceName) {
    return;
  }
  clearInitInterval();
});

onNet("fivem-watch:config", (cfg: WatchConfig) => {
  runtimeConfig = cfg;
  scheduleNuiInit();
});
