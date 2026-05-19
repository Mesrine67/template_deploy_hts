/// <reference types="@citizenfx/server" />

import type { IncomingMessage } from "http";
import * as http from "http";
import * as https from "https";
import { DEFAULT_WATCH_CONFIG, parseWatchConfig, type WatchConfig } from "../shared/runtime-config";

interface PlayerData {
  id: number;
  name: string;
  ping: number;
  x: number;
  y: number;
  z: number;
  health: number;
  armor: number;
  heading: number;
  serverId: string;
  projectName: string;
}

const lastKnownPlayers = new Map<number, PlayerData>();
let WATCH_CONFIG: WatchConfig = DEFAULT_WATCH_CONFIG;

function loadConfig() {
  const raw = LoadResourceFile(GetCurrentResourceName(), "public/watch-config.json");
  WATCH_CONFIG = parseWatchConfig(raw);
}

function httpPost(targetUrl: string, data: string, headers: Record<string, string>): void {
  try {
    const parsed = new URL(targetUrl);
    const isHttps = parsed.protocol === "https:";
    const options: http.RequestOptions = {
      hostname: parsed.hostname,
      port: parsed.port ? Number(parsed.port) : isHttps ? 443 : 80,
      path: parsed.pathname,
      method: "POST",
      headers: { ...headers, "Content-Length": Buffer.byteLength(data) },
    };
    const requestImpl = isHttps ? https.request : http.request;
    const req = requestImpl(options, (res: IncomingMessage) => {
      res.resume();
    });
    req.on("error", () => {
      return;
    });
    req.write(data);
    req.end();
  } catch {
    return;
  }
}

function collectPlayerData(): PlayerData[] {
  const players: PlayerData[] = [];
  const playerCount = GetNumPlayerIndices();
  for (let i = 0; i < playerCount; i++) {
    const playerId = GetPlayerFromIndex(i);
    if (!playerId) {
      continue;
    }
    const pid = Number(playerId);
    const ped = GetPlayerPed(playerId);
    const cached = lastKnownPlayers.get(pid);
    let x = cached?.x || 0;
    let y = cached?.y || 0;
    let z = cached?.z || 0;
    let heading = cached?.heading || 0;
    let health = cached?.health || 0;
    let armor = cached?.armor || 0;

    if (ped && ped !== 0) {
      const coords = GetEntityCoords(ped) as unknown as [number, number, number];
      x = Number(coords[0]) || x;
      y = Number(coords[1]) || y;
      z = Number(coords[2]) || z;
      heading = Number(GetEntityHeading(ped)) || heading;
      health = Math.max(0, Math.trunc(GetEntityHealth(ped) - 100));
      armor = Math.max(0, Math.trunc(GetPedArmour(ped)));
    }

    const name = GetPlayerName(playerId);
    const ping = GetPlayerPing(playerId);
    const next: PlayerData = {
      id: pid,
      name: name || `Player ${playerId}`,
      ping: Number(ping),
      x,
      y,
      z,
      health,
      armor,
      heading,
      serverId: WATCH_CONFIG.serverId,
      projectName: WATCH_CONFIG.serverName,
    };
    lastKnownPlayers.set(pid, next);
    players.push(next);
  }

  const activeIds = new Set(players.map((p) => p.id));
  for (const pid of lastKnownPlayers.keys()) {
    if (!activeIds.has(pid)) {
      lastKnownPlayers.delete(pid);
    }
  }
  return players;
}

setInterval(() => {
  const players = collectPlayerData();
  const payload = JSON.stringify({
    serverId: WATCH_CONFIG.serverId,
    projectName: WATCH_CONFIG.serverName,
    maxClients: GetConvarInt("sv_maxclients", 30),
    players,
  });
  const targetUrl = `${WATCH_CONFIG.backendUrl}/api/ingest`;
  httpPost(targetUrl, payload, { "Content-Type": "application/json", "x-api-key": WATCH_CONFIG.apiSecret });
}, WATCH_CONFIG.telemetryInterval);

on("onServerResourceStart", (resourceName: string) => {
  if (GetCurrentResourceName() !== resourceName) {
    return;
  }
  loadConfig();
  console.log("");
  console.log("  [fivem-watch] Resource started");
  console.log(`  [fivem-watch] Backend: ${WATCH_CONFIG.backendUrl}`);
  console.log("");
});

onNet("fivem-watch:requestConfig", () => {
  const src = source;
  emitNet("fivem-watch:config", src, WATCH_CONFIG);
});
