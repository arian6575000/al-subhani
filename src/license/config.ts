// ====== PER-APP LICENSE SETTINGS ======
// PROJECT_CODE: same code as in the License Generator "Projects" list.
// PUBLIC_KEY_HEX: the Ed25519 PUBLIC key (64 hex chars) of the "alsubhani" project. Never put a private key here.
// TODO(Aryan): create the project "alsubhani" in the License Generator / Hub and paste its PUBLIC key here. Until then the app stays on the license gate.
export const PROJECT_CODE = "alsubhani";
export const PUBLIC_KEY_HEX = "";
// =======================================
// DEVICE_PREFIX: app name at the start of the Device ID ("AlSubhani-87A9-F285-E2DF"); unique per app so licenses never cross apps.
export const DEVICE_PREFIX = "AlSubhani";
// New app: there are no old-format licenses to keep accepting.
export const ACCEPT_LEGACY_DEVICE_ID = false;
// RetailX License Hub (server): activation record, heartbeat and kill switch. The offline license check always stays the base;
// the Hub can only ADD a block. If the Hub cannot be reached the app keeps working on its offline license. Set "" to disable.
export const HUB_URL = "https://retail-x-license-hub-phi.vercel.app";
export const KEY_CONFIGURED = /^[0-9a-fA-F]{64}$/.test(PUBLIC_KEY_HEX);
