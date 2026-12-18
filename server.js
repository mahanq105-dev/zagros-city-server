const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 10000);
const MAX_PLAYERS = 30;
const ROOM_ID = "zagros-main";
const clients = new Map(); // ws -> player
const server = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    res.writeHead(200, { "content-type": "application/json; charset=utf-8" });
    return res.end(JSON.stringify({
      ok: true, game: "Zagros City", room: ROOM_ID,
      players: clients.size, capacity: MAX_PLAYERS
    }));
  }
  res.writeHead(404); res.end("Not found");
});

const wss = new WebSocketServer({
  server,
  maxPayload: 16 * 1024,
  perMessageDeflate: false
});

function send(ws, data) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(data));
}
function playerList() {
  return [...clients.values()].map(p => ({
    id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, rotation: p.rotation,
    avatar: p.avatar
  }));
}
function broadcast(data, except = null) {
  const payload = JSON.stringify(data);
  for (const ws of clients.keys()) {
    if (ws !== except && ws.readyState === WebSocket.OPEN) ws.send(payload);
  }
}
function cleanName(value) {
  return String(value || "شهروند").replace(/[<>]/g, "").trim().slice(0, 20) || "شهروند";
}
wss.on("connection", (ws) => {
  if (clients.size >= MAX_PLAYERS) {
    send(ws, { type: "full", message: "سرور پر است؛ بعداً دوباره تلاش کن." });
    return ws.close(1008, "Room full");
  }

  const id = crypto.randomUUID();
  const player = {
    id, name: "شهروند", x: 0, y: 0, z: 0, rotation: 0,
    avatar: "default", lastUpdate: 0, alive: true
  };
  clients.set(ws, player);

  send(ws, { type: "welcome", id, room: ROOM_ID, capacity: MAX_PLAYERS, players: playerList() });
  broadcast({ type: "playerJoined", player: {
    id, name: player.name, x: player.x, y: player.y, z: player.z,
    rotation: player.rotation, avatar: player.avatar
  }}, ws);
  broadcast({ type: "count", count: clients.size, capacity: MAX_PLAYERS });

  ws.on("message", (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg.type !== "string") return;

    if (msg.type === "join") {
      player.name = cleanName(msg.name);
      player.avatar = typeof msg.avatar === "string" ? msg.avatar.slice(0, 40) : "default";
      send(ws, { type: "joined", id, name: player.name });
      broadcast({ type: "playerUpdated", player: {
        id, name: player.name, x: player.x, y: player.y, z: player.z,
        rotation: player.rotation, avatar: player.avatar
      }});
      return;
    }

    if (msg.type === "move") {
      const now = Date.now();
      if (now - player.lastUpdate < 40) return; // max 25 updates/sec
      player.lastUpdate = now;
      const n = v => Number.isFinite(Number(v)) ? Math.max(-10000, Math.min(10000, Number(v))) : 0;
      player.x = n(msg.x); player.y = n(msg.y); player.z = n(msg.z);
      player.rotation = n(msg.rotation);
      broadcast({ type: "playerMoved", id, x: player.x, y: player.y, z: player.z, rotation: player.rotation }, ws);
    }
  });

  ws.on("close", () => {
    clients.delete(ws);
    broadcast({ type: "playerLeft", id });
    broadcast({ type: "count", count: clients.size, capacity: MAX_PLAYERS });
  });
  ws.on("error", () => {});
});

const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.isAlive === false) { ws.terminate(); continue; }
    ws.isAlive = false;
    ws.ping();
  }
}, 30000);
wss.on("connection", ws => {
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });
});
server.listen(PORT, "0.0.0.0", () => {
  console.log(`Zagros City server listening on ${PORT}`);
});
process.on("SIGTERM", () => {
  clearInterval(heartbeat);
  for (const ws of wss.clients) ws.close(1001, "Server shutting down");
  server.close(() => process.exit(0));
});
