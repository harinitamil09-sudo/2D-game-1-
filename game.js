const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const speedEl = document.getElementById("speed");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayText = document.getElementById("overlayText");
const startButton = document.getElementById("startButton");

const W = canvas.width;
const H = canvas.height;
const bridge = { left: 190, right: 770 };
let keys = {};
let state = "menu";
let score = 0;
let best = Number(localStorage.getItem("bridgeRacerBest") || 0);
let distance = 0;
let speed = 5.2;
let shake = 0;
let lastTime = 0;
let spawnTimer = 0;
let coinTimer = 0;
let objects = [];

const player = { x: W / 2, y: H - 130, width: 64, height: 118, lean: 0 };

bestEl.textContent = pad(best);

function pad(value) {
  return Math.floor(value).toString().padStart(5, "0");
}

function resetGame() {
  score = 0;
  distance = 0;
  speed = 5.2;
  shake = 0;
  spawnTimer = 0.6;
  coinTimer = 0.9;
  objects = [];
  player.x = W / 2;
  player.lean = 0;
  state = "playing";
  overlay.classList.add("hidden");
  lastTime = performance.now();
}

function endGame() {
  state = "gameover";
  shake = 14;
  best = Math.max(best, Math.floor(score));
  localStorage.setItem("bridgeRacerBest", best);
  bestEl.textContent = pad(best);
  overlayTitle.textContent = "RACE OVER";
  overlayText.textContent = `You scored ${pad(score)} points. Hit the bridge again!`;
  startButton.innerHTML = "RACE AGAIN <span>→</span>";
  overlay.classList.remove("hidden");
}

startButton.addEventListener("click", () => {
  resetGame();
});

window.addEventListener("keydown", (event) => {
  keys[event.key.toLowerCase()] = true;
  if ((event.key === "Enter" || event.key === " ") && state !== "playing") {
    event.preventDefault();
    resetGame();
  }
});

window.addEventListener("keyup", (event) => {
  keys[event.key.toLowerCase()] = false;
});

function bindHold(buttonId, key) {
  const button = document.getElementById(buttonId);
  const set = (value) => {
    keys[key] = value;
  };
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    set(true);
  });
  button.addEventListener("pointerup", () => set(false));
  button.addEventListener("pointercancel", () => set(false));
}

bindHold("leftButton", "arrowleft");
bindHold("rightButton", "arrowright");

function spawnTraffic() {
  const lanes = [270, 390, 510, 630];
  const lane = lanes[Math.floor(Math.random() * lanes.length)];
  const colors = ["#ff4ba6", "#ffe66d", "#4ee8a8", "#7f70ff"];
  objects.push({
    type: "traffic",
    x: lane,
    y: -140,
    width: 58,
    height: 112,
    color: colors[Math.floor(Math.random() * colors.length)],
    speedOffset: Math.random() * 1.2
  });
}

function spawnCoin() {
  objects.push({
    type: "coin",
    x: 270 + Math.random() * 360,
    y: -50,
    width: 32,
    height: 32,
    spin: Math.random() * Math.PI * 2
  });
}

function rectsOverlap(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.width + b.width &&
         Math.abs(a.y - b.y) * 2 < a.height + b.height;
}

function update(dt) {
  if (state !== "playing") return;

  const move = ((keys.arrowright || keys.d) ? 1 : 0) - ((keys.arrowleft || keys.a) ? 1 : 0);
  player.x += move * 390 * dt;
  player.x = Math.max(bridge.left + 42, Math.min(bridge.right - 42, player.x));
  player.lean += ((move * 0.18) - player.lean) * Math.min(1, dt * 9);

  speed = Math.min(10.5, speed + dt * 0.09);
  distance += speed * dt * 28;
  score += speed * dt * 9;

  spawnTimer -= dt;
  coinTimer -= dt;
  if (spawnTimer <= 0) {
    spawnTraffic();
    spawnTimer = Math.max(0.48, 1.05 - speed * 0.045) + Math.random() * 0.35;
  }
  if (coinTimer <= 0) {
    spawnCoin();
    coinTimer = 1.4 + Math.random() * 1.5;
  }

  for (const object of objects) {
    object.y += (speed + (object.speedOffset || 0)) * 58 * dt;
    if (object.type === "coin") object.spin += dt * 5;
  }

  for (let i = objects.length - 1; i >= 0; i--) {
    const object = objects[i];
    if (object.y > H + 150) {
      objects.splice(i, 1);
      continue;
    }
    if (rectsOverlap(player, object)) {
      if (object.type === "coin") {
        score += 250;
        objects.splice(i, 1);
      } else {
        endGame();
        break;
      }
    }
  }

  shake *= 0.88;
  scoreEl.textContent = pad(score);
  speedEl.textContent = Math.round(120 + (speed - 5.2) * 18);
}

