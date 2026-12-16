// The Network · modo online: un único mundo comunitario por WebSocket (ver leiamc/server/server.js).
// Sincroniza posiciones (jugadores Steve con nickname) y bloques puestos/rotos. El resto (mobs, clima) es local.
import { TILES } from '../blocks/atlas.js';
import { lookDirection } from '../utils/math.js';

export const ONLINE_SEED = 'thenetwork-comunidad';
export const NICK_KEY = 'leianet.network.nick';
export const DEFAULT_SERVER = 'wss://thenetwork.leianet.ar/ws';
export const cleanNick = (s) => String(s || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);

export class Online {
  constructor({ world, player, nick, url, tntFlash, toast, isLocked, openChat, closeChat }) {
    Object.assign(this, { world, player, nick: cleanNick(nick) || 'Steve', url, toast: toast || (() => {}), isLocked, openChat, closeChat });
    this.remote = new Map();   // id -> jugador remoto
    this.pending = new Map();  // clave de chunk -> [[x,y,z,id]] (ediciones de chunks aún no cargados)
    this.applying = false; this.ws = null; this.retry = 0; this.lastSend = 0; this.count = 0;
    this._patchWorld(tntFlash);
    this._ui();
    this._chatKeys();
  }

  _patchWorld(tntFlash) {
    const w = this.world, set = w.setBlock.bind(w), add = w.addChunk.bind(w);
    this.rawSet = set;
    w.setBlock = (x, y, z, id) => {
      const ok = set(x, y, z, id);
      if (ok && !this.applying && id !== tntFlash) this._send({ t: 'blk', x, y, z, id });
      return ok;
    };
    w.addChunk = (c) => {
      add(c);
      const k = c.cx + ',' + c.cz, list = this.pending.get(k);
      if (list) { this.pending.delete(k); list.forEach((e) => this._edit(...e)); }
    };
  }

  _edit(x, y, z, id) {
    if (!this.world.getChunk(x >> 4, z >> 4)) {
      const k = (x >> 4) + ',' + (z >> 4);
      if (!this.pending.has(k)) this.pending.set(k, []);
      this.pending.get(k).push([x, y, z, id]);
      return;
    }
    this.applying = true; this.rawSet(x, y, z, id); this.applying = false;
  }

