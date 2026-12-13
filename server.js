// Murmel Boss – TikTok-Verbindung
// Liest Kommentare, Geschenke und Likes aus einem TikTok LIVE (nur lesen, postet nichts)
// und schickt sie per WebSocket an das Spiel. Liefert das Spiel selbst unter "/" aus.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3000;
const DEFAULT_USER = clean(process.env.TIKTOK_USERNAME || '');
const GAME = fs.existsSync(path.join(DIR, 'index.html')) ? path.join(DIR, 'index.html') : path.join(DIR, 'public', 'index.html');
const TEST = process.env.RELAY_TEST === '1';

function clean(u) { return String(u || '').trim().replace(/^@/, '').replace(/[^\w.]/g, '').slice(0, 40); }

// ---------- Webserver: Spiel ausliefern ----------
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/' || url.pathname === '/index.html') {
    let html;
    try { html = fs.readFileSync(GAME, 'utf8'); } catch { res.writeHead(500); return res.end('index.html fehlt'); }
    html = html.replace('<head>', '<head><script>window.RELAY=true</script>');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    return res.end(html);
  }
  if (url.pathname === '/health') { res.writeHead(200); return res.end('ok ' + state); }
  // Nur zum Testen (RELAY_TEST=1): /test?type=gift&user=Max&coins=1
  if (TEST && url.pathname === '/test') {
    const q = Object.fromEntries(url.searchParams);
    all({ type: q.type || 'comment', user: q.user || 'tester', coins: +q.coins || 1, count: +q.count || 1 });
    res.writeHead(200); return res.end('sent');
  }
  res.writeHead(404); res.end();
});

// ---------- WebSocket zum Spiel ----------
const wss = new WebSocketServer({ server, path: '/ws' });
let conn = null, current = '', state = 'idle', retryT = null, retryMs = 10000, idleT = null;

const all = o => { const s = JSON.stringify(o); for (const c of wss.clients) if (c.readyState === 1) c.send(s); };
const setState = (st, msg = '') => { state = st; all({ type: 'status', state: st, user: current, msg }); console.log('[status]', st, current, msg); };

wss.on('connection', (ws, req) => {
  const u = clean(new URL(req.url, 'http://x').searchParams.get('u')) || DEFAULT_USER;
  clearTimeout(idleT);
  ws.send(JSON.stringify({ type: 'status', state, user: current || u }));
  if (u) connectTikTok(u); else setState('idle', 'Kein TikTok-Name: ?u=deinname an die Adresse haengen');
  ws.isAlive = true; ws.on('pong', () => { ws.isAlive = true; });
  ws.on('close', () => { if (!wss.clients.size) idleT = setTimeout(stop, 60000); });
});
// Verbindung offen halten (Hoster trennen sonst stille Verbindungen)
setInterval(() => { for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); } }, 25000);

// ---------- TikTok ----------
function who(u) {
  u = u || {};
  const pic = u.profilePictureUrl || u.avatarThumb?.urlList?.[0] || u.avatarLarge?.urlList?.[0] || u.profilePicture?.url?.[0] || '';
  return { user: clean(u.uniqueId || u.displayId || u.nickname) || 'viewer', avatar: pic };
}

function connectTikTok(user) {
  if (conn && current === user && (state === 'connected' || state === 'connecting')) return;
  stop(); current = user; setState('connecting');
  const c = conn = new TikTokLiveConnection(user, { processInitialData: false });

  c.on(WebcastEvent.CHAT, d => all({ type: 'comment', ...who(d.user) }));
  c.on(WebcastEvent.GIFT, d => {
    const g = d.giftDetails || {};
    const type = g.giftType ?? d.giftType;
    if (type === 1 && !d.repeatEnd) return;              // Serien-Geschenk: erst am Ende zaehlen
    const coins = Number(g.diamondCount ?? d.diamondCount ?? 1) || 1;
    const count = Math.max(1, Number(d.repeatCount) || 1);
    all({ type: 'gift', ...who(d.user), coins, count, gift: g.giftName || '' });
  });
  c.on(WebcastEvent.LIKE, d => all({ type: 'like', ...who(d.user), count: Math.max(1, Number(d.likeCount) || 1) }));
  c.on(WebcastEvent.STREAM_END, () => { setState('offline', 'LIVE beendet'); retry(); });
  c.on(ControlEvent.DISCONNECTED, () => { if (conn === c && state === 'connected') { setState('offline', 'Verbindung getrennt'); retry(); } });

  c.connect()
    .then(s => { if (conn !== c) return; retryMs = 10000; setState('connected', 'Raum ' + s.roomId); })
    .catch(e => { if (conn !== c) return; setState('offline', String(e?.message || e).slice(0, 160)); retry(); });
}
function retry() {   // Nicht live? Alle 10 s bis 2 min erneut versuchen, solange das Spiel offen ist
  clearTimeout(retryT);
  if (!wss.clients.size) return;
  retryT = setTimeout(() => { const u = current; conn = null; state = 'idle'; connectTikTok(u); }, retryMs);
  retryMs = Math.min(retryMs * 1.6, 120000);
}
function stop() {
  clearTimeout(retryT);
  if (conn) { const c = conn; conn = null; try { c.removeAllListeners(); c.disconnect(); } catch {} }
  if (state !== 'idle') state = 'idle';
}

server.listen(PORT, () => console.log('Murmel Boss laeuft auf Port ' + PORT + (DEFAULT_USER ? ' fuer @' + DEFAULT_USER : '')));