function drawBackground() {
  ctx.fillStyle = "#090d28";
  ctx.fillRect(0, 0, W, H);

  const horizon = 90;
  ctx.fillStyle = "#11174a";
  ctx.fillRect(0, horizon, W, H - horizon);

  ctx.strokeStyle = "rgba(66,232,255,.12)";
  ctx.lineWidth = 1;
  for (let y = horizon; y < H; y += 62) {
    const wave = (y + distance * 1.8) % 62;
    ctx.beginPath();
    ctx.moveTo(0, y + wave - 62);
    ctx.lineTo(W, y + wave - 62);
    ctx.stroke();
  }

  ctx.fillStyle = "#07112b";
  ctx.fillRect(0, horizon, bridge.left - 2, H - horizon);
  ctx.fillRect(bridge.right + 2, horizon, W - bridge.right - 2, H - horizon);

  ctx.fillStyle = "#151a3d";
  ctx.fillRect(bridge.left - 12, horizon, 24, H - horizon);
  ctx.fillRect(bridge.right - 12, horizon, 24, H - horizon);

  ctx.fillStyle = "#20284f";
  ctx.fillRect(bridge.left, horizon, bridge.right - bridge.left, H - horizon);

  ctx.strokeStyle = "rgba(255,255,255,.13)";
  ctx.lineWidth = 3;
  ctx.setLineDash([26, 38]);
  ctx.lineDashOffset = -distance;
  for (const laneX of [330, 450, 570, 690]) {
    ctx.beginPath();
    ctx.moveTo(laneX, horizon);
    ctx.lineTo(laneX, H);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  ctx.strokeStyle = "rgba(66,232,255,.7)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(bridge.left + 6, horizon);
  ctx.lineTo(bridge.left + 6, H);
  ctx.moveTo(bridge.right - 6, horizon);
  ctx.lineTo(bridge.right - 6, H);
  ctx.stroke();

  drawBridgeDetails();
}

function drawBridgeDetails() {
  const spacing = 120;
  const offset = distance % spacing;
  ctx.fillStyle = "#ff4ba6";
  for (let y = 20 - offset; y < H; y += spacing) {
    ctx.fillRect(bridge.left - 30, y, 13, 5);
    ctx.fillRect(bridge.right + 17, y, 13, 5);
  }

  ctx.fillStyle = "#0d1638";
  for (let x = 20; x < bridge.left - 20; x += 80) {
    ctx.fillRect(x, 108 + (distance * .35 % 120), 45, 10);
  }
  for (let x = bridge.right + 25; x < W - 20; x += 80) {
    ctx.fillRect(x, 108 + (distance * .35 % 120), 45, 10);
  }
}

function drawPlayer() {
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.lean);

  ctx.shadowColor = "rgba(66,232,255,.65)";
  ctx.shadowBlur = 24;
  ctx.fillStyle = "#42e8ff";
  ctx.beginPath();
  ctx.moveTo(-28, 45);
  ctx.lineTo(-21, -34);
  ctx.quadraticCurveTo(0, -58, 21, -34);
  ctx.lineTo(28, 45);
  ctx.quadraticCurveTo(0, 62, -28, 45);
  ctx.fill();

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#101536";
  ctx.beginPath();
  ctx.moveTo(-18, 20);
  ctx.lineTo(-11, -30);
  ctx.lineTo(11, -30);
  ctx.lineTo(18, 20);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#ff4ba6";
  ctx.fillRect(-23, 27, 46, 8);
  ctx.fillStyle = "#ffe66d";
  ctx.fillRect(-14, 36, 28, 5);
  ctx.fillStyle = "#dffcff";
  ctx.fillRect(-8, -27, 16, 24);

  ctx.fillStyle = "#ff315f";
  ctx.fillRect(-23, 49, 15, 6);
  ctx.fillRect(8, 49, 15, 6);
  ctx.restore();
}

function drawTraffic(object) {
  ctx.save();
  ctx.translate(object.x, object.y);
  ctx.shadowColor = object.color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = object.color;
  ctx.beginPath();
  ctx.moveTo(-24, 48);
  ctx.lineTo(-29, -28);
  ctx.quadraticCurveTo(0, -52, 29, -28);
  ctx.lineTo(24, 48);
  ctx.quadraticCurveTo(0, 58, -24, 48);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#171a3a";
  ctx.fillRect(-17, -22, 34, 34);
  ctx.fillStyle = "#bfeaff";
  ctx.fillRect(-12, -16, 24, 18);
  ctx.fillStyle = "#ff315f";
  ctx.fillRect(-20, 40, 12, 5);
  ctx.fillRect(8, 40, 12, 5);
  ctx.restore();
}

function drawCoin(object) {
  ctx.save();
  ctx.translate(object.x, object.y);
  const width = 16 * (0.35 + Math.abs(Math.cos(object.spin)) * 0.65);
  ctx.shadowColor = "#ffe66d";
  ctx.shadowBlur = 16;
  ctx.fillStyle = "#ffe66d";
  ctx.beginPath();
  ctx.ellipse(0, 0, width, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#ffb32c";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function render() {
  ctx.save();
  if (shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawBackground();
  for (const object of objects) {
    if (object.type === "traffic") drawTraffic(object);
    else drawCoin(object);
  }
  drawPlayer();
  ctx.restore();
}

function loop(time) {
  const dt = Math.min(0.033, (time - lastTime) / 1000 || 0);
  lastTime = time;
  update(dt);
  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
