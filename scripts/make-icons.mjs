// Generates the app icons (gold mortar & pestle with leaves on deep green) so no binary assets need to live in git.
// To use the real logo, put your own PNGs in assets/ - this script only creates files that are missing.
import fs from 'node:fs';
import sharp from 'sharp';

fs.mkdirSync('assets', { recursive: true });
const S = 1024;
const defs = `<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#14524B"/><stop offset="1" stop-color="#08231F"/></linearGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FDE68A"/><stop offset="1" stop-color="#D4A017"/></linearGradient></defs>`;
const mark = (fill, scale = 1) => `<g transform="translate(512 540) scale(${scale}) translate(-512 -540)">
<path d="M262 520 H762 C762 700 660 790 512 790 C364 790 262 700 262 520 Z" fill="${fill}"/>
<rect x="238" y="494" width="548" height="42" rx="21" fill="${fill}"/>
<rect x="470" y="800" width="84" height="50" rx="12" fill="${fill}"/>
<rect x="400" y="846" width="224" height="36" rx="18" fill="${fill}"/>
<path d="M640 470 L760 250" stroke="${fill}" stroke-width="46" stroke-linecap="round"/>
<path d="M512 470 C430 430 400 340 430 260 C520 290 545 380 512 470 Z" fill="${fill}"/>
<path d="M512 470 C600 440 650 360 628 290 C540 300 495 380 512 470 Z" fill="${fill}" opacity="0.85"/></g>`;
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${defs}${body}</svg>`);
const out = (name, body, size = S) => sharp(svg(body)).resize(size, size).png().toFile(`assets/${name}`);

const jobs = {
  'icon.png': `<rect width="${S}" height="${S}" fill="url(#bg)"/>${mark('url(#gold)')}`,
  'splash-icon.png': mark('url(#gold)', 0.9),
  'android-icon-foreground.png': mark('url(#gold)', 0.62),
  'android-icon-background.png': `<rect width="${S}" height="${S}" fill="url(#bg)"/>`,
  'android-icon-monochrome.png': mark('#000', 0.62),
};
for (const [n, b] of Object.entries(jobs)) if (!fs.existsSync(`assets/${n}`)) await out(n, b);
if (!fs.existsSync('assets/favicon.png')) await out('favicon.png', jobs['icon.png'], 48);
console.log('icons ready');
