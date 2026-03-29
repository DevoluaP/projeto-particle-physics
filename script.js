const canvas = document.getElementById("c");
const ctx = canvas.getContext("2d");
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;

let W = canvas.width, H = canvas.height;

let gravity = 0.05,
  connDist = 120,
  speed = 1,
  friction = 0.98;

let mode = "network", colorMode = "cyan";
let mouse = { x: W / 2, y: H / 2, active: false, type: "repel", strength: 120 };
let particles = [];
let frameCount = 0, lastTime = performance.now(), fps = 0;

let globalTime = 0;

const colors = {
  cyan: (a) => `rgba(0,210,210,${a})`,
  fire: (a) => `rgba(255,${Math.floor(100 + Math.random() * 100)},20,${a})`,
  aurora: (a) => {
    const h = Math.floor(120 + Math.random() * 180);
    return `hsla(${h},80%,60%,${a})`;
  },
  gold: (a) => `rgba(255,${Math.floor(180 + Math.random() * 50)},0,${a})`,
};

const trailColors = {
  cyan: (a) => `rgba(0,180,180,${a})`,
  fire: (a) => `rgba(255,80,0,${a})`,
  aurora: (a) => `rgba(120,255,180,${a})`,
  gold: (a) => `rgba(255,200,0,${a})`,
};

class Particle {
  constructor(x, y) {
    this.x = x ?? Math.random() * W;
    this.y = y ?? Math.random() * H;
    this.vx = (Math.random() - 0.5) * 2 * speed;
    this.vy = (Math.random() - 0.5) * 2 * speed;
    this.r = Math.random() * 2.5 + 0.8;
    this.mass = this.r * 0.5;
    this.trail = [];
    this.life = 1;
    this.hue = Math.random() * 60;
    this.orbitAngle = Math.random() * Math.PI * 2;
    this.orbitR = 50 + Math.random() * 200;
    this.orbitSpeed = (Math.random() - 0.5) * 0.03;
  }

  update() {
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 8) this.trail.shift();

    if (mode === "network" || mode === "explode") {
      this.vy += gravity;
      this.vx *= friction;
      this.vy *= friction;
    } else if (mode === "orbit") {
      this.orbitAngle += this.orbitSpeed * speed;
      const tx = W / 2 + Math.cos(this.orbitAngle) * this.orbitR;
      const ty = H / 2 + Math.sin(this.orbitAngle) * this.orbitR;
      this.vx += (tx - this.x) * 0.004;
      this.vy += (ty - this.y) * 0.004;
      this.vy += gravity * 0.1;
      this.vx *= 0.98;
      this.vy *= 0.98;
    } else if (mode === "vortex") {
      const dx = this.x - W / 2, dy = this.y - H / 2;

      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      const tangX = -dy / dist, tangY = dx / dist;

      this.vx += tangX * 0.3 * speed + -(dx / dist) * 0.05;
      this.vy += tangY * 0.3 * speed + -(dy / dist) * 0.05;
      this.vx *= 0.98;
      this.vy *= 0.98;
    }

    if (mouse.active) {
      const dx = this.x - mouse.x,dy = this.y - mouse.y;

      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist < mouse.strength && dist > 0) {
        const force = ((mouse.strength - dist) / mouse.strength) * 2.5;
        const dir = mouse.type === "repel" ? 1 : -1;
        this.vx += (dx / dist) * force * dir;
        this.vy += (dy / dist) * force * dir;
      }
    }

    const spd = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    const maxSpd = 8 * speed;
    
    if (spd > maxSpd) {
      this.vx = (this.vx / spd) * maxSpd;
      this.vy = (this.vy / spd) * maxSpd;
    }

    this.x += this.vx * speed;
    this.y += this.vy * speed;

    if (this.x < this.r) {
      this.x = this.r;
      this.vx *= -0.7;
    }

    if (this.x > W - this.r) {
      this.x = W - this.r;
      this.vx *= -0.7;
    }

    if (this.y < this.r) {
      this.y = this.r;
      this.vy *= -0.7;
    }

    if (this.y > H - this.r) {
      this.y = H - this.r;
      this.vy *= -0.7;
    }
  }

  draw() {
    if (this.trail.length > 1) {
      ctx.beginPath();
      ctx.moveTo(this.trail[0].x, this.trail[0].y);
      this.trail.forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.strokeStyle = trailColors[colorMode](0.15);
      ctx.lineWidth = this.r * 0.6;
      ctx.lineCap = "round";
      ctx.stroke();
    }

    const grd = ctx.createRadialGradient(
      this.x,
      this.y,
      0,
      this.x,
      this.y,
      this.r * 4,
    );

    grd.addColorStop(0, colors[colorMode](0.4));
    grd.addColorStop(1, colors[colorMode](0));
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r * 4, 0, Math.PI * 2);
    ctx.fillStyle = grd;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = colors[colorMode](0.9);
    ctx.fill();
  }
}

