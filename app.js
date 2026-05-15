const DPAD = {
  UP: 'ArrowUp', DOWN: 'ArrowDown',
  LEFT: 'ArrowLeft', RIGHT: 'ArrowRight',
  SELECT: 'Enter', BACK: 'Escape'
};

const screens = {};
document.querySelectorAll('.screen').forEach(el => {
  screens[el.dataset.screen] = el;
});

// Make every .focusable keyboard-focusable (li elements aren't by default)
document.querySelectorAll('.focusable').forEach(el => {
  if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
});

let currentScreen = 'menu';
const history = [];

function show(name, pushHistory = true) {
  if (pushHistory && currentScreen !== name) history.push(currentScreen);
  screens[currentScreen].classList.remove('active');
  screens[name].classList.add('active');
  currentScreen = name;
  focusFirst();
  onEnter(name);
}

function goBack() {
  if (history.length === 0) return;
  const prev = history.pop();
  screens[currentScreen].classList.remove('active');
  screens[prev].classList.add('active');
  onLeave(currentScreen);
  currentScreen = prev;
  focusFirst();
}

function focusables() {
  return Array.from(screens[currentScreen].querySelectorAll('.focusable'));
}

function focusFirst() {
  const items = focusables();
  if (items.length) items[0].focus();
}

function moveFocus(dir) {
  const items = focusables();
  if (!items.length) return;
  const idx = items.indexOf(document.activeElement);
  let next = idx;
  if (dir === 'down') next = (idx + 1) % items.length;
  if (dir === 'up') next = (idx - 1 + items.length) % items.length;
  items[next].focus();
}

document.addEventListener('keydown', (e) => {
  // Input screen capture
  if (currentScreen === 'input' && e.key !== DPAD.BACK) {
    document.getElementById('input-key').textContent = displayKey(e.key);
    document.getElementById('input-last').textContent = e.key;
    inputCount++;
    document.getElementById('input-count').textContent = inputCount;
  }

  // Dino game owns its own input (except Escape)
  if (currentScreen === 'dino' && e.key !== DPAD.BACK) {
    Dino.onKeyDown(e);
    e.preventDefault();
    return;
  }

  // Weather screen owns its own input (except Escape)
  if (currentScreen === 'weather' && e.key !== DPAD.BACK) {
    Weather.onKeyDown(e);
    e.preventDefault();
    return;
  }

  // Starfield owns its own input (except Escape)
  if (currentScreen === 'stars' && e.key !== DPAD.BACK) {
    Stars.onKeyDown(e);
    e.preventDefault();
    return;
  }

  switch (e.key) {
    case DPAD.UP: moveFocus('up'); e.preventDefault(); break;
    case DPAD.DOWN: moveFocus('down'); e.preventDefault(); break;
    case DPAD.SELECT:
      if (document.activeElement && document.activeElement.classList.contains('focusable')) {
        document.activeElement.click();
        e.preventDefault();
      }
      break;
    case DPAD.BACK:
      goBack();
      e.preventDefault();
      break;
  }
});

document.addEventListener('keyup', (e) => {
  if (currentScreen === 'dino') Dino.onKeyUp(e);
  if (currentScreen === 'stars') Stars.onKeyUp(e);
});

function displayKey(k) {
  return { ArrowUp:'↑', ArrowDown:'↓', ArrowLeft:'←', ArrowRight:'→', Enter:'⏎', Escape:'⎋' }[k] || k;
}

// Menu wiring
document.querySelectorAll('#screen-menu .focusable').forEach(li => {
  li.addEventListener('click', () => show(li.dataset.target));
});

// Back buttons
document.querySelectorAll('[data-back]').forEach(el => {
  el.addEventListener('click', goBack);
});

// ---------- Input ----------
let inputCount = 0;

