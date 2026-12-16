/* Servidor WebSocket mínimo (RFC 6455) sin dependencias: solo http + crypto de Node.
   Soporta lo que usa LeiaKOMBAT: texto, ping/pong, cierre, fragmentación y límite de tamaño. */
'use strict';
const crypto = require('crypto');
const { EventEmitter } = require('events');
const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

class Conn extends EventEmitter {
  constructor(sock, maxPayload) {
    super();
    this.sock = sock; this.readyState = 1; this.max = maxPayload; this.buf = Buffer.alloc(0); this.frag = null;
    sock.on('data', d => this._data(d));
    sock.on('close', () => this._closed());
    sock.on('error', () => this._closed());
    sock.setNoDelay(true);
  }
  get bufferedAmount() { return this.sock.writableLength; }
  _closed() { if (this.readyState === 3) return; this.readyState = 3; this.emit('close'); }
  _frame(op, payload) {
    const n = payload.length; let h;
    if (n < 126) { h = Buffer.alloc(2); h[1] = n; }
    else if (n < 65536) { h = Buffer.alloc(4); h[1] = 126; h.writeUInt16BE(n, 2); }
    else { h = Buffer.alloc(10); h[1] = 127; h.writeBigUInt64BE(BigInt(n), 2); }
    h[0] = 0x80 | op;
    return Buffer.concat([h, payload]);
  }
  send(data) { if (this.readyState !== 1) return; this.sock.write(this._frame(1, Buffer.from(String(data)))); }
  ping() { if (this.readyState === 1) this.sock.write(this._frame(9, Buffer.alloc(0))); }
  close(code, reason) {
    if (this.readyState !== 1) return;
    this.readyState = 2;
    const r = Buffer.from(String(reason || '')).subarray(0, 100), p = Buffer.alloc(2 + r.length);
    p.writeUInt16BE(code || 1000, 0); r.copy(p, 2);
    this.sock.end(this._frame(8, p));
    setTimeout(() => this.sock.destroy(), 1500).unref();
  }
  terminate() { this.readyState = 3; this.sock.destroy(); this.emit('close'); }
  _fail(code) { this.close(code, 'protocol'); }
  _data(d) {
    this.buf = this.buf.length ? Buffer.concat([this.buf, d]) : d;
    if (this.buf.length > this.max * 2 + 64) { this._fail(1009); this.buf = Buffer.alloc(0); return; }
    for (;;) {
      const b = this.buf; if (b.length < 2) return;
      const fin = !!(b[0] & 0x80), op = b[0] & 15, masked = !!(b[1] & 0x80); let len = b[1] & 127, off = 2;
      if (!masked || (b[0] & 0x70)) return this._fail(1002);
      if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
      else if (len === 127) { if (b.length < 10) return; const big = b.readBigUInt64BE(2); if (big > BigInt(this.max)) return this._fail(1009); len = Number(big); off = 10; }
      if (len > this.max) return this._fail(1009);
      if (b.length < off + 4 + len) return;
      const mask = b.subarray(off, off + 4), pl = Buffer.from(b.subarray(off + 4, off + 4 + len));
      for (let i = 0; i < len; i++) pl[i] ^= mask[i & 3];
      this.buf = b.subarray(off + 4 + len);
      if (op === 8) { this.close(1000); return; }
      if (op === 9) { if (this.readyState === 1) this.sock.write(this._frame(10, pl)); continue; }
      if (op === 10) { this.emit('pong'); continue; }
      if (op === 1 || op === 2) { this.frag = { op, parts: [pl], n: len }; }
      else if (op === 0 && this.frag) { this.frag.parts.push(pl); this.frag.n += len; if (this.frag.n > this.max) return this._fail(1009); }
      else return this._fail(1002);
      if (fin) { const f = this.frag; this.frag = null; this.emit('message', Buffer.concat(f.parts), f.op === 2); }
    }
  }
}

function attach(server, { path, maxPayload, verify, onConnection }) {
  server.on('upgrade', (req, sock) => {
    const url = (req.url || '').split('?')[0];
    const key = req.headers['sec-websocket-key'];
    const bad = code => { sock.write(`HTTP/1.1 ${code}\r\nConnection: close\r\n\r\n`); sock.destroy(); };
    if (url !== path) return bad('404 Not Found');
    if (!key || String(req.headers.upgrade).toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13') return bad('400 Bad Request');
    if (verify && !verify(req)) return bad('403 Forbidden');
    const acc = crypto.createHash('sha1').update(key + GUID).digest('base64');
    sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + acc + '\r\n\r\n');
    onConnection(new Conn(sock, maxPayload), req);
  });
}
module.exports = { attach };
