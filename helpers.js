// helpers.js — utility functions
function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

function iconFor(code) {
  return ({
    '01d':'☀️','01n':'🌙','02d':'⛅','02n':'☁️','03d':'☁️','03n':'☁️',
    '04d':'☁️','04n':'☁️','09d':'🌧️','09n':'🌧️','10d':'🌦️','10n':'🌧️',
    '11d':'⛈️','11n':'⛈️','13d':'❄️','13n':'❄️','50d':'🌫️','50n':'🌫️'
  })[code] || '🌡️';
}

function windDir(deg) {
  return ['N','NE','E','SE','S','SW','W','NW'][Math.round(deg/45) % 8];
}

function fmtTime(ts, tz) {
  const d = new Date((ts + tz) * 1000);
  let h = d.getUTCHours(), m = d.getUTCMinutes(), ap = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m.toString().padStart(2,'0')} ${ap}`;
}

function uvMeta(uv) {
  if (uv <= 2) return { label:'Low',       color:'#69f0ae', bg:'rgba(105,240,174,0.1)' };
  if (uv <= 5) return { label:'Moderate',  color:'#f9a825', bg:'rgba(249,168,37,0.1)' };
  if (uv <= 7) return { label:'High',      color:'#f87171', bg:'rgba(248,113,113,0.1)' };
  return             { label:'Very High', color:'#ba68c8', bg:'rgba(186,104,200,0.12)' };
}

function humidLabel(h) {
  if (h < 30) return 'Dry';
  if (h < 50) return 'Comfortable';
  if (h < 70) return 'Moderate';
  if (h < 85) return 'Humid';
  return 'Very humid';
}

function visLabel(m) {
  if (m >= 10000) return 'Excellent';
  if (m >= 5000)  return 'Good';
  if (m >= 2000)  return 'Moderate';
  return 'Poor';
}

function beaufort(speed, imp) {
  const ms = imp ? speed * 0.44704 : speed;
  if (ms < 0.3)  return '0 Calm';
  if (ms < 1.5)  return '1 Light air';
  if (ms < 3.3)  return '2 Light breeze';
  if (ms < 5.5)  return '3 Gentle';
  if (ms < 7.9)  return '4 Moderate';
  if (ms < 10.7) return '5 Fresh';
  if (ms < 13.8) return '6 Strong';
  if (ms < 17.1) return '7 Near gale';
  if (ms < 20.7) return '8 Gale';
  return '9+ Storm';
}

function outfit(temp, condMain, u) {
  const c = u === 'imperial' ? (temp-32)*5/9 : temp;
  const rain = ['Rain','Drizzle','Thunderstorm'].includes(condMain);
  const snow = condMain === 'Snow';
  if (snow)  return { icon:'🧥🧤', text:'Snowing! Wear a heavy coat, gloves, scarf, and waterproof boots.' };
  if (c < 0)  return { icon:'🧥🧣', text:'Extreme cold — heavy coat, thermals, gloves, hat, and scarf are essential.' };
  if (c < 10) return { icon:'🧥',   text:'Cold day. Thick jacket, warm layers recommended.' + (rain?' Bring an umbrella!':'') };
  if (c < 18) return { icon:'🧥',   text:"Cool weather — a light jacket or hoodie is ideal." + (rain?" Don't forget an umbrella!":'') };
  if (c < 25) return { icon:'👕',   text:'Mild and pleasant. T-shirt with jeans works great.' + (rain?' Light raincoat just in case.':'') };
  if (c < 32) return { icon:'☀️👕', text:'Warm out! Light clothes, sunscreen and sunglasses recommended.' };
  return             { icon:'🥵😎', text:'Very hot! Wear breathable fabrics, drink plenty of water, avoid peak sun hours.' };
}

function dayLabel(dateStr) {
  const t = new Date(dateStr + 'T12:00:00');
  const tod = new Date(); tod.setHours(0,0,0,0);
  const tgt = new Date(dateStr); tgt.setHours(0,0,0,0);
  const d = (tgt - tod) / 86400000;
  if (d === 0) return 'Today';
  if (d === 1) return 'Tomorrow';
  return t.toLocaleDateString(undefined, { weekday:'short' });
}

function buildSunArc(sr, ss, tz) {
  const now = Math.floor(Date.now() / 1000);
  const tot = ss - sr, el = Math.max(0, Math.min(tot, now - sr));
  const pct = tot > 0 ? el / tot : 0;
  const W = 280, H = 78, r = 64;
  const cx = W/2, cy = H;
  const ang = Math.PI - (pct * Math.PI);
  const sunX = cx + r*Math.cos(ang), sunY = cy + r*Math.sin(ang);
  const isDay = now >= sr && now <= ss;
  const mins = Math.round((ss - sr) / 60);
  const dayLen = `${Math.floor(mins/60)}h ${mins%60}m`;
  return `
    <div class="sun-row">
      <div class="sun-time"><div class="st-label">🌅 Sunrise</div><div class="st-val">${fmtTime(sr,tz)}</div></div>
      <div style="font-size:0.78rem;color:var(--muted)">Day length<br><strong style="color:var(--text)">${dayLen}</strong></div>
      <div class="sun-time"><div class="st-label">🌇 Sunset</div><div class="st-val">${fmtTime(ss,tz)}</div></div>
    </div>
    <svg class="sun-arc-svg" viewBox="0 0 ${W} ${H}" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M ${W/2-r} ${H} A ${r} ${r} 0 0 1 ${W/2+r} ${H}" stroke="rgba(255,255,255,0.1)" stroke-width="3" stroke-linecap="round"/>
      ${isDay ? `<path d="M ${W/2-r} ${H} A ${r} ${r} 0 0 1 ${sunX} ${sunY}" stroke="url(#sg)" stroke-width="3" stroke-linecap="round"/>
      <defs><linearGradient id="sg" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#fde68a"/></linearGradient></defs>
      <circle cx="${sunX}" cy="${sunY}" r="7" fill="#fbbf24"><animate attributeName="opacity" values="0.8;1;0.8" dur="2s" repeatCount="indefinite"/></circle>
      <circle cx="${sunX}" cy="${sunY}" r="13" fill="rgba(251,191,36,0.18)"/>` : ''}
    </svg>
    <div class="sun-prog-text">${isDay ? `Daylight ${Math.round(pct*100)}% complete` : 'Currently nighttime'}</div>`;
}

function buildCompass(deg, speed, su) {
  const rad = (deg - 90) * Math.PI / 180, cx = 55, cy = 55;
  const ax = cx + 30*Math.cos(rad), ay = cy + 30*Math.sin(rad);
  return `<svg viewBox="0 0 110 110" xmlns="http://www.w3.org/2000/svg">
    <circle cx="55" cy="55" r="50" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
    <text x="55" y="13"  text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="9" font-family="Inter,sans-serif">N</text>
    <text x="98" y="59"  text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="9" font-family="Inter,sans-serif">E</text>
    <text x="55" y="105" text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="9" font-family="Inter,sans-serif">S</text>
    <text x="12" y="59"  text-anchor="middle" fill="rgba(255,255,255,0.45)" font-size="9" font-family="Inter,sans-serif">W</text>
    <line x1="55" y1="55" x2="${ax}" y2="${ay}" stroke="#4fc3f7" stroke-width="2.8" stroke-linecap="round"/>
    <circle cx="55" cy="55" r="4" fill="#4fc3f7"/>
    <text x="55" y="73" text-anchor="middle" fill="rgba(255,255,255,0.5)" font-size="8.5" font-family="Inter,sans-serif">${su}</text>
  </svg>`;
}

