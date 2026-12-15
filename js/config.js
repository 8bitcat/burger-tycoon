// Spelversionen (webben och självuppdateringen i appen läser den här). Släpp: node tools/slapp.mjs X.Y.Z "…"
export const VERSION = '1.0.3';
export const WEB = 'https://8bitcat.github.io/burger-tycoon/';
export const APP_STORE_ID = '6846572060';
export const STATS_APP = 'burger-tycoon';
// AI-ljudet (audio/sfx, audio/music) läses bara när filerna finns; innan dess spelar sound.js sina syntljud.
export const AUDIO_FILES = false;
export const DEMO_KOD = 'BRGRDEMA';   // demovännen för App Review (server/wrangler.toml DEMO_KOD)
