const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

// ドームの中心と半径
const cx = canvas.width / 2;
const cy = canvas.height / 2;
const r = Math.min(canvas.width, canvas.height) * 0.45;

// 重力の向き（最初は下向き）
let gx = 0;
let gy = 1;
let pileAngle = Math.PI / 2; // 雪がたまっている方向
let last = null; // 1つ前の加速度

// 雪を作る
const snow = [];
for (let i = 0; i < 500; i++) {
  const a = Math.random() * Math.PI * 2;
  const d = Math.sqrt(Math.random()) * (r - 5);
  snow.push({
    x: cx + Math.cos(a) * d,
    y: cy + Math.sin(a) * d,
    vx: 0,
    vy: 0,
    size: 1.5 + Math.random() * 2
  });
}

// 傾き
function tilt(e) {
  if (e.beta === null || e.gamma === null) return;
  const beta = e.beta * Math.PI / 180;
  const gamma = e.gamma * Math.PI / 180;
  gx = Math.cos(beta) * Math.sin(gamma);
  gy = Math.sin(beta);
}

// 振ったら雪を舞い上げる
function shake(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x === null) return;
  if (last) {
    const diff = Math.abs(a.x - last.x) + Math.abs(a.y - last.y) + Math.abs(a.z - last.z);
    if (diff > 6) {
      const power = Math.min(diff, 30) / 3;
      for (const s of snow) {
        s.vx += (Math.random() - 0.5) * power;
        s.vy += (Math.random() - 0.65) * power;
      }
    }
  }
  last = { x: a.x, y: a.y, z: a.z };
}

window.addEventListener('deviceorientation', tilt);
window.addEventListener('devicemotion', shake);

// iPhoneは画面をタップしたときにしかセンサーの許可を出せない
canvas.addEventListener('click', function () {
  if (window.DeviceMotionEvent && DeviceMotionEvent.requestPermission) {
    DeviceMotionEvent.requestPermission().catch(console.log);
  }
  if (window.DeviceOrientationEvent && DeviceOrientationEvent.requestPermission) {
    DeviceOrientationEvent.requestPermission().catch(console.log);
  }
});

function update() {
  // 傾けたら、下にある雪を重力の向きに回す
  let turn = 0;
  if (Math.hypot(gx, gy) > 0.25) {
    const diff = Math.atan2(gy, gx) - pileAngle;
    turn = Math.atan2(Math.sin(diff), Math.cos(diff)) * 0.025;
    pileAngle += turn;
  }

  const used = {}; // 雪がある場所を記録する
  for (const s of snow) {
    let dx = s.x - cx;
    let dy = s.y - cy;
    if (Math.hypot(dx, dy) > r * 0.5) {
      s.x = cx + dx * Math.cos(turn) - dy * Math.sin(turn);
      s.y = cy + dx * Math.sin(turn) + dy * Math.cos(turn);
    }

    s.vx = (s.vx + gx * 0.035 + (Math.random() - 0.5) * 0.02) * 0.965;
    s.vy = (s.vy + gy * 0.035) * 0.965;
    s.x += s.vx;
    s.y += s.vy;

    // 雪が重なったら少しずらして積もらせる
    const key = Math.floor(s.x / 5) + ',' + Math.floor(s.y / 5);
    if (used[key]) {
      s.x += (Math.random() - 0.5) * 1.6 - gx * 0.5;
      s.y += (Math.random() - 0.5) * 0.6 - gy * 0.5;
      s.vx *= 0.8;
      s.vy *= 0.8;
    }
    used[key] = true;

    // ドームの外に出ないようにする
    dx = s.x - cx;
    dy = s.y - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > r - 4) {
      s.x = cx + dx / dist * (r - 4);
      s.y = cy + dy / dist * (r - 4);
      s.vx *= 0.5;
      s.vy *= 0.5;
    }
  }
}

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // ドーム
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = '#246';
  ctx.fill();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 2;
  ctx.stroke();

  // 雪
  ctx.fillStyle = '#fff';
  for (const s of snow) {
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}
loop();