// ---------- Storage ----------
function refreshStorage() {
  document.getElementById('ls-count').textContent = localStorage.getItem('count') || 0;
  document.getElementById('ss-count').textContent = sessionStorage.getItem('count') || 0;
}
document.getElementById('ls-inc').addEventListener('click', () => {
  const n = (parseInt(localStorage.getItem('count') || '0', 10)) + 1;
  localStorage.setItem('count', n);
  refreshStorage();
});
document.getElementById('ss-inc').addEventListener('click', () => {
  const n = (parseInt(sessionStorage.getItem('count') || '0', 10)) + 1;
  sessionStorage.setItem('count', n);
  refreshStorage();
});
document.getElementById('clear-all').addEventListener('click', () => {
  localStorage.clear();
  sessionStorage.clear();
  refreshStorage();
});

// ---------- IMU ----------
let imuRunning = false;
function onOrient(e) {
  document.getElementById('imu-alpha').textContent = fmt(e.alpha);
  document.getElementById('imu-beta').textContent  = fmt(e.beta);
  document.getElementById('imu-gamma').textContent = fmt(e.gamma);
}
function onMotion(e) {
  const a = e.accelerationIncludingGravity || e.acceleration || {};
  document.getElementById('imu-ax').textContent = fmt(a.x);
  document.getElementById('imu-ay').textContent = fmt(a.y);
  document.getElementById('imu-az').textContent = fmt(a.z);
}
function fmt(v) { return (v == null) ? '—' : v.toFixed(2); }

function startIMU() {
  window.addEventListener('deviceorientation', onOrient);
  window.addEventListener('devicemotion', onMotion);
  imuRunning = true;
  document.getElementById('imu-status').textContent = 'Listening…';
}
function stopIMU() {
  window.removeEventListener('deviceorientation', onOrient);
  window.removeEventListener('devicemotion', onMotion);
  imuRunning = false;
  document.getElementById('imu-status').textContent = 'Stopped';
}
document.getElementById('imu-start').addEventListener('click', () => {
  const needsPerm = typeof DeviceOrientationEvent !== 'undefined'
    && typeof DeviceOrientationEvent.requestPermission === 'function';
  if (needsPerm) {
    DeviceOrientationEvent.requestPermission().then(state => {
      if (state === 'granted') startIMU();
      else document.getElementById('imu-status').textContent = 'Permission denied';
    }).catch(err => {
      document.getElementById('imu-status').textContent = 'Error: ' + err.message;
    });
  } else {
    startIMU();
  }
});
document.getElementById('imu-stop').addEventListener('click', stopIMU);

// ---------- Geo ----------
let watchId = null;
function showPos(pos) {
  document.getElementById('geo-lat').textContent = pos.coords.latitude.toFixed(6);
  document.getElementById('geo-lon').textContent = pos.coords.longitude.toFixed(6);
  document.getElementById('geo-acc').textContent = pos.coords.accuracy.toFixed(0);
  document.getElementById('geo-status').textContent = 'OK · ' + new Date(pos.timestamp).toLocaleTimeString();
}
function showGeoErr(err) {
  document.getElementById('geo-status').textContent = 'Error: ' + err.message;
}
document.getElementById('geo-get').addEventListener('click', () => {
  if (!navigator.geolocation) {
    document.getElementById('geo-status').textContent = 'Not supported';
    return;
  }
  document.getElementById('geo-status').textContent = 'Locating…';
  navigator.geolocation.getCurrentPosition(showPos, showGeoErr, { timeout: 15000 });
});
document.getElementById('geo-watch').addEventListener('click', () => {
  if (watchId != null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
    document.getElementById('geo-status').textContent = 'Watch stopped';
  } else {
    watchId = navigator.geolocation.watchPosition(showPos, showGeoErr, { timeout: 15000 });
    document.getElementById('geo-status').textContent = 'Watching…';
  }
});

// ---------- Info ----------
function refreshInfo() {
  document.getElementById('info-vp').textContent = window.innerWidth + ' × ' + window.innerHeight;
  document.getElementById('info-ua').textContent = navigator.userAgent;
  document.getElementById('info-online').textContent = navigator.onLine ? 'yes' : 'no';
}