  _ui() {
    const css = document.createElement('style');
    css.textContent = '#nt-online{position:fixed;top:10px;right:12px;z-index:30;font:600 13px/1 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.45);padding:7px 10px;border-radius:999px;pointer-events:none}' +
      '#nt-labels{position:fixed;inset:0;z-index:20;pointer-events:none;overflow:hidden}' +
      '#nt-chat{position:fixed;left:12px;bottom:96px;z-index:30;width:min(440px,70vw);font:14px/1.35 system-ui,sans-serif;color:#fff;pointer-events:none}' +
      '#nt-log div{background:rgba(0,0,0,.45);padding:3px 8px;margin-top:2px;border-radius:4px;word-break:break-word;transition:opacity .6s}#nt-log div.old{opacity:0}#nt-chat.open #nt-log div.old{opacity:1}' +
      '#nt-in{display:none;width:100%;box-sizing:border-box;margin-top:4px;padding:7px 9px;font:inherit;color:#fff;background:rgba(0,0,0,.7);border:1px solid #889;border-radius:5px;pointer-events:auto}#nt-chat.open #nt-in{display:block}' +
      '#nt-labels div{position:absolute;transform:translate(-50%,-100%);font:600 14px/1 system-ui,sans-serif;color:#fff;background:rgba(0,0,0,.5);padding:3px 7px;border-radius:5px;white-space:nowrap}';
    document.head.appendChild(css);
    this.badge = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'nt-online', textContent: '' }));
    this.layer = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'nt-labels' }));
    this.badge.style.top = '52px';
    const box = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'nt-chat' }));
    this.log = box.appendChild(Object.assign(document.createElement('div'), { id: 'nt-log' }));
    this.input = box.appendChild(Object.assign(document.createElement('input'), { id: 'nt-in', maxLength: 120, placeholder: 'Escribí y Enter · Esc cancela', autocomplete: 'off' }));
    this.box = box;
  }

  // T o Enter abren el chat (suelta el mouse); Enter envía y vuelve al juego; Esc cancela.
  _chatKeys() {
    addEventListener('keydown', (e) => {
      if (this.chatOpen) {
        e.stopPropagation();
        if (e.key === 'Enter') { const m = this.input.value.trim(); if (m) this._send({ t: 'chat', m }); this._closeChat(); }
        else if (e.key === 'Escape') this._closeChat();
      } else if ((e.key === 't' || e.key === 'T' || e.key === 'Enter') && this.isLocked && this.isLocked()) {
        e.preventDefault(); e.stopPropagation();
        this.chatOpen = true; this.box.classList.add('open'); this.input.value = ''; this.openChat(); setTimeout(() => this.input.focus(), 0);
      }
    }, true);
  }

  _closeChat() { this.chatOpen = false; this.box.classList.remove('open'); this.input.blur(); this.closeChat(); }

  _say(name, text) {
    const d = this.log.appendChild(document.createElement('div'));
    if (name) d.appendChild(Object.assign(document.createElement('b'), { textContent: name + ': ' }));
    d.appendChild(document.createTextNode(text)); // textContent/TextNode: sin inyección HTML
    while (this.log.children.length > 8) this.log.firstChild.remove();
    setTimeout(() => d.classList.add('old'), 9000);
  }

  // Se conecta recién al darle "Jugar", con el nickname elegido.
  start(nick) { this.nick = cleanNick(nick) || this.nick; this._connect(); }

  _setBadge() { this.badge.textContent = this.ws && this.ws.readyState === 1 ? `● ${this.count} online · ${this.nick}` : '○ sin conexión, reintentando…'; }

  _send(o) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }

  _connect() {
    let ws; try { ws = new WebSocket(this.url); } catch (e) { return this._reconnect(); }
    this.ws = ws;
    ws.onopen = () => { this.retry = 0; this._send({ t: 'hello', name: this.nick }); };
    ws.onclose = () => { this._clearRemote(); this._setBadge(); this._reconnect(); };
    ws.onerror = () => {};
    ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } this._msg(m); };
    this._setBadge();
  }

  _reconnect() { setTimeout(() => this._connect(), Math.min(15000, 1500 * ++this.retry)); }

  _clearRemote() { this.remote.forEach((r) => r.el.remove()); this.remote.clear(); this.count = 0; }

  _add(id, name, p) {
    if (this.remote.has(id)) return;
    const el = this.layer.appendChild(document.createElement('div')); el.textContent = name; // textContent: sin inyección HTML
    this.remote.set(id, { name, el, p: p ? [...p] : null, c: p ? [...p] : null, walk: 0, moving: 0 });
  }

  _msg(m) {
    if (m.t === 'welcome') {
      this._clearRemote(); this.myId = m.id;
      (m.players || []).forEach((p) => this._add(p.id, String(p.name).slice(0, 16), p.p));
      this.count = this.remote.size + 1;
      (m.edits || []).forEach((e) => this._edit(e[0], e[1], e[2], e[3]));
      this.toast(`Conectado al servidor comunitario como ${this.nick}`);
    } else if (m.t === 'join') { this._add(m.id, String(m.name).slice(0, 16), null); this._say('', `${String(m.name).slice(0, 16)} entró`); }
    else if (m.t === 'leave') { const r = this.remote.get(m.id); if (r) { r.el.remove(); this.remote.delete(m.id); this._say('', `${r.name} salió`); } }
    else if (m.t === 'pos') { const r = this.remote.get(m.id); if (r) { if (!r.c) r.c = [...m.p]; r.p = m.p; } }
    else if (m.t === 'blk') this._edit(m.x, m.y, m.z, m.id);
    else if (m.t === 'count') this.count = m.n;
    else if (m.t === 'chat') this._say(String(m.name).slice(0, 16), String(m.m).slice(0, 120));
    this._setBadge();
  }

  // Llamar cada frame mientras se juega: manda la posición ~10 veces por segundo.
  update(now) {
    if (now - this.lastSend < 100) return;
    this.lastSend = now;
    const p = this.player;
    this._send({ t: 'pos', x: +p.pos[0].toFixed(2), y: +p.pos[1].toFixed(2), z: +p.pos[2].toFixed(2), yaw: +p.yaw.toFixed(3), pitch: +p.pitch.toFixed(3) });
  }

  // Steve de cajas, igual que los mobs. Frente = +Z local, el jugador mira hacia -Z con yaw 0 → +π.
  draw(batch, dt) {
    const k = Math.min(1, dt * 12);
    for (const r of this.remote.values()) {
      if (!r.p) continue;
      const dx = r.p[0] - r.c[0], dz = r.p[2] - r.c[2], sp = Math.hypot(dx, dz) / Math.max(dt, 1e-3);
      for (let i = 0; i < 3; i++) r.c[i] += (r.p[i] - r.c[i]) * k;
      let dy = r.p[3] - r.c[3]; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); r.c[3] += dy * k; r.c[4] += (r.p[4] - r.c[4]) * k;
      r.moving += ((sp > 0.5 ? 1 : 0) - r.moving) * Math.min(1, dt * 8); r.walk += dt * 9 * r.moving;
      const [x, y, z, yaw, pitch] = r.c, o = { yaw: yaw + Math.PI, ox: x, oz: z }, sw = Math.sin(r.walk) * 0.7 * r.moving;
      const bx = (cx, cy, cz, hx, hy, hz, tile, ex) => batch.box(cx, cy, cz, hx, hy, hz, { ...o, tile, ...ex });
      bx(-0.125, y + 0.375, 0, 0.125, 0.375, 0.125, TILES.WOOL_BROWN, { rx: sw, py: y + 0.75, pz: 0 });
      bx(0.125, y + 0.375, 0, 0.125, 0.375, 0.125, TILES.WOOL_BROWN, { rx: -sw, py: y + 0.75, pz: 0 });
      bx(0, y + 1.125, 0, 0.25, 0.375, 0.125, TILES.SLEEVE);
      bx(-0.375, y + 1.125, 0, 0.125, 0.375, 0.125, TILES.SKIN, { rx: -sw, py: y + 1.5, pz: 0 });
      bx(0.375, y + 1.125, 0, 0.125, 0.375, 0.125, TILES.SKIN, { rx: sw, py: y + 1.5, pz: 0 });
      bx(0, y + 1.75, 0, 0.25, 0.25, 0.25, TILES.SKIN, { rx: -pitch * 0.6, py: y + 1.5, pz: 0 });
      bx(0, y + 1.93, 0, 0.26, 0.09, 0.26, TILES.WOOL_BROWN, { rx: -pitch * 0.6, py: y + 1.5, pz: 0 }); // pelo
      bx(-0.1, y + 1.78, 0.252, 0.06, 0.04, 0.005, TILES.WOOL_WHITE, { rx: -pitch * 0.6, py: y + 1.5, pz: 0 });
      bx(0.1, y + 1.78, 0.252, 0.06, 0.04, 0.005, TILES.WOOL_WHITE, { rx: -pitch * 0.6, py: y + 1.5, pz: 0 });
    }
  }

  // Nametags en DOM: proyección con la misma convención de cámara que mat4View/mat4Perspective.
  labels(eye, yaw, pitch, fovDeg, aspect) {
    const f = lookDirection(yaw, pitch), rt = [Math.cos(yaw), 0, -Math.sin(yaw)];
    const up = [rt[1] * f[2] - rt[2] * f[1], rt[2] * f[0] - rt[0] * f[2], rt[0] * f[1] - rt[1] * f[0]];
    const t = Math.tan((fovDeg * Math.PI) / 360), W = innerWidth, H = innerHeight;
    for (const r of this.remote.values()) {
      if (!r.c) { r.el.style.display = 'none'; continue; }
      const d = [r.c[0] - eye[0], r.c[1] + 2.2 - eye[1], r.c[2] - eye[2]];
      const depth = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      if (depth < 0.3 || depth > 60) { r.el.style.display = 'none'; continue; }
      const nx = (d[0] * rt[0] + d[1] * rt[1] + d[2] * rt[2]) / depth / (t * aspect), ny = (d[0] * up[0] + d[1] * up[1] + d[2] * up[2]) / depth / t;
      if (Math.abs(nx) > 1.1 || Math.abs(ny) > 1.1) { r.el.style.display = 'none'; continue; }
      r.el.style.display = ''; r.el.style.left = ((nx + 1) / 2) * W + 'px'; r.el.style.top = ((1 - ny) / 2) * H + 'px';
    }
  }
}
