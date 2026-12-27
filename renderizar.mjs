import http from 'http'; import fs from 'fs'; import path from 'path'; import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const [,, dir, A, B, P, F] = process.argv, raiz = process.cwd(); fs.mkdirSync(dir, { recursive: true });
const srv = http.createServer((q, r) => { const f = path.join(raiz, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(raiz + path.sep) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': f.endsWith('html') ? 'text/html' : 'text/javascript' }); r.end(fs.readFileSync(f)); }).listen(0, '127.0.0.1');
await new Promise(k => srv.once('listening', k));
const b = await chromium.launch({ channel: 'chrome', args: [...(process.platform === 'darwin' ? ['--use-angle=metal'] : []), '--enable-gpu', '--ignore-gpu-blocklist'] }), pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => /error/i.test(m.type()) && console.error(m.text())); pg.on('pageerror', e => console.error(String(e)));
await pg.goto(`http://127.0.0.1:${srv.address().port}/${F === 'infinito' ? 'infinito' : 'pagina'}.html`); await pg.waitForFunction('window.pronto', null, { timeout: 30000 }); console.log('#', await pg.evaluate('placa()')); await pg.evaluate('quadro(0).ms');
for (let q = +A; q < +B; q += +P) { const t = Date.now(), { ms, img } = await pg.evaluate(([k, f]) => quadro(k, f), [q, F === 'fecho']); fs.writeFileSync(`${dir}/${String(q).padStart(4, '0')}.png`, Buffer.from(img.split(',')[1], 'base64')); console.log(q, (ms / 1000).toFixed(3), ((Date.now() - t) / 1000).toFixed(3)); }
await b.close(); srv.close();
