import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { createServer as createViteServer } from 'vite';

async function startServer() {
  const app = express();
  const server = createServer(app);
  const io = new Server(server, { cors: { origin: '*' } });

  // Add Vite middleware for development
  const vite = await createViteServer({
    server: { middlewareMode: true, host: true },
    appType: 'spa'
  });
  app.use(vite.middlewares);

  const GAME_WIDTH = 1200;
  const GAME_HEIGHT = 800;

  function rectIntersect(cx, cy, r, rx, ry, rw, rh) {
    let testX = cx;
    let testY = cy;
    if (cx < rx) testX = rx; else if (cx > rx + rw) testX = rx + rw;
    if (cy < ry) testY = ry; else if (cy > ry + rh) testY = ry + rh;
    let distX = cx - testX;
    let distY = cy - testY;
    let distance = Math.sqrt((distX*distX) + (distY*distY));
    return distance <= r;
  }

  const generateWalls = () => {
    const walls = [];
    const numWalls = 6;
    for (let i = 0; i < numWalls; i++) {
        const w = 60 + Math.random() * 120;
        const h = 60 + Math.random() * 120;
        const x = 100 + Math.random() * (GAME_WIDTH - 200 - w);
        const y = 100 + Math.random() * (GAME_HEIGHT - 200 - h);
        walls.push({ x, y, width: w, height: h });
    }
    return walls;
  };

  // Game State
  const gameState = {
    players: {},
    bullets: [],
    walls: generateWalls()
  };

  io.on('connection', (socket) => {
    console.log('Player connected:', socket.id);

    // Initial random position
    gameState.players[socket.id] = {
      x: Math.random() * (GAME_WIDTH - 100) + 50,
      y: Math.random() * (GAME_HEIGHT - 100) + 50,
      angle: 0,
      hp: 100,
      name: `Gracz_${socket.id.substring(0, 4)}`,
      color: `hsl(${Math.random() * 360}, 80%, 60%)`,
      isDead: false
    };

    socket.emit('init', socket.id);

    socket.on('join', (name) => {
        if (gameState.players[socket.id] && name) {
            // Ogranicz do 12 znaków na serwerze by uniknąć glitchy
            gameState.players[socket.id].name = name.substring(0, 12);
        }
    });

    socket.on('disconnect', () => {
        console.log('Player disconnected:', socket.id);
        delete gameState.players[socket.id];
    });

    socket.on('input', (data) => {
      const player = gameState.players[socket.id];
      if (!player || player.isDead) return;
      player.input = data;
    });

    socket.on('shoot', () => {
      const player = gameState.players[socket.id];
      if (!player || player.isDead) return;

      // Spadek wydajności w rate-limit można dodać, tutaj prosto:
      gameState.bullets.push({
        id: Math.random().toString(36).substr(2, 9),
        playerId: socket.id,
        x: player.x + Math.cos(player.angle) * 35,
        y: player.y + Math.sin(player.angle) * 35,
        angle: player.angle,
        speed: 12,
        life: 60 // Bullet life in frames (approx 1 second)
      });
    });
  });

  // Main server game loop (60 fps)
  setInterval(() => {
    // Math and collision logic for players
    for (const [id, player] of Object.entries(gameState.players)) {
      if (player.isDead || !player.input) continue;

      const data = player.input;
      const speed = 4;
      const rotSpeed = 0.025; // zredukowano z 0.05
      
      const oldX = player.x;
      const oldY = player.y;

      if (data.joystickAngle !== null && data.joystickAngle !== undefined) {
        player.angle = data.joystickAngle;
        player.x += Math.cos(player.angle) * speed;
        player.y += Math.sin(player.angle) * speed;
      } else {
        if (data.left) player.angle -= rotSpeed;
        if (data.right) player.angle += rotSpeed;
        if (data.up) {
          player.x += Math.cos(player.angle) * speed;
          player.y += Math.sin(player.angle) * speed;
        }
        if (data.down) {
          player.x -= Math.cos(player.angle) * speed;
          player.y -= Math.sin(player.angle) * speed;
        }
      }

      // Check wall collisions (tank radius ~18)
      for (const w of gameState.walls) {
        if (rectIntersect(player.x, player.y, 18, w.x, w.y, w.width, w.height)) {
          player.x = oldX;
          player.y = oldY;
          break;
        }
      }

      // Keep inside bounds
      player.x = Math.max(20, Math.min(GAME_WIDTH - 20, player.x));
      player.y = Math.max(20, Math.min(GAME_HEIGHT - 20, player.y));
    }

    // Math and collision logic for bullets
    for (let i = gameState.bullets.length - 1; i >= 0; i--) {
      const b = gameState.bullets[i];
      b.x += Math.cos(b.angle) * b.speed;
      b.y += Math.sin(b.angle) * b.speed;
      b.life--;

      // Check boundary bounds to kill bullet faster
      if (b.x < 0 || b.x > GAME_WIDTH || b.y < 0 || b.y > GAME_HEIGHT) {
        b.life = 0;
      }

      // Check bullet collision with walls
      for (const w of gameState.walls) {
        if (b.x >= w.x && b.x <= w.x + w.width && b.y >= w.y && b.y <= w.y + w.height) {
          b.life = 0;
          break;
        }
      }

      // Check bullet collision with players
      let hit = false;
      for (const [id, p] of Object.entries(gameState.players)) {
        if (id === b.playerId || p.isDead) continue;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        
        // 25 pixels collision radius for simple tanks
        if (dist < 25) { 
          p.hp -= 34; // 3 shots to kill
          
          if (p.hp <= 0 && !p.isDead) {
            p.hp = 0;
            p.isDead = true;
            io.emit('kill', { killer: b.playerId, victim: id });
            
            // Respawn po 3 sekundach
            setTimeout(() => {
              if (gameState.players[id]) {
                gameState.players[id].hp = 100;
                gameState.players[id].isDead = false;
                gameState.players[id].x = Math.random() * (GAME_WIDTH - 100) + 50;
                gameState.players[id].y = Math.random() * (GAME_HEIGHT - 100) + 50;
              }
            }, 3000);
          }
          hit = true;
          break;
        }
      }

      if (b.life <= 0 || hit) {
        gameState.bullets.splice(i, 1);
      }
    }

    io.emit('state', gameState);
  }, 1000 / 60);

  const port = process.env.PORT || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Serwer wystartował na: http://localhost:${port}`);
    console.log(`(oraz w sieci LAN pod adresem IP tego komputera)`);
  });
}

startServer();
