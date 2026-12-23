// Run this after every new build is copied into this repository, before committing:
//
//   node protect.mjs            adds what is missing (running it twice changes nothing)
//   node protect.mjs --check    only looks, and fails when something is missing (GitHub runs this)
//
// - Every code file starts with our copyright line, and no source map is published.
// - The book opens only at our own addresses. Anywhere else, or in another site's frame, it shows
//   the way to the real book. The address check sits in the first code file, which everything else needs.
// - Every page names the real address for search engines.
//
// Moving the book to a new address? Add it to HOSTS below first.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const CODE = path.join(ROOT, '_expo', 'static', 'js', 'web');
const PAGES = ['index.html', '404.html'];
const OFFICIAL_URL = 'https://atridostudios.github.io/little-arias-fables/';
const RIGHTS = `/*! Little Aria's Fables. Copyright (c) 2026 Atrido Studios FZ-LLC. All rights reserved.
 * Not open source: please don't copy, publish or sell it. https://www.atridostudios.com/copyright/
 * Parts made by others: https://github.com/atridostudios/little-arias-fables/blob/main/THIRD-PARTY.md */
`;

/** True when the book may open here. Copied into the published code as it is, so it uses nothing from outside. */
export function isOfficialPlace({ url, framed, around }) {
  // Our own addresses, and the one Google Translate shows our page at. Our domain may have any name in front.
  const HOSTS = ['atridostudios.github.io', 'atridostudios-github-io.translate.goog', 'atridostudios.com'];
  const ours = (address) => {
    let at;
    try { at = new URL(address); } catch { return false; }
    const host = at.hostname.toLowerCase().replace(/\.$/, '');
    if (HOSTS.includes(host) || host.endsWith('.atridostudios.com')) return true;
    // This computer or the same Wi-Fi, for testing. Always with a port: without one it is usually
    // the inside of an app somebody wrapped around a copy.
    return at.port !== '' && (/^(localhost|\[::1\]|.+\.(localhost|local))$/.test(host) ||
      /^(127|10)\.\d+\.\d+\.\d+$|^192\.168\.\d+\.\d+$|^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/.test(host));
  };
  return ours(url) && (!framed || (around.length > 0 && around.every(ours)));
}

/** Shows the way to the real book, and stops the rest of the code from starting. */
function guard(official, home) {
  const list = location.ancestorOrigins;
  const around = list ? Array.from(list) : document.referrer ? [document.referrer] : [];
  if (official({ url: location.href, framed: window.top !== window.self, around })) return;
  document.body.innerHTML = `
    <main style="position:fixed;inset:0;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:20px;box-sizing:border-box;text-align:center;background:#fff6ea;color:#4a2f6b;font-family:ui-rounded,'SF Pro Rounded',Nunito,system-ui,-apple-system,sans-serif">
      <svg viewBox="0 0 120 84" style="width:min(150px,28vh);margin-top:auto;flex-shrink:0" aria-hidden="true"><path d="M60 18C46 6 24 4 6 8v60c18-4 40-2 54 10 14-12 36-14 54-10V8C96 4 74 6 60 18Z" fill="#9b6bd3" stroke="#4a2f6b" stroke-width="4" stroke-linejoin="round"/><path d="M60 20C48 11 30 9 14 12v48c16-3 34-1 46 8 12-9 30-11 46-8V12C90 9 72 11 60 20Z" fill="#fffdf8"/><path d="M60 20v48" stroke="#d9c4ee" stroke-width="3"/><path d="m88 26 4 8 9 1-7 6 2 9-8-5-8 5 2-9-7-6 9-1z" fill="#ffc93c"/></svg>
      <h1 style="margin:0;font-size:clamp(24px,6vmin,38px);line-height:1.15">Read the official book</h1>
      <p style="margin:0;max-width:34ch;font-size:18px;line-height:1.45;text-wrap:balance">This page isn't from Atrido Studios. The real Little Aria's Fables is free and has no ads.</p>
      <a href="${home}" target="_top" id="official-link" style="flex-shrink:0;display:inline-flex;align-items:center;min-height:64px;padding:0 32px;margin:6px 0;border-radius:999px;background:#7a48b8;color:#fff;font-size:21px;font-weight:800;text-decoration:none;box-shadow:0 5px 0 #4a2f6b">Open the real book</a>
      <p style="margin:0 0 auto;max-width:100%;font-size:15px;overflow-wrap:anywhere">${home.replace('https://', '')}</p>
    </main>`;
  throw new Error(`Not an official address of Little Aria's Fables. Read it at ${home}`);
}
const tidy = (code) => String(code).replace(/^\s*\/\/.*\n/gm, '').replace(/\n\s*/g, '\n');
const START = '/*official-address*/', END = '/*official-address-end*/';
const GUARD = `${START}(${tidy(guard)})(${tidy(isOfficialPlace)},${JSON.stringify(OFFICIAL_URL)});${END}\n`;
const CANONICAL = `<link rel="canonical" href="${OFFICIAL_URL}">`;

/** Every file as it should be: [path, now, wanted]. */
function plan() {
  const files = fs.readdirSync(CODE).filter((f) => f.endsWith('.js')).sort();
  const first = files.filter((f) => f.startsWith('__expo-metro-runtime-'));
  if (first.length !== 1) throw new Error('The first code file (__expo-metro-runtime-*.js) was not found: did the build change?');
  const jobs = files.map((f) => {
    const now = fs.readFileSync(path.join(CODE, f), 'utf8');
    // Take out what an earlier run wrote (also when Windows changed the line ends), then write it fresh.
    let code = now.replace(/^\/\*! Little Aria's Fables\.[\s\S]*?\*\/\r?\n/, '');
    if (code.startsWith(START)) code = code.slice(code.indexOf(END) + END.length).replace(/^\r?\n/, '');
    return [path.join(CODE, f), now, RIGHTS + (f === first[0] ? GUARD : '') + code];
  });
  for (const f of PAGES) {
    const now = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (now.indexOf(first[0]) < 0 || now.indexOf(first[0]) !== Math.min(...files.map((x) => now.indexOf(x)).filter((i) => i >= 0)))
      throw new Error(`${f} doesn't load ${first[0]} first, so the address check would come too late.`);
    jobs.push([path.join(ROOT, f), now, now.includes(CANONICAL) ? now : now.replace('</head>', `${CANONICAL}</head>`)]);
  }
  return jobs;
}

/** Source maps would publish the readable source code. */
function sourceMaps(dir = ROOT) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '.git' ? [] : sourceMaps(p);
    return e.name.endsWith('.map') || (e.name.endsWith('.js') && fs.readFileSync(p, 'utf8').includes('//# sourceMappingURL')) ? [p] : [];
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const maps = sourceMaps();
  if (maps.length) {
    console.error(`These would publish the source code, take them out:\n${maps.join('\n')}`);
    process.exit(1);
  }
  const todo = plan().filter(([, now, wanted]) => now !== wanted);
  if (process.argv.includes('--check')) {
    if (todo.length) {
      console.error(`Not protected yet. Run: node protect.mjs\n${todo.map(([f]) => path.relative(ROOT, f)).join('\n')}`);
      process.exit(1);
    }
    console.log('Protected: copyright lines, address check and real address are all in place.');
  } else {
    for (const [f, , wanted] of todo) fs.writeFileSync(f, wanted);
    console.log(todo.length ? `Protected ${todo.length} files.` : 'Nothing to do.');
  }
}