// Per-screen enter/leave hooks
function onEnter(name) {
  if (name === 'storage') refreshStorage();
  if (name === 'info') refreshInfo();
  if (name === 'input') {
    inputCount = 0;
    document.getElementById('input-count').textContent = 0;
    document.getElementById('input-key').textContent = '—';
    document.getElementById('input-last').textContent = 'none';
  }
  if (name === 'dino') Dino.start();
  if (name === 'weather') Weather.start();
  if (name === 'waypoint') Waypoint.start();
  if (name === 'stars') Stars.start();
}
function onLeave(name) {
  if (name === 'imu' && imuRunning) stopIMU();
  if (name === 'dino') Dino.stop();
  if (name === 'waypoint') Waypoint.stop();
  if (name === 'stars') Stars.stop();
}

// ---------- Dino game ----------
const Dino = (() => {
  const W = 536, H = 360;
  const GROUND = H - 40;
  const GRAVITY = 1800;
  const JUMP_V = -720;

  let canvas, ctx, raf = null, lastT = 0;
  let dino, obstacles, speed, score, best, state, spawnTimer;
  let keys = {};

  function reset() {
    dino = { x: 60, y: GROUND, vy: 0, w: 44, h: 48, ducking: false };
    obstacles = [];
    speed = 280;
    score = 0;
    best = parseInt(localStorage.getItem('dino-best') || '0', 10);
    state = 'playing';
    spawnTimer = 1.0;
  }

  function start() {
    if (!canvas) {
      canvas = document.getElementById('dino-canvas');
      ctx = canvas.getContext('2d');
    }
    reset();
    lastT = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    keys = {};
  }

  function onKeyDown(e) {
    keys[e.key] = true;
    if (state === 'gameover' && (e.key === 'Enter' || e.key === 'ArrowUp')) {
      reset();
      return;
    }
    if (state === 'playing' && (e.key === 'ArrowUp' || e.key === 'Enter')) {
      if (dino.y >= GROUND) { dino.vy = JUMP_V; }
    }
  }

  function onKeyUp(e) {
    keys[e.key] = false;
  }

  function spawn() {
    // Cactus or bird
    const isBird = Math.random() < 0.25 && score > 5;
    if (isBird) {
      const heights = [GROUND - 70, GROUND - 30];
      obstacles.push({
        x: W, y: heights[Math.floor(Math.random() * heights.length)],
        w: 40, h: 24, type: 'bird'
      });
    } else {
      const big = Math.random() < 0.4;
      obstacles.push({
        x: W, y: GROUND,
        w: big ? 28 : 18, h: big ? 50 : 38, type: 'cactus'
      });
    }
  }

  function rectsHit(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x &&
           a.y - a.h < b.y && a.y > b.y - b.h;
  }

  function update(dt) {
    if (state !== 'playing') return;

    dino.ducking = !!keys['ArrowDown'] && dino.y >= GROUND;
    dino.h = dino.ducking ? 28 : 48;

    dino.vy += GRAVITY * dt;
    dino.y += dino.vy * dt;
    if (dino.y > GROUND) { dino.y = GROUND; dino.vy = 0; }

    // Fast-fall when holding down in air
    if (keys['ArrowDown'] && dino.y < GROUND) dino.vy += GRAVITY * dt * 1.5;

    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      spawn();
      spawnTimer = 0.7 + Math.random() * 0.9 - Math.min(0.4, speed / 2000);
    }

    for (const o of obstacles) o.x -= speed * dt;
    obstacles = obstacles.filter(o => o.x + o.w > 0);

    for (const o of obstacles) {
      if (rectsHit(dino, o)) {
        state = 'gameover';
        if (score > best) {
          best = Math.floor(score);
          localStorage.setItem('dino-best', best);
        }
      }
    }

    score += dt * 10;
    speed += dt * 6;
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Ground line
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, GROUND + 2);
    ctx.lineTo(W, GROUND + 2);
    ctx.stroke();

    // Dino
    ctx.fillStyle = '#ffeb3b';
    ctx.fillRect(dino.x, dino.y - dino.h, dino.w, dino.h);
    // Eye
    ctx.fillStyle = '#000';
    ctx.fillRect(dino.x + dino.w - 12, dino.y - dino.h + 6, 4, 4);

    // Obstacles
    for (const o of obstacles) {
      ctx.fillStyle = o.type === 'bird' ? '#ff4081' : '#76ff03';
      ctx.fillRect(o.x, o.y - o.h, o.w, o.h);
    }

    // HUD
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('HI ' + String(best).padStart(5, '0'), W - 140, 28);
    ctx.fillText(String(Math.floor(score)).padStart(5, '0'), W - 16, 28);

    if (state === 'gameover') {
      ctx.fillStyle = '#ff4081';
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', W / 2, H / 2 - 10);
      ctx.fillStyle = '#fff';
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Press Enter to restart', W / 2, H / 2 + 24);
    }
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    update(dt);
    draw();
    raf = requestAnimationFrame(loop);
  }

  return { start, stop, onKeyDown, onKeyUp };
})();

