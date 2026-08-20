import http from 'http';
import fs from 'fs';
import { WebSocketServer } from 'ws';
import path from 'path';

const PORT = 3001;

const server = http.createServer((req, res) => {
  const filePath = path.join(process.cwd(), 'public', 'index.html');
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Internal Server Error');
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });

function broadcast(data) {
  const message = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

wss.on('connection', (socket, req) => {
  const username = new URL(req.url, 'http://localhost').searchParams.get('username');

  broadcast({
    type: 'system',
    text: `${username} joined`
  });

  socket.on('message', (rawData) => {
    try {
      const { username: msgUsername, text } = JSON.parse(rawData.toString());
      broadcast({
        type: 'chat',
        username: msgUsername,
        text
      });
    } catch (err) {
      console.error('Invalid JSON received:', err);
    }
  });

  socket.on('close', () => {
    broadcast({
      type: 'system',
      text: `${username} left`
    });
  });
});

server.listen(PORT, () => {
  console.log(`Chat server running at http://localhost:${PORT}`);
});