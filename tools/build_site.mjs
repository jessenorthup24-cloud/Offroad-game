// Collects the files the game needs into a folder and writes the offline file list into sw.js.
// usage: node tools/build_site.mjs OUTDIR [BUILD]
import { createHash } from 'node:crypto'; import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'; import { join, relative, sep } from 'node:path';
const [out = '_site', build = 'local'] = process.argv.slice(2), root = new URL('..', import.meta.url).pathname; if (!/^[\w.-]+$/.test(build)) throw new Error('bad build name');
rmSync(out, { recursive: true, force: true }); mkdirSync(out, { recursive: true });
for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'assets', 'fonts', 'icons', 'js', 'lib']) cpSync(join(root, f), join(out, f), { recursive: true });
writeFileSync(join(out, '.nojekyll'), ''); writeFileSync(join(out, 'js/version.js'), `export const BUILD = '${build}';\n`);
const walk = d => readdirSync(d).sort().flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; }), files = {}; let bytes = 0;
for (const p of walk(out)) { const r = relative(out, p).split(sep).join('/'); if (r === 'sw.js' || r === '.nojekyll' || /\.(md|txt)$/.test(r) || /^icons\/shot-/.test(r) || r.startsWith('assets/music/')) continue; const b = readFileSync(p); bytes += b.length; files[r] = createHash('sha256').update(b).digest('hex').slice(0, 16); }
const sw = readFileSync(join(out, 'sw.js'), 'utf8'), line = "const BUILD = 'dev', FILES = {};"; if (!sw.includes(line)) throw new Error('sw.js marker missing');
writeFileSync(join(out, 'sw.js'), sw.replace(line, `const BUILD = '${build}', FILES = ${JSON.stringify(files)};`)); 
const m = JSON.parse(readFileSync(join(out, 'manifest.webmanifest'), 'utf8')); for (const i of [...m.icons, ...m.screenshots]) statSync(join(out, i.src));                 // fail the deploy when a file is missing
console.log(`${Object.keys(files).length} files, ${(bytes / 1048576).toFixed(1)} MB, build ${build}`);