// ---------- Weather ----------
const Weather = (() => {
  const METRICS = [
    { key: 'temperature_2m_max', label: 'Max Temp', unit: '°C', digits: 1 },
    { key: 'temperature_2m_min', label: 'Min Temp', unit: '°C', digits: 1 },
    { key: 'precipitation_sum', label: 'Rain', unit: ' mm', digits: 1 },
    { key: 'precipitation_probability_max', label: 'Rain Chance', unit: '%', digits: 0 },
    { key: 'uv_index_max', label: 'UV Index', unit: '', digits: 1 },
    { key: 'wind_speed_10m_max', label: 'Wind', unit: ' km/h', digits: 0 },
  ];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  let dayIdx = 0, metricIdx = 0;
  let data = null;

  const $ = (id) => document.getElementById(id);

  function start() {
    metricIdx = 0;
    dayIdx = 0;
    data = null;
    render();
    fetchWeather();
  }

  function onKeyDown(e) {
    if (!data) {
      if (e.key === 'Enter') fetchWeather();
      return;
    }
    switch (e.key) {
      case 'ArrowLeft':
        dayIdx = (dayIdx - 1 + data.days.length) % data.days.length;
        break;
      case 'ArrowRight':
        dayIdx = (dayIdx + 1) % data.days.length;
        break;
      case 'ArrowUp':
        metricIdx = (metricIdx - 1 + METRICS.length) % METRICS.length;
        break;
      case 'ArrowDown':
        metricIdx = (metricIdx + 1) % METRICS.length;
        break;
      case 'Enter':
        fetchWeather();
        return;
    }
    render();
  }

  function fetchWeather() {
    $('wx-status').textContent = 'Getting location…';
    if (!navigator.geolocation) {
      $('wx-status').textContent = 'Geolocation not supported';
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => loadForecast(pos.coords.latitude, pos.coords.longitude),
      (err) => { $('wx-status').textContent = 'Location error: ' + err.message; },
      { timeout: 15000 }
    );
  }

  function loadForecast(lat, lon) {
    $('wx-status').textContent = 'Fetching forecast…';
    const fields = METRICS.map(m => m.key).join(',');
    const url = 'https://api.open-meteo.com/v1/forecast'
      + '?latitude=' + lat.toFixed(4)
      + '&longitude=' + lon.toFixed(4)
      + '&daily=' + fields
      + '&timezone=auto&forecast_days=7';
    fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(json => {
        data = {
          lat, lon,
          tz: json.timezone,
          days: json.daily.time,
          values: json.daily,
          units: json.daily_units,
        };
        dayIdx = 0;
        $('wx-status').textContent = 'Updated · ' + new Date().toLocaleTimeString();
        render();
      })
      .catch(err => { $('wx-status').textContent = 'Fetch failed: ' + err.message; });
  }

  function render() {
    const daysEl = $('wx-days');
    daysEl.innerHTML = '';
    const dayList = data ? data.days : ['—','—','—','—','—','—','—'];
    dayList.forEach((iso, i) => {
      const d = document.createElement('div');
      d.className = 'wx-day' + (i === dayIdx ? ' sel' : '');
      d.textContent = data ? DOW[new Date(iso).getDay()] : '—';
      daysEl.appendChild(d);
    });

    const m = METRICS[metricIdx];
    $('wx-metric-label').textContent = m.label;
    if (data) {
      const raw = data.values[m.key][dayIdx];
      const unit = (data.units && data.units[m.key]) || m.unit;
      const val = (raw == null) ? '—' : Number(raw).toFixed(m.digits);
      $('wx-value').textContent = val + unit;
      const dateStr = new Date(data.days[dayIdx]).toLocaleDateString(undefined,
        { weekday: 'long', month: 'short', day: 'numeric' });
      $('wx-date').textContent = dateStr;
    } else {
      $('wx-value').textContent = '—';
      $('wx-date').textContent = '—';
    }
  }

  return { start, onKeyDown };
})();

