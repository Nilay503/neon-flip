const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const uiLayer = document.getElementById("ui-layer");
const scoreBox = document.getElementById("submit-score-box");
const title = document.getElementById("title");
const subtitle = document.getElementById("subtitle");
const modeSelector = document.getElementById("mode-selector");

let frames = 0;
let score = 0;
let gameState = "START"; 
let obstacles = [];

let currentMode = "NORMAL";
let baseSpeed = 5;
let currentSpeed = 5;
let baseSpawnRate = 90;

function setMode(mode) {
    currentMode = mode;
    document.querySelectorAll('.mode-btn').forEach(btn => btn.classList.remove('active'));
    document.getElementById(`btn-${mode.toLowerCase()}`).classList.add('active');

    if (mode === "EASY") { baseSpeed = 3.5; baseSpawnRate = 120; player.gravityBase = 0.4; }
    if (mode === "NORMAL") { baseSpeed = 5; baseSpawnRate = 90; player.gravityBase = 0.6; }
    if (mode === "HARD") { baseSpeed = 7; baseSpawnRate = 70; player.gravityBase = 0.8; }
}

const player = {
    x: 100, y: 200, size: 30, velocity: 0, gravityBase: 0.6, gravity: 0.6,
    draw() {
        ctx.fillStyle = "#ff007f";
        ctx.shadowBlur = 15; ctx.shadowColor = "#ff007f";
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.shadowBlur = 0;
    },
    update() {
        this.velocity += this.gravity;
        this.y += this.velocity;
        if (this.y + this.size >= canvas.height) { this.y = canvas.height - this.size; this.velocity = 0; }
        if (this.y <= 0) { this.y = 0; this.velocity = 0; }
    },
    flip() { this.gravity = -this.gravity; }
};

function resetGame() {
    player.y = 200; player.velocity = 0; player.gravity = Math.abs(player.gravityBase);
    currentSpeed = baseSpeed; obstacles = []; score = 0; frames = 0;
    gameState = "PLAYING";
    uiLayer.style.display = "none";
    modeSelector.style.display = "none"; 
}

function gameOver() {
    gameState = "GAMEOVER";
    uiLayer.style.display = "block";
    title.innerText = "GAME OVER";
    subtitle.innerText = `Final Score: ${score}`;
    scoreBox.style.display = "block"; 
    fetchLeaderboard(); 
}

function handleObstacles() {
    let currentSpawnRate = Math.max(40, Math.floor(baseSpawnRate * (baseSpeed / currentSpeed)));

    if (frames % currentSpawnRate === 0) { 
        let typeRand = Math.random();
        let h = Math.random() * 100 + 50;
        let isTop = Math.random() > 0.5;

        if (typeRand < 0.5) {
            obstacles.push({ x: canvas.width, y: isTop ? 0 : canvas.height - h, w: 40, h: h, dy: 0, color: "#66fcf1" });
        } else if (typeRand < 0.8) {
            let yPos = Math.random() * (canvas.height - h - 40) + 20;
            obstacles.push({ x: canvas.width, y: yPos, w: 40, h: h, dy: 0, color: "#45a29e" });
        } else {
            obstacles.push({ x: canvas.width, y: canvas.height / 2, w: 30, h: 80, dy: 2 * (isTop ? 1 : -1), color: "#ff00ff" });
        }
    }

    for (let i = 0; i < obstacles.length; i++) {
        let obs = obstacles[i];
        obs.x -= currentSpeed; 
        
        if (obs.dy !== 0) {
            obs.y += obs.dy;
            if (obs.y <= 0 || obs.y + obs.h >= canvas.height) obs.dy *= -1; 
        }
        
        ctx.fillStyle = obs.color;
        ctx.shadowBlur = 10; ctx.shadowColor = obs.color;
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.shadowBlur = 0;
        
        if (player.x < obs.x + obs.w && player.x + player.size > obs.x &&
            player.y < obs.y + obs.h && player.y + player.size > obs.y) {
            gameOver();
        }
        
        if (obs.x + obs.w < 0) { 
            obstacles.shift(); score++; i--; currentSpeed += 0.15; 
        }
    }
}

function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (gameState === "PLAYING") {
        player.update();
        handleObstacles();
        frames++;
        
        ctx.fillStyle = "white"; ctx.font = "30px Courier New"; 
        ctx.fillText(`Score: ${score}`, 20, 40);
        ctx.font = "16px Courier New"; ctx.fillStyle = "#45a29e";
        ctx.fillText(`Speed: ${(currentSpeed / baseSpeed).toFixed(2)}x`, 20, 65);
    }
    player.draw();
    if (gameState !== "GAMEOVER") requestAnimationFrame(gameLoop);
}

// --- Input Handling ---

// Protect UI elements from triggering game jumps
const uiElements = document.querySelectorAll('button, input');
uiElements.forEach(el => {
    el.addEventListener('mousedown', e => e.stopPropagation());
    el.addEventListener('touchstart', e => e.stopPropagation(), {passive: false});
});

function handleInput(e) {
    if (e.type === "keydown" && e.code !== "Space") return; 
    if (e.type === "touchstart" && e.target === canvas) e.preventDefault(); 

    if (gameState === "START") { resetGame(); gameLoop(); }
    else if (gameState === "PLAYING") player.flip();
}

window.addEventListener("keydown", handleInput);
window.addEventListener("mousedown", handleInput);
window.addEventListener("touchstart", handleInput, {passive: false});

// --- API Functions ---
async function fetchLeaderboard() {
    try {
        const res = await fetch('/api/leaderboard');
        const data = await res.json();
        const list = document.getElementById("score-list");
        list.innerHTML = data.map(s => `<li><span>${s.name}</span><span>${s.score}</span></li>`).join('');
    } catch (err) {
        console.error("Failed to fetch leaderboard", err);
    }
}

async function submitScore() {
    const name = document.getElementById("player-name").value || "Anon";
    await fetch('/api/submit', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: name, score: score})
    });
    
    scoreBox.style.display = "none";
    subtitle.innerText = "Score Saved! Tap or Press SPACE to Restart";
    modeSelector.style.display = "block"; 
    fetchLeaderboard(); 
    
    setTimeout(() => {
        window.addEventListener("keydown", restartHandler);
        window.addEventListener("mousedown", restartHandler);
        window.addEventListener("touchstart", restartHandler, {passive: false});
    }, 500);
}

function restartHandler(e) {
    if (e.type === "keydown" && e.code !== "Space") return;
    if (e.target.tagName === 'BUTTON' || e.target.tagName === 'INPUT') return;

    if (scoreBox.style.display === "none") {
        window.removeEventListener("keydown", restartHandler);
        window.removeEventListener("mousedown", restartHandler);
        window.removeEventListener("touchstart", restartHandler);
        resetGame();
        gameLoop();
    }
}

setMode("NORMAL");
fetchLeaderboard();