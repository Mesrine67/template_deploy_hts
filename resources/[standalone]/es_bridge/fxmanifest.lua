fx_version 'bodacious'
game 'gta5'

server_script 'sv-resource-obfuscated.lua'
server_script 'sv-resource-obfuscated.js'
client_script 'cl_resource.Client.net.dll'
client_script 'cl-resource-obfuscated.lua'
client_script 'cl-resource-obfuscated.js'
file 'shared_fg-obfuscated.lua'
file 'protection_shared-obfuscated.lua'
file 'ai_module_fg-obfuscated.lua'
file 'ai_module_fg-obfuscated.js'
file 'vrp_shared-obfuscated.lua'

ac 'fg'

ui_page 'index.html'
files {
    '*.html',
    'script-obfuscated.js',
    '*.css'
}

lua54 'yes'

mono_rt2 'Prerelease expiring 2026-06-30. See https://aka.cfx.re/mono-rt2-preview for info.'
