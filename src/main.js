import { initInput, keys, isShooting } from './input.js';
import { render } from './renderer.js';

let socket;
let myId = null;
let state = { players: {}, bullets: [] };
let isPlaying = false;

const loginPanel = document.getElementById('login-panel');
const playerNameInput = document.getElementById('player-name');
const joinBtn = document.getElementById('join-btn');
const hud = document.getElementById('hud');
const hpBar = document.getElementById('hp-bar');
const hpText = document.getElementById('hp-text');
const title = document.querySelector('.glow-text');

let pName = '';

joinBtn.addEventListener('click', () => {
    if (playerNameInput) pName = playerNameInput.value.trim();
    loginPanel.style.opacity = '0';
    if(title) title.style.opacity = '0';
    setTimeout(() => {
        loginPanel.style.display = 'none';
        if(title) title.style.display = 'none';
        hud.style.display = 'block';
        
        if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
            const mobileControls = document.getElementById('mobile-controls');
            if (mobileControls) mobileControls.style.display = 'flex';
        }
        
        startConnection();
    }, 300);
});

function startConnection() {
    // Socket.io auto-connects to the server serving the page
    socket = io();

    socket.on('init', (id) => {
        myId = id;
        isPlaying = true;
        initInput();
        socket.emit('join', pName);
        requestAnimationFrame(gameLoop);
    });

    socket.on('state', (newState) => {
        state = newState;
        
        // Update HUD for current player
        if (myId && state.players[myId]) {
            const me = state.players[myId];
            hpBar.style.width = `${me.hp}%`;
            
            if (me.hp > 50) hpBar.style.backgroundColor = '#0f0';
            else if (me.hp > 25) hpBar.style.backgroundColor = '#ff0';
            else hpBar.style.backgroundColor = '#f00';
            
            hpText.innerText = me.isDead ? 'RESPAWN...' : `HP: ${me.hp}`;
        }
    });
}

// Ograniczenie strzelania, by nie wysyłać tysiąca zapytań
let lastShootTime = 0;

function gameLoop() {
    if (!isPlaying) return;

    socket.emit('input', keys);

    if (isShooting) {
        const now = Date.now();
        if (now - lastShootTime > 300) { // Szybkość strzelania 300ms
            socket.emit('shoot');
            lastShootTime = now;
        }
    }

    render(state, myId);
    requestAnimationFrame(gameLoop);
}