function initParticles(count = 200) {
  particles = Array.from({ length: count }, () => new Particle());
}

function setCount(n) {
  document.getElementById("pcv").textContent = n;
  document.getElementById("statCount").textContent = n;
  while (particles.length < n) particles.push(new Particle());
  while (particles.length > n) particles.pop();
}

function setMode(el, m) {
  mode = m;
  document
    .querySelectorAll(".btn-row:nth-of-type(1) .ui-btn")
    .forEach((b) => b.classList.remove("active"));

  el.classList.add("active");
}

function setColor(el, c) {
  colorMode = c;
  document
    .querySelectorAll(".btn-row:nth-of-type(2) .ui-btn")
    .forEach((b) => b.classList.remove("active"));

  el.classList.add("active");
}

function burst() {
  const cx = W / 2, cy = H / 2;

  particles.forEach((p) => {
    const dx = p.x - cx,
      dy = p.y - cy,
      d = Math.sqrt(dx * dx + dy * dy) || 1;

    p.vx += (dx / d) * 20;
    p.vy += (dy / d) * 20;
  });
}

function scatter() {
  particles.forEach((p) => {
    p.vx = (Math.random() - 0.5) * 20;
    p.vy = (Math.random() - 0.5) * 20;
  });
}

function attract() {
  const cx = W / 2, cy = H / 2;
  
  particles.forEach((p) => {
    const dx = cx - p.x,
      dy = cy - p.y,
      d = Math.sqrt(dx * dx + dy * dy) || 1;

    p.vx += (dx / d) * 15;
    p.vy += (dy / d) * 15;
  });
}

function reset() {
  initParticles(+document.getElementById("countSlider").value);
}

let connCount = 0;
function drawConnections() {
  connCount = 0;
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x,
        dy = particles[i].y - particles[j].y;

      const dist = Math.sqrt(dx * dx + dy * dy);

      if (dist < connDist) {
        const alpha = (1 - dist / connDist) * 0.5;
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = trailColors[colorMode](alpha);
        ctx.lineWidth = (1 - dist / connDist) * 1.5;
        ctx.stroke();
        connCount++;
      }
    }
  }
}

function loop(ts) {
  globalTime = ts;
  frameCount++;
  
  const now = performance.now();

  if (now - lastTime >= 500) {
    fps = Math.round((frameCount / (now - lastTime)) * 1000);
    frameCount = 0;
    lastTime = now;
  }

  ctx.fillStyle = "rgba(6,6,10,0.2)";
  ctx.fillRect(0, 0, W, H);

  if (mode === "network" || mode === "vortex") drawConnections();

  particles.forEach((p) => {
    p.update();
    p.draw();
  });

  document.getElementById("statFps").textContent = fps;
  document.getElementById("statCount").textContent = particles.length;
  document.getElementById("statForces").textContent = mouse.active ? "1" : "0";
  document.getElementById("statConn").textContent = connCount;

  requestAnimationFrame(loop);
}

canvas.addEventListener("mousemove", (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});

canvas.addEventListener("mousedown", (e) => {
  mouse.active = true;
  mouse.type = e.button === 2 ? "attract" : "repel";
});

canvas.addEventListener("mouseup", () => (mouse.active = false));
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

canvas.addEventListener(
  "touchmove",
  (e) => {
    e.preventDefault();
    mouse.x = e.touches[0].clientX;
    mouse.y = e.touches[0].clientY;
    mouse.active = true;
  },
  { passive: false },
);

canvas.addEventListener("touchend", () => (mouse.active = false));

window.addEventListener("resize", () => {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
});

initParticles(200);
document.getElementById("statCount").textContent = 200;
requestAnimationFrame(loop);
