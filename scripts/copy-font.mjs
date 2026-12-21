// Makes sure assets/fonts/AlviNastaleeq.ttf exists so Metro can bundle the Urdu font.
// Order: already in place -> "Alvi Nastaleeq Regular.ttf" at the repo root -> download from the public DarziHub repo.
import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(app, 'assets', 'fonts', 'AlviNastaleeq.ttf');
if (existsSync(dest)) { console.log('Urdu font already in place'); process.exit(0); }
mkdirSync(dirname(dest), { recursive: true });

const local = [join(app, 'Alvi Nastaleeq Regular.ttf'), join(app, 'assets', 'Alvi Nastaleeq Regular.ttf')].find(existsSync);
if (local) { copyFileSync(local, dest); console.log('Urdu font copied from', local); process.exit(0); }

const URL = 'https://raw.githubusercontent.com/arian6575000/darzihub/main/Alvi%20Nastaleeq%20Regular.ttf';
const res = await fetch(URL);
if (!res.ok) { console.error('Could not download the Urdu font:', res.status); process.exit(1); }
const buf = Buffer.from(await res.arrayBuffer());
if (buf.length < 50000) { console.error('Downloaded font looks invalid'); process.exit(1); }
writeFileSync(dest, buf);
console.log('Urdu font downloaded', buf.length, 'bytes');
