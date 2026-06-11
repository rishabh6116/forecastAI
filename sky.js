// sky.js — animated background canvas
const canvas = document.getElementById('sky-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let skyMode = 'clear';

function resizeCanvas() {
  canvas.width = innerWidth;
  canvas.height = innerHeight;
}
resizeCanvas();
addEventListener('resize', resizeCanvas);

function setSkyMode(code) {
  if (['11d','11n'].includes(code)) skyMode = 'storm';
  else if (['09d','09n','10d','10n'].includes(code)) skyMode = 'rain';
  else if (['13d','13n'].includes(code)) skyMode = 'snow';
  else if (['03d','03n','04d','04n'].includes(code)) skyMode = 'cloudy';
  else if (code && code.endsWith('n')) skyMode = 'night';
  else skyMode = 'clear';
  initPart();
}

function initPart() {
  particles = [];
  const n = skyMode==='rain' ? 130 : skyMode==='snow' ? 65 : skyMode==='night' ? 90 : 35;
  for (let i = 0; i < n; i++) particles.push(makePart());
}

function makePart(atTop = false) {
  const y = atTop ? -10 : Math.random() * canvas.height;
  if (skyMode === 'rain')
    return { x: Math.random()*canvas.width, y, vx: -0.5, vy: 15+Math.random()*10, len: 15+Math.random()*15, a: 0.2+Math.random()*0.4 };
  if (skyMode === 'snow')
    return { x: Math.random()*canvas.width, y, vx: (Math.random()-0.5)*0.5, vy: 0.8+Math.random()*1.2, r: 2+Math.random()*3, a: 0.5+Math.random()*0.4, offset: Math.random()*Math.PI*2 };
  if (skyMode === 'night')
    return { x: Math.random()*canvas.width, y: Math.random()*canvas.height*0.7, r: Math.random()*1.2, a: 0.3+Math.random()*0.7, t: Math.random()*Math.PI*2, speed: 0.01+Math.random()*0.02 };
  if (skyMode === 'cloudy')
    return { x: Math.random()*canvas.width, y: Math.random()*canvas.height, vx: 0.1+Math.random()*0.3, vy: 0.05+Math.random()*0.1, r: 60+Math.random()*100, a: 0.03+Math.random()*0.05 };
  return { x: Math.random()*canvas.width, y: Math.random()*canvas.height, vx: (Math.random()-0.5)*0.2, vy: (Math.random()-0.5)*0.2, r: 2+Math.random()*3, a: 0.1+Math.random()*0.1 };
}

function drawSky() {
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  if (skyMode === 'storm')       { g.addColorStop(0,'#0a051a'); g.addColorStop(1,'#1a1a2e'); }
  else if (skyMode === 'rain')   { g.addColorStop(0,'#1a2a4a'); g.addColorStop(1,'#0a1a2e'); }
  else if (skyMode === 'night')  { g.addColorStop(0,'#020410'); g.addColorStop(1,'#0a0e2a'); }
  else if (skyMode === 'clear')  { g.addColorStop(0,'#0e2a5e'); g.addColorStop(1,'#041020'); }
  else                           { g.addColorStop(0,'#1a2a3a'); g.addColorStop(1,'#0a1a2e'); }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  particles.forEach((p, i) => {
    if (skyMode === 'rain') {
      ctx.save(); ctx.strokeStyle = `rgba(170,210,255,${p.a})`; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x+p.vx*2, p.y+p.len); ctx.stroke(); ctx.restore();
      p.x += p.vx; p.y += p.vy;
      if (p.y > H) particles[i] = makePart(true);

    } else if (skyMode === 'snow') {
      ctx.save(); ctx.fillStyle = `rgba(240,250,255,${p.a})`; ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
      p.x += p.vx + Math.sin(p.y*0.01+p.offset)*0.4; p.y += p.vy;
      if (p.y > H) particles[i] = makePart(true);

    } else if (skyMode === 'night') {
      p.t += p.speed;
      const a = p.a * (0.6 + 0.4*Math.sin(p.t));
      ctx.save(); ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();

    } else if (skyMode === 'cloudy') {
      ctx.save(); ctx.fillStyle = `rgba(200,220,255,${p.a})`; ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
      p.x += p.vx; p.y += p.vy;
      if (p.x > W+100 || p.x < -100 || p.y > H+100 || p.y < -100) particles[i] = makePart();

    } else {
      ctx.save(); ctx.fillStyle = `rgba(120,180,255,${p.a})`; ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > W || p.y < 0 || p.y > H) particles[i] = makePart();
    }

    if (skyMode === 'storm' && Math.random() < 0.0005) {
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(0,0,W,H); ctx.restore();
    }
  });

  requestAnimationFrame(drawSky);
}

initPart();
drawSky();




