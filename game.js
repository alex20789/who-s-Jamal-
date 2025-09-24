/* game.js */

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 900;
canvas.height = 500;

let score = 0;
let highscore = Number(localStorage.getItem('jamals_highscore') || 0);
let health = 3;
let level = 1;
let running = false;
let paused = false;

const player = {
    x: 100,
    y: 400,
    w: 40,
    h: 60,
    vy: 0,
    onGround: true,
    color: '#8bd3dd'
};

const gravity = 0.9;
const speed = 4;
const jumpStrength = -14;
const dashSpeed = 8;

const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true; if(e.code === 'KeyP') paused = !paused; });
window.addEventListener('keyup', e => { keys[e.code] = false; });

// Obstacles / Enemies / Collectibles
let obstacles = [];
let collectibles = [];

function spawnObstacle() {
    const h = 20 + Math.random()*50;
    obstacles.push({x: canvas.width+50, y: canvas.height-h-40, w: 30, h: h, color: '#d90429'});
}
function spawnCollectible() {
    collectibles.push({x: canvas.width+50, y: canvas.height-100-Math.random()*150, r: 10, color: '#ffd166'});
}

// Levels configuration
const levelConfigs = [
    {spawnRate:120, collectibleRate:80},
    {spawnRate:100, collectibleRate:70},
    {spawnRate:90, collectibleRate:60},
    {spawnRate:80, collectibleRate:50},
    {spawnRate:70, collectibleRate:40},
    {spawnRate:60, collectibleRate:35}
];

let tick = 0;

function resetGame() {
    obstacles = [];
    collectibles = [];
    tick = 0;
    score = 0;
    health = 3;
    level = 1;
    running = true;
    paused = false;
    player.x = 100;
    player.y = 400;
    player.vy = 0;
    document.getElementById('score').textContent = score;
    document.getElementById('health').textContent = health;
    document.getElementById('level').textContent = level;
}
document.getElementById('startBtn').addEventListener('click', resetGame);

function update() {
    if(!running || paused) return;
    tick++;

    // Level up
    if(score > level*100){ level++; document.getElementById('level').textContent = level; }

    // Spawn
    if(tick % levelConfigs[Math.min(level-1, levelConfigs.length-1)].spawnRate === 0) spawnObstacle();
    if(tick % levelConfigs[Math.min(level-1, levelConfigs.length-1)].collectibleRate === 0) spawnCollectible();

    // Player movement
    if((keys['ArrowUp']||keys['Space']||keys['KeyZ']) && player.onGround){ player.vy = jumpStrength; player.onGround=false; }
    if(keys['ArrowLeft']) player.x = Math.max(0, player.x - speed);
    if(keys['ArrowRight']) player.x = Math.min(canvas.width - player.w, player.x + speed);
    if(keys['ShiftLeft'] || keys['KeyX']) player.x += dashSpeed;

    // Gravity
    player.vy += gravity;
    player.y += player.vy;
    if(player.y + player.h >= canvas.height - 40){ player.y = canvas.height - 40 - player.h; player.vy = 0; player.onGround = true; }

    // Obstacles movement & collision
    for(let i=obstacles.length-1;i>=0;i--){
        obstacles[i].x -= speed;
        if(rectIntersect(player, obstacles[i])){
            health--;
            obstacles.splice(i,1);
            document.getElementById('health').textContent = health;
            if(health <= 0){ running=false; updateHighscore(); }
        } else if(obstacles[i].x + obstacles[i].w < 0) obstacles.splice(i,1);
    }

    // Collectibles
    for(let i=collectibles.length-1;i>=0;i--){
        collectibles[i].x -= speed;
        if(circleRectCollide(collectibles[i], player)){ score += 10; collectibles.splice(i,1); document.getElementById('score').textContent = score; }
        else if(collectibles[i].x < 0) collectibles.splice(i,1);
    }
}

function rectIntersect(a,b){
    return a.x < b.x+b.w && a.x+a.w > b.x && a.y < b.y+b.h && a.y+a.h > b.y;
}
function circleRectCollide(c,r){
    const distX = Math.abs(c.x - r.x-r.w/2);
    const distY = Math.abs(c.y - r.y-r.h/2);
    if(distX > (r.w/2 + c.r)) return false;
    if(distY > (r.h/2 + c.r)) return false;
    if(distX <= (r.w/2)) return true;
    if(distY <= (r.h/2)) return true;
    const dx = distX - r.w/2; const dy = distY - r.h/2;
    return (dx*dx+dy*dy <= c.r*c.r);
}

function updateHighscore(){
    if(score>highscore){ highscore=score; localStorage.setItem('jamals_highscore', highscore); document.getElementById('highscore').textContent = highscore; }
}

function render(){
    ctx.clearRect(0,0,canvas.width,canvas.height);

    // Ground
    ctx.fillStyle = '#08101a';
    ctx.fillRect(0, canvas.height-40, canvas.width, 40);

    // Player
    ctx.fillStyle = player.color;
    ctx.fillRect(player.x, player.y, player.w, player.h);

    // Obstacles
    obstacles.forEach(o => { ctx.fillStyle = o.color; ctx.fillRect(o.x,o.y,o.w,o.h); });

    // Collectibles
    collectibles.forEach(c => { ctx.fillStyle = c.color; ctx.beginPath(); ctx.arc(c.x,c.y,c.r,0,Math.PI*2); ctx.fill(); });

    // Game over overlay
    if(!running){
        ctx.fillStyle='rgba(0,0,0,0.6)'; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle='#fff'; ctx.font='28px Arial'; ctx.textAlign='center'; ctx.fillText('Game Over - Press Start', canvas.width/2, canvas.height/2);
        ctx.font='18px Arial'; ctx.fillText('Score: '+score, canvas.width/2, canvas.height/2 + 30);
    }

    if(paused){
        ctx.fillStyle='rgba(0,0,0,0.5)'; ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.fillStyle='#fff'; ctx.font='36px Arial'; ctx.textAlign='center'; ctx.fillText('PAUSED', canvas.width/2, canvas.height/2);
    }
}

function loop(){
    update();
    render();
    requestAnimationFrame(loop);
}

loop();