// ---------- Waypoint ----------
const Waypoint = (() => {
  let waypoint = null;     // { lat, lon, savedAt }
  let current = null;      // { lat, lon, accuracy }
  let heading = null;      // 0..360 (degrees, 0 = north)
  let watchId = null;
  let orientHandler = null;

  const $ = (id) => document.getElementById(id);

  function start() {
    waypoint = load();
    current = null;
    heading = null;
    render();
    setStatus('Locating…');
    startGeo();
    startOrientation();
  }

  function stop() {
    stopGeo();
    stopOrientation();
  }

  function load() {
    try {
      const s = localStorage.getItem('waypoint');
      return s ? JSON.parse(s) : null;
    } catch { return null; }
  }
  function persist(wp) {
    if (wp) localStorage.setItem('waypoint', JSON.stringify(wp));
    else localStorage.removeItem('waypoint');
  }

  function startGeo() {
    if (!navigator.geolocation) { setStatus('Geo unsupported'); return; }
    watchId = navigator.geolocation.watchPosition(
      (pos) => {
        current = {
          lat: pos.coords.latitude,
          lon: pos.coords.longitude,
          accuracy: pos.coords.accuracy
        };
        setStatus('GPS lock · ±' + Math.round(current.accuracy) + ' m');
        render();
      },
      (err) => setStatus('GPS: ' + err.message),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 2000 }
    );
  }
  function stopGeo() {
    if (watchId != null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }

  function startOrientation() {
    const handler = (e) => {
      let h = e.webkitCompassHeading;  // iOS: true heading, 0 = north
      if (h == null) {
        if (e.alpha == null) return;
        h = (360 - e.alpha) % 360;     // best-effort fallback
      }
      heading = h;
      render();
    };
    const needsPerm = typeof DeviceOrientationEvent !== 'undefined'
      && typeof DeviceOrientationEvent.requestPermission === 'function';
    const attach = () => {
      orientHandler = handler;
      window.addEventListener('deviceorientationabsolute', handler);
      window.addEventListener('deviceorientation', handler);
    };
    if (needsPerm) {
      DeviceOrientationEvent.requestPermission().then(state => {
        if (state === 'granted') attach();
      }).catch(() => {});
    } else {
      attach();
    }
  }
  function stopOrientation() {
    if (orientHandler) {
      window.removeEventListener('deviceorientationabsolute', orientHandler);
      window.removeEventListener('deviceorientation', orientHandler);
      orientHandler = null;
    }
  }

  function setStatus(s) { $('wp-status').textContent = s; }

  function haversine(a, b) {
    const R = 6371000;
    const toRad = (d) => d * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const v = Math.sin(dLat / 2) ** 2
      + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(v));
  }
  function bearingTo(a, b) {
    const toRad = (d) => d * Math.PI / 180;
    const toDeg = (r) => r * 180 / Math.PI;
    const φ1 = toRad(a.lat), φ2 = toRad(b.lat);
    const Δλ = toRad(b.lon - a.lon);
    const y = Math.sin(Δλ) * Math.cos(φ2);
    const x = Math.cos(φ1) * Math.sin(φ2)
      - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ);
    return (toDeg(Math.atan2(y, x)) + 360) % 360;
  }
  function formatDist(m) {
    if (m < 1000) return Math.round(m) + ' m';
    return (m / 1000).toFixed(2) + ' km';
  }

  function render() {
    const needle = $('wp-needle');
    if (!waypoint) {
      $('wp-dist').textContent = 'Not set';
      $('wp-bearing').textContent = 'Press "Set waypoint here"';
      needle.setAttribute('transform', 'rotate(0 100 100)');
      needle.style.opacity = '0.25';
      return;
    }
    needle.style.opacity = '1';
    if (!current) {
      $('wp-dist').textContent = '—';
      $('wp-bearing').textContent = 'waiting for GPS…';
      return;
    }
    const dist = haversine(current, waypoint);
    const brg = bearingTo(current, waypoint);
    const rel = heading != null ? (brg - heading + 360) % 360 : brg;
    $('wp-dist').textContent = formatDist(dist);
    $('wp-bearing').textContent = heading != null
      ? 'bearing ' + brg.toFixed(0) + '° · heading ' + heading.toFixed(0) + '°'
      : 'bearing ' + brg.toFixed(0) + '° (no compass)';
    needle.setAttribute('transform', 'rotate(' + rel.toFixed(1) + ' 100 100)');
  }

  function setHere() {
    if (!current) { setStatus('No GPS fix yet'); return; }
    waypoint = { lat: current.lat, lon: current.lon, savedAt: Date.now() };
    persist(waypoint);
    setStatus('Waypoint saved');
    render();
  }
  function clear() {
    waypoint = null;
    persist(null);
    setStatus('Waypoint cleared');
    render();
  }

  return { start, stop, setHere, clear };
})();

