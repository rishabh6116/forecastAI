// app.js — main application logic

(() => {
  const BASE = 'https://api.openweathermap.org/data/2.5';
  const S = { key:'skyview_key', units:'skyview_units', last:'skyview_last', favs:'skyview_favs' };
  const $ = id => document.getElementById(id);

  const els = {
    cityInput:   $('city-input'),
    searchBtn:   $('search-btn'),
    geoBtn:      $('geo-btn'),
    unitToggle:  $('unit-toggle'),
    favorites:   $('favorites'),
    main:        $('main'),
    apiBar:      $('api-key-bar'),
    apiKeyInput: $('api-key-input'),
    saveKeyBtn:  $('save-key-btn')
  };

  let units  = localStorage.getItem(S.units) || 'metric';
  const DEFAULT_API_KEY = 'c2073cefede01ea1690fd3395efeb9fe';
  
  let apiKey = localStorage.getItem(S.key) || DEFAULT_API_KEY;
  if (!apiKey) localStorage.setItem(S.key, apiKey);
  
  let favs   = JSON.parse(localStorage.getItem(S.favs) || '[]');

  // ── Unit toggle ──────────────────────────────────────────────────
  function initUT() {
    els.unitToggle.setAttribute('aria-pressed', units === 'imperial' ? 'true' : 'false');
    els.unitToggle.textContent = units === 'imperial' ? '°F → °C' : '°C → °F';
  }
  initUT();

  // ── Live clock ───────────────────────────────────────────────────
  function tickClock() {
    const el = document.getElementById('clock-time');
    if (!el) return;
    const now = new Date();
    let h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
    const ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12 || 12;
    el.textContent = `${h}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')} ${ap}`;
  }
  tickClock();
  setInterval(tickClock, 1000);

  els.apiBar.style.display = 'none'; // key is hardcoded, never show

  // ── Favorites ────────────────────────────────────────────────────
  function renderFavs() {
    els.favorites.innerHTML = '';
    favs.forEach(city => {
      const chip = document.createElement('span');
      chip.className = 'fav-chip';
      chip.setAttribute('role', 'button');
      chip.setAttribute('tabindex', '0');
      chip.innerHTML = `<span>${esc(city)}</span> <span class="remove">×</span>`;
      chip.addEventListener('click', e => {
        if (e.target.classList.contains('remove')) {
          favs = favs.filter(c => c !== city);
          localStorage.setItem(S.favs, JSON.stringify(favs));
          renderFavs();
        } else {
          loadCity(city);
        }
      });
      chip.addEventListener('keydown', e => { if (e.key === 'Enter') loadCity(city); });
      els.favorites.appendChild(chip);
    });
  }
  renderFavs();

  // ── API ──────────────────────────────────────────────────────────
  async function apiFetch(url) {
    const r = await fetch(url);
    const d = await r.json();
    if (!r.ok) throw new Error(d.message || `HTTP ${r.status}`);
    return d;
  }

  async function fetchAll(cityOrCoords) {
    let cu;
    if (typeof cityOrCoords === 'string') {
      cu = `${BASE}/weather?q=${encodeURIComponent(cityOrCoords)}&units=${units}&appid=${apiKey}`;
    } else {
      cu = `${BASE}/weather?lat=${cityOrCoords.lat}&lon=${cityOrCoords.lon}&units=${units}&appid=${apiKey}`;
    }
    const current  = await apiFetch(cu);
    const forecast = await apiFetch(`${BASE}/forecast?lat=${current.coord.lat}&lon=${current.coord.lon}&units=${units}&appid=${apiKey}`);
    return { current, forecast };
  }

  function procDaily(list) {
    const days = {};
    list.forEach(e => {
      const date = e.dt_txt.split(' ')[0];
      if (!days[date]) {
        days[date] = { date, icon: e.weather[0].icon, desc: e.weather[0].description, lo: e.main.temp_min, hi: e.main.temp_max, pop: e.pop||0 };
      } else {
        if (e.main.temp_max > days[date].hi) days[date].hi = e.main.temp_max;
        if (e.main.temp_min < days[date].lo) days[date].lo = e.main.temp_min;
        if ((e.pop||0) > days[date].pop) days[date].pop = e.pop;
        const h = parseInt(e.dt_txt.split(' ')[1]);
        if (h >= 10 && h <= 14) { days[date].icon = e.weather[0].icon; days[date].desc = e.weather[0].description; }
      }
    });
    return Object.values(days).slice(0, 7);
  }

  // ── Render ───────────────────────────────────────────────────────
  function renderLoading() {
    els.main.innerHTML = `<div class="status"><div class="spinner" role="status" aria-label="Loading"></div>Fetching weather data…</div>`;
  }

  function renderError(msg) {
    els.main.innerHTML = `<div class="status error" role="alert">⚠️ ${esc(msg)}</div>`;
  }

  function renderWeather({ current, forecast }, label) {
    const u = units === 'imperial';
    const us = u ? '°F' : '°C', su = u ? 'mph' : 'm/s';
    const cond  = current.weather[0];
    const isFav = favs.includes(label);

    setSkyMode(cond.icon);

    const daily  = procDaily(forecast.list);
    const hourly = forecast.list.slice(0, 10);

    const allMin = Math.min(...daily.map(d => d.lo));
    const allMax = Math.max(...daily.map(d => d.hi));
    const tRange = allMax - allMin || 1;

    // Dew point approximation
    const Tc  = u ? (current.main.temp-32)*5/9 : current.main.temp;
    const dewC = Tc - ((100 - current.main.humidity) / 5);
    const dew  = u ? Math.round(dewC*9/5+32)+us : Math.round(dewC)+us;

    const uv = uvMeta(current.uvi !== undefined ? current.uvi : 3);
    const of = outfit(current.main.temp, cond.main, units);
    const vis = current.visibility;

    const hourlyHTML = hourly.map((h, i) => {
      const t  = new Date(h.dt * 1000);
      const hr = t.getHours(), ap = hr >= 12 ? 'PM' : 'AM';
      const disp = `${hr%12||12}${ap}`;
      const pop  = Math.round((h.pop||0) * 100);
      return `<div class="hour-card ${i===0?'now':''}">
        <div class="h-time">${i===0?'Now':disp}</div>
        <div class="h-icon">${iconFor(h.weather[0].icon)}</div>
        <div class="h-temp">${Math.round(h.main.temp)}°</div>
        ${pop>10 ? `<div class="h-pop">💧${pop}%</div>` : ''}
      </div>`;
    }).join('');

    const forecastHTML = daily.map(d => {
      const bw  = Math.round(((d.hi - allMin) / tRange) * 100);
      const pop = Math.round(d.pop * 100);
      return `<div class="forecast-row">
        <div class="fr-day">${dayLabel(d.date)}</div>
        <div class="fr-icon">${iconFor(d.icon)}</div>
        <div class="fr-desc">${esc(d.desc)}${pop>10?' 💧'+pop+'%':''}</div>
        <div class="temp-bar-wrap"><div class="temp-bar-fill" style="width:${bw}%"></div></div>
        <div class="fr-temps"><span class="fr-hi">${Math.round(d.hi)}°</span><span class="fr-lo">${Math.round(d.lo)}°</span></div>
      </div>`;
    }).join('');

    els.main.innerHTML = `
      <div class="hero-card">
        <div class="hero-top">
          <div class="hero-location">
            <h2>${esc(label)}</h2>
            <div class="subloc">${new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}</div>
            <div class="cond-text">${esc(cond.description)}</div>
          </div>
          <div class="hero-right">
            <div class="hero-temp-block">
              <div class="hero-icon">${iconFor(cond.icon)}</div>
              <div class="hero-temp">${Math.round(current.main.temp)}<sup>${us}</sup></div>
            </div>
            <button id="fav-btn" class="btn btn-ghost" aria-pressed="${isFav}" style="align-self:flex-end">
              ${isFav ? '★ Saved' : '☆ Save city'}
            </button>
          </div>
        </div>
        <div class="hero-meta">
          <span class="meta-pill">🌡️ Feels like <strong>${Math.round(current.main.feels_like)}${us}</strong></span>
          <span class="meta-pill">💧 Humidity <strong>${current.main.humidity}%</strong></span>
          <span class="meta-pill">💨 Wind <strong>${Math.round(current.wind.speed)} ${su} ${windDir(current.wind.deg||0)}</strong></span>
          <span class="meta-pill">📊 Pressure <strong>${current.main.pressure} hPa</strong></span>
          ${vis ? `<span class="meta-pill">👁 Visibility <strong>${(vis/1000).toFixed(1)} km</strong></span>` : ''}
          <span class="meta-pill">🌊 Dew point <strong>${dew}</strong></span>
        </div>
        <div class="stats-strip">
          <div class="stat-item"><div class="stat-icon">🔼🔽</div><div class="stat-label">Min / Max</div><div class="stat-val">${Math.round(current.main.temp_min)}° / ${Math.round(current.main.temp_max)}°</div></div>
          <div class="stat-item"><div class="stat-icon">💨</div><div class="stat-label">Gusts</div><div class="stat-val">${current.wind.gust ? Math.round(current.wind.gust)+' '+su : 'N/A'}</div></div>
          <div class="stat-item"><div class="stat-icon">☁️</div><div class="stat-label">Cloud cover</div><div class="stat-val">${current.clouds.all}%</div></div>
          <div class="stat-item"><div class="stat-icon">🌧️</div><div class="stat-label">Rain 1h</div><div class="stat-val">${current.rain?(current.rain['1h']||0)+' mm':'0 mm'}</div></div>
          <div class="stat-item"><div class="stat-icon">🌨️</div><div class="stat-label">Snow 1h</div><div class="stat-val">${current.snow?(current.snow['1h']||0)+' mm':'0 mm'}</div></div>
        </div>
      </div>

      <div class="outfit-card">
        <div class="outfit-icon">${of.icon}</div>
        <div class="outfit-text">
          <div class="ot-label">👗 What to wear today</div>
          <p>${of.text}</p>
        </div>
      </div>

      <div class="panel full-panel">
        <div class="panel-title">⏰ Hourly forecast</div>
        <div class="hourly-scroll">${hourlyHTML}</div>
      </div>

      <div class="two-col">
        <div class="panel">
          <div class="panel-title">☀️ Sunrise & Sunset</div>
          ${buildSunArc(current.sys.sunrise, current.sys.sunset, current.timezone)}
        </div>
        <div class="panel">
          <div class="panel-title">🧭 Wind</div>
          <div class="wind-compass">${buildCompass(current.wind.deg||0, current.wind.speed, su)}</div>
          <div class="wind-stats-grid">
            <div class="wind-stat"><div class="ws-label">Speed</div><div class="ws-val">${Math.round(current.wind.speed)} ${su}</div></div>
            <div class="wind-stat"><div class="ws-label">Direction</div><div class="ws-val">${windDir(current.wind.deg||0)} (${current.wind.deg||0}°)</div></div>
            <div class="wind-stat"><div class="ws-label">Gusts</div><div class="ws-val">${current.wind.gust ? Math.round(current.wind.gust)+' '+su : '—'}</div></div>
            <div class="wind-stat"><div class="ws-label">Beaufort</div><div class="ws-val">${beaufort(current.wind.speed, u)}</div></div>
          </div>
        </div>
      </div>

      <div class="panel full-panel">
        <div class="panel-title">🔬 Conditions at a glance</div>
        <div class="index-row">
          <div class="index-box" style="background:${uv.bg}">
            <div class="ib-label">UV Index</div>
            <div class="ib-val" style="color:${uv.color}">${current.uvi !== undefined ? Math.round(current.uvi) : '—'}</div>
            <div class="ib-desc" style="color:${uv.color}">${uv.label}</div>
          </div>
          <div class="index-box" style="background:rgba(79,195,247,0.08)">
            <div class="ib-label">Humidity</div>
            <div class="ib-val" style="color:#4fc3f7">${current.main.humidity}%</div>
            <div class="ib-desc" style="color:#4fc3f7">${humidLabel(current.main.humidity)}</div>
          </div>
          <div class="index-box" style="background:rgba(105,240,174,0.08)">
            <div class="ib-label">Visibility</div>
            <div class="ib-val" style="color:#69f0ae;font-size:1.4rem">${vis ? (vis/1000).toFixed(1) : '—'}</div>
            <div class="ib-desc" style="color:#69f0ae">${vis ? visLabel(vis)+' km' : ''}</div>
          </div>
          <div class="index-box" style="background:rgba(156,124,244,0.09)">
            <div class="ib-label">Pressure</div>
            <div class="ib-val" style="color:#9c7cf4;font-size:1.4rem">${current.main.pressure}</div>
            <div class="ib-desc" style="color:#9c7cf4">hPa</div>
          </div>
        </div>
      </div>

      <div class="panel full-panel">
        <div class="panel-title">📅 7-day forecast</div>
        <div class="forecast-list">${forecastHTML}</div>
      </div>

      <div class="last-updated">Last updated: ${new Date().toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'})}</div>
    `;

    $('fav-btn').addEventListener('click', () => {
      if (favs.includes(label)) favs = favs.filter(c => c !== label);
      else favs.push(label);
      localStorage.setItem(S.favs, JSON.stringify(favs));
      renderFavs();
      renderWeather({ current, forecast }, label);
    });
  }

  // ── Load ─────────────────────────────────────────────────────────
  async function loadCity(city) {
    if (!apiKey) { renderError('Please save your API key above first.'); return; }
    renderLoading();
    try {
      const data = await fetchAll(city);
      const lbl = `${data.current.name}${data.current.sys?.country ? ', '+data.current.sys.country : ''}`;
      renderWeather(data, lbl);
      localStorage.setItem(S.last, city);
      els.cityInput.value = '';
    } catch (err) {
      renderError(err.message || 'Something went wrong. Check the city name or API key.');
    }
  }

  async function loadGeo() {
    if (!apiKey) { renderError('Please save your API key above first.'); return; }
    if (!navigator.geolocation) { renderError('Geolocation not supported.'); return; }
    renderLoading();
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const { latitude:lat, longitude:lon } = pos.coords;
        const data = await fetchAll({ lat, lon });
        const lbl = `${data.current.name}${data.current.sys?.country ? ', '+data.current.sys.country : ''}`;
        renderWeather(data, lbl);
        localStorage.setItem(S.last, data.current.name);
      } catch (err) { renderError(err.message || 'Could not get weather.'); }
    }, () => renderError('Location access denied. Please search instead.'));
  }

  // ── Events ────────────────────────────────────────────────────────
  els.searchBtn.addEventListener('click', () => { const v = els.cityInput.value.trim(); if (v) loadCity(v); });
  els.cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') { const v = els.cityInput.value.trim(); if (v) loadCity(v); } });
  els.geoBtn.addEventListener('click', loadGeo);

  els.unitToggle.addEventListener('click', () => {
    units = units === 'metric' ? 'imperial' : 'metric';
    localStorage.setItem(S.units, units);
    initUT();
    const last = localStorage.getItem(S.last);
    if (last) loadCity(last);
  });

  els.saveKeyBtn.addEventListener('click', () => {
    const k = els.apiKeyInput.value.trim(); if (!k) return;
    apiKey = k;
    localStorage.setItem(S.key, apiKey);
    els.apiBar.style.display = 'none';
    const last = localStorage.getItem(S.last);
    if (last) loadCity(last);
  });

  const lastCity = localStorage.getItem(S.last);
  if (apiKey && lastCity) loadCity(lastCity);
})();
