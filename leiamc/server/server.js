/* The Network · servidor online comunitario (un solo mundo, 24/7). Node sin dependencias.
   Uso: node server.js   Variables: PORT (8788), HOST, ORIGINS, DATA (archivo de ediciones), MAX_CONN
   Protocolo JSON por WebSocket en /ws:
     c->s {t:'hello',name}  {t:'pos',x,y,z,yaw,pitch}  {t:'blk',x,y,z,id}  {t:'chat',m}
     s->c {t:'welcome',id,players:[..],edits:[[x,y,z,id],..]}  {t:'join'|'leave'|'pos'|'blk'|'chat'|'count'} */
'use strict';
const http = require('http');
const fs = require('fs');
const { attach } = require('./wsmini');

const PORT = +process.env.PORT || 8788, HOST = process.env.HOST || '127.0.0.1';
const ORIGINS = (process.env.ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
const DATA = process.env.DATA || './world-edits.json';
const MAX_CONN = +process.env.MAX_CONN || 100, MAX_EDITS = 200000;

const clients = new Map(); // id -> {ws,name,p,n,t}
const edits = new Map();   // "x,y,z" -> id
let nextId = 1, dirty = false;
try { for (const [x, y, z, id] of JSON.parse(fs.readFileSync(DATA, 'utf8'))) edits.set(x + ',' + y + ',' + z, id); } catch (e) { /* primer arranque */ }
setInterval(() => {
  if (!dirty) return; dirty = false;
  const arr = []; edits.forEach((id, k) => arr.push([...k.split(',').map(Number), id]));
  fs.writeFile(DATA + '.tmp', JSON.stringify(arr), e => { if (!e) fs.rename(DATA + '.tmp', DATA, () => {}); });
}, 5000).unref();

const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const num = (v, lim) => { v = +v; return Number.isFinite(v) && Math.abs(v) <= lim ? v : null; };
const bcast = (o, except) => { const m = JSON.stringify(o); clients.forEach((c, id) => { if (id !== except && c.ws.readyState === 1) c.ws.send(m); }); };

const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ ok: true, online: clients.size, edits: edits.size })); return; }
  res.writeHead(404); res.end('The Network relay');
});

attach(server, {
  path: '/ws', maxPayload: 2048,
  verify: req => { const o = req.headers.origin; return clients.size < MAX_CONN && !(ORIGINS.length && o && !ORIGINS.includes(o)); },
  onConnection(ws) {
    let id = 0, me = null, alive = true;
    const hb = setInterval(() => { if (!alive) return ws.terminate(); alive = false; ws.ping(); }, 20000);
    ws.on('pong', () => { alive = true; });
    ws.on('close', () => { clearInterval(hb); if (me) { clients.delete(id); bcast({ t: 'leave', id }); bcast({ t: 'count', n: clients.size }); } });
    ws.on('message', buf => {
      let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      const now = Date.now();
      if (!me) {
        if (m.t !== 'hello') return;
        id = nextId++; me = { ws, name: clean(m.name, 16) || 'Steve', p: [0, 80, 0, 0, 0], n: 0, t: now };
        ws.send(JSON.stringify({
          t: 'welcome', id,
          players: [...clients].map(([i, c]) => ({ id: i, name: c.name, p: c.p })),
          edits: [...edits].map(([k, v]) => [...k.split(',').map(Number), v])
        }));
        clients.set(id, me);
        bcast({ t: 'join', id, name: me.name }, id); bcast({ t: 'count', n: clients.size });
        return;
      }
      if (now - me.t > 1000) { me.t = now; me.n = 0; }
      if (++me.n > 200) return; // límite de mensajes por segundo
      if (m.t === 'pos') {
        const p = [num(m.x, 1e5), num(m.y, 1e3), num(m.z, 1e5), num(m.yaw, 100), num(m.pitch, 100)];
        if (p.includes(null)) return; me.p = p; bcast({ t: 'pos', id, p }, id);
      } else if (m.t === 'blk') {
        const x = num(m.x, 1e5), y = num(m.y, 255), z = num(m.z, 1e5), b = Math.floor(+m.id);
        if ([x, y, z].includes(null) || !(b >= 0 && b < 256) || !Number.isInteger(x) || !Number.isInteger(y) || !Number.isInteger(z)) return;
        if (edits.size >= MAX_EDITS && !edits.has(x + ',' + y + ',' + z)) return;
        edits.set(x + ',' + y + ',' + z, b); dirty = true; bcast({ t: 'blk', x, y, z, id: b }, id);
      } else if (m.t === 'chat') {
        const msg = clean(m.m, 120); if (msg && now - (me.lc || 0) > 700 && (me.lc = now)) bcast({ t: 'chat', id, name: me.name, m: msg });
      }
    });
  }
});
server.listen(PORT, HOST, () => console.log(`The Network online en ${HOST}:${PORT} (ws /ws)`));