document.getElementById('wp-set').addEventListener('click', () => Waypoint.setHere());
document.getElementById('wp-clear').addEventListener('click', () => Waypoint.clear());

// ---------- Starfield ----------
const Stars = (() => {
  const W = 536, H = 500;
  const FOV_X = 100;   // horizontal FOV in degrees
  const FOV_Y = FOV_X * H / W;

  let canvas, ctx;
  let stars = [];
  let yaw = 0, pitch = 0;
  let imuYaw = null, imuPitch = null;
  let lastImuT = 0;
  let raf = null, lastT = 0;
  let held = {};
  let orientHandler = null;

  function makeStars() {
    stars = [];
    // Random stars across the sphere (excluding extreme poles)
    for (let i = 0; i < 280; i++) {
      stars.push({
        az: Math.random() * 360,
        el: (Math.random() - 0.5) * 160,
        mag: Math.pow(Math.random(), 2.2),
        color: Math.random() < 0.08 ? '#9ecbff' : (Math.random() < 0.08 ? '#ffd6a5' : '#ffffff')
      });
    }
    // A few labeled "bright" stars
    stars.push({ az: 35,  el: 30, mag: 1, color: '#ff7043', label: 'Mars' });
    stars.push({ az: 200, el: 45, mag: 1, color: '#ffeb3b', label: 'Sun' });
    stars.push({ az: 130, el: 20, mag: 1, color: '#e0e0ff', label: 'Moon' });
  }

  function start() {
    if (!canvas) {
      canvas = document.getElementById('stars-canvas');
      ctx = canvas.getContext('2d');
    }
    if (stars.length === 0) makeStars();
    yaw = 0; pitch = 0;
    imuYaw = null; imuPitch = null;
    held = {};
    startOrientation();
    lastT = performance.now();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    stopOrientation();
    held = {};
  }

  function startOrientation() {
    const handler = (e) => {
      let h = e.webkitCompassHeading;
      if (h == null) {
        if (e.alpha == null) return;
        h = (360 - e.alpha) % 360;
      }
      imuYaw = h;
      if (e.beta != null) imuPitch = e.beta - 90; // 0 = looking forward
      lastImuT = performance.now();
    };
    const needsPerm = typeof DeviceOrientationEvent !== 'undefined'
      && typeof DeviceOrientationEvent.requestPermission === 'function';
    const attach = () => {
      orientHandler = handler;
      window.addEventListener('deviceorientationabsolute', handler);
      window.addEventListener('deviceorientation', handler);
    };
    if (needsPerm) {
      DeviceOrientationEvent.requestPermission().then(s => { if (s === 'granted') attach(); }).catch(() => {});
    } else {
      attach();
    }
  }
  function stopOrientation() {
    if (orientHandler) {
      window.removeEventListener('deviceorientationabsolute', orientHandler);
      window.removeEventListener('deviceorientation', orientHandler);
      orientHandler = null;
    }
  }

  function onKeyDown(e) { held[e.key] = true; }
  function onKeyUp(e)   { held[e.key] = false; }

  function project(az, el, yawNow, pitchNow) {
    let dx = ((az - yawNow + 540) % 360) - 180;
    let dy = el - pitchNow;
    if (Math.abs(dx) > FOV_X / 2 || Math.abs(dy) > FOV_Y / 2) return null;
    return {
      x: W / 2 + (dx / FOV_X) * W,
      y: H / 2 - (dy / FOV_Y) * H
    };
  }

  function update(dt) {
    const imuFresh = imuYaw != null && (performance.now() - lastImuT) < 1500;
    if (imuFresh) {
      yaw = imuYaw;
      if (imuPitch != null) pitch = Math.max(-89, Math.min(89, imuPitch));
    } else {
      const rate = 70;
      if (held['ArrowLeft'])  yaw = (yaw - rate * dt + 360) % 360;
      if (held['ArrowRight']) yaw = (yaw + rate * dt) % 360;
      if (held['ArrowUp'])    pitch = Math.min(89, pitch + rate * dt);
      if (held['ArrowDown'])  pitch = Math.max(-89, pitch - rate * dt);
    }
  }

  function draw() {
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, W, H);

    // Horizon
    const hp = project(yaw, 0, yaw, pitch); // dummy az; we want only the y for el=0
    const horizonY = H / 2 - (-pitch / FOV_Y) * H;
    if (horizonY >= 0 && horizonY <= H) {
      ctx.strokeStyle = '#0a3340';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, horizonY); ctx.lineTo(W, horizonY); ctx.stroke();
    }

    // Stars
    for (const s of stars) {
      const p = project(s.az, s.el, yaw, pitch);
      if (!p) continue;
      const r = s.label ? 4 : (0.6 + s.mag * 2.6);
      const a = s.label ? 1 : (0.25 + s.mag * 0.75);
      ctx.fillStyle = s.label ? s.color : `rgba(255,255,230,${a.toFixed(2)})`;
      if (!s.label) {
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.font = '12px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(s.label, p.x + 8, p.y + 4);
      }
    }

    // Cardinals (always at horizon)
    const dirs = [['N', 0], ['E', 90], ['S', 180], ['W', 270]];
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#00e5ff';
    for (const [label, az] of dirs) {
      const p = project(az, 0, yaw, pitch);
      if (p) ctx.fillText(label, p.x, p.y + 6);
    }

    // Reticle
    ctx.strokeStyle = 'rgba(255,235,59,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(W / 2 - 16, H / 2); ctx.lineTo(W / 2 - 22, H / 2);
    ctx.moveTo(W / 2 + 16, H / 2); ctx.lineTo(W / 2 + 22, H / 2);
    ctx.moveTo(W / 2, H / 2 - 16); ctx.lineTo(W / 2, H / 2 - 22);
    ctx.moveTo(W / 2, H / 2 + 16); ctx.lineTo(W / 2, H / 2 + 22);
    ctx.stroke();
  }

  function updateHud() {
    const imuFresh = imuYaw != null && (performance.now() - lastImuT) < 1500;
    const src = imuFresh ? 'IMU' : 'keys (← → ↑ ↓)';
    document.getElementById('stars-hud').textContent =
      'yaw ' + yaw.toFixed(0) + '° · pitch ' + pitch.toFixed(0) + '° · ' + src + ' · Esc back';
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    update(dt);
    draw();
    updateHud();
    raf = requestAnimationFrame(loop);
  }

  return { start, stop, onKeyDown, onKeyUp };
})();

// Boot
focusFirst();
