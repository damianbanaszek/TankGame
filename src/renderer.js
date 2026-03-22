const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

export function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const GRID_SIZE = 50;

function drawGrid(xOffset, yOffset) {
    ctx.strokeStyle = '#111';
    ctx.lineWidth = 1;
    
    const startX = (xOffset % GRID_SIZE) - GRID_SIZE;
    const startY = (yOffset % GRID_SIZE) - GRID_SIZE;

    ctx.beginPath();
    for (let x = startX; x < canvas.width; x += GRID_SIZE) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
    }
    for (let y = startY; y < canvas.height; y += GRID_SIZE) {
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();
}

export function render(state, myId) {
    // Clear screen
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const me = state.players[myId];
    if (!me) return;

    // Definiujemy kamerę nakierowaną na nasz czołg. Zmienna offset.
    const cx = canvas.width / 2 - me.x;
    const cy = canvas.height / 2 - me.y;

    // Rysowanie "podłogi"
    drawGrid(cx, cy);

    ctx.save();
    ctx.translate(cx, cy);

    // Rysowanie granic fizycznych mapy
    ctx.strokeStyle = '#333';
    ctx.lineWidth = 5;
    ctx.strokeRect(0, 0, 1200, 800);

    // Rysowanie ścian/przeszkód
    ctx.fillStyle = '#1a1a1a';
    ctx.strokeStyle = '#055';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 5;
    ctx.shadowColor = '#0ff';
    if (state.walls) {
        for (const w of state.walls) {
            ctx.fillRect(w.x, w.y, w.width, w.height);
            ctx.strokeRect(w.x, w.y, w.width, w.height);
        }
    }
    // Przywracamy poświatę z powrotem na domyślnie 0
    ctx.shadowBlur = 0;

    // Rysowanie pocisków
    for (const b of state.bullets) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.angle);
        
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#0ff';
        ctx.fillStyle = '#fff';
        ctx.fillRect(-5, -2, 10, 4);
        
        ctx.restore();
    }

    // Rysowanie czołgów wszystkich aktualnych graczy
    for (const id in state.players) {
        const p = state.players[id];
        if (p.isDead) continue;

        ctx.save();
        ctx.translate(p.x, p.y);

        // Nick gracza
        ctx.fillStyle = '#fff';
        ctx.font = '12px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(p.name, 0, -35);

        // Pasek HP nad głową
        ctx.fillStyle = '#555';
        ctx.fillRect(-20, -25, 40, 5);
        ctx.fillStyle = p.hp > 50 ? '#0f0' : p.hp > 25 ? '#ff0' : '#f00';
        ctx.fillRect(-20, -25, 40 * (p.hp / 100), 5);

        ctx.rotate(p.angle);

        // Efekty świetlne zależące od tego czy ktoś żyje
        ctx.shadowBlur = p.hp < 100 && p.hp > 0 ? 15 : 20;
        ctx.shadowColor = p.color;

        // Kadłub
        ctx.fillStyle = '#111';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.fillRect(-15, -15, 30, 30);
        ctx.strokeRect(-15, -15, 30, 30);

        // Działo
        ctx.fillStyle = p.color;
        ctx.shadowBlur = 0; // brak poswiaty na dziale zeby ladniej wygladalo
        ctx.fillRect(0, -4, 25, 8);

        ctx.restore();
    }

    ctx.restore();
}
