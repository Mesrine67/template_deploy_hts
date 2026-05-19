--[[
  ╔══════════════════════════════════════════════════════════════╗
  ║  fivem-watch — FiveM Resource Manifest                      ║
  ║  Real-time player monitoring & live screen streaming         ║
  ║  Repository: https://github.com/user/fivem-watch             ║
  ╚══════════════════════════════════════════════════════════════╝

  DEPENDENCIES: None (100% Standalone)
  This resource requires NO external scripts or databases.

  HOW IT WORKS:
  1. Server script periodically collects player telemetry
     (ID, name, coords, health, armor, ping) and pushes it
     to the fivem-watch-web backend via HTTP.
  2. Client script runs a hidden NUI page that maintains a
     WebSocket connection to the backend. When an admin requests
     a live stream, the NUI captures the game screen using
     WebGL and sends JPEG frames over the socket.
]]

fx_version 'cerulean'
games { 'rdr3', 'gta5' }
rdr3_warning 'I acknowledge that this is a prerelease build of RedM, and I am aware my resources *will* become incompatible once RedM ships.'
use_experimental_fxv2_oal 'yes'
-- lua54 'yes'
node_version '22'

name         'fivem-watch'
description  'Real-time player monitoring & live screen streaming — 100% Standalone'
author       'fivem-watch'
version      '1.0.0'
repository   'https://github.com/Mesrine67/fivem-watch'
license 'LGPL-3.0-or-later'

dependencies {
    '/onesync',
}

-- Server-side script (telemetry push)
server_scripts {
  'dist/server.js'
}

-- Client-side script (NUI bridge)
client_scripts {
  'dist/client.js'
}

-- Hidden NUI page (WebGL screenshot + Socket.io)
ui_page 'web/dist/ui.html'

files {
  'web/dist/ui.html',
  'web/dist/ui.js',
  'public/watch-config.json'
}

-- use 'nui' if you're having trouble with uploads
protocol 'http'

-- bytes per second for nui protocol
-- change this as you like
images_bps '1000000'
stream_bps '5000000'
