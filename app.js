// JARVIS FIRE - Renderer logic
// All-in-one: 3D globe, speech recognition, JARVIS TTS,
// double-clap detection, Ollama integration, weather/city info, calculator, timer, notes.

const isElectron = !!window.jarvis;

// ===== UTIL =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// ===== STATE =====
const state = {
  voiceOn: true,
  jarvisVoice: null,
  clapEnabled: false,
  micActive: false,
  ollamaReady: false,
  globe: null,
  timers: [],
  notes: [],
  audioCtx: null,
  micStream: null,
  recognition: null,
  isHudOpen: true,
};

// ===== BOOT =====
window.addEventListener('load', async () => {
  initParticles();
  initOrb();
  initClock();
  initWindowControls();
  initGlobe();
  initChat();
  initVoice();
  initCalculator();
  initApps();
  initNotes();
  initQuickCmds();
  initFooterStats();
  initControls();
  initFolders();
  initComms();
  initElectronEvents();
  await checkOllama();
  await initAutostart();
  startSysInfoLoop();
  setupDoubleClap();

  setTimeout(() => $('#boot').classList.add('gone'), 2400);
  setTimeout(() => speak("Sistemi online. Jarvis a rapporto, signore. Cosa combiniamo oggi?"), 2800);
});

// ===== ORB (holographic reactive) =====
let orbCtx, orbCanvas, orbLevel = 0, orbTarget = 0;
function initOrb() {
  orbCanvas = $('#orb');
  if (!orbCanvas) return;
  orbCtx = orbCanvas.getContext('2d');
  const fit = () => { orbCanvas.width = orbCanvas.clientWidth * devicePixelRatio; orbCanvas.height = orbCanvas.clientHeight * devicePixelRatio; };
  fit(); addEventListener('resize', fit);
  let t = 0;
  function tick() {
    if (!orbCtx) return;
    t += 0.02;
    orbLevel += (orbTarget - orbLevel) * 0.12;
    orbTarget *= 0.92;
    const w = orbCanvas.width, h = orbCanvas.height;
    orbCtx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    const baseR = Math.min(w, h) * 0.28;
    const r = baseR + orbLevel * baseR * 0.6;
    const accent = getComputedStyle(document.body).getPropertyValue('--cyan').trim() || '#00e5ff';
    // outer glow
    const grad = orbCtx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 1.8);
    grad.addColorStop(0, accent + 'cc');
    grad.addColorStop(0.5, accent + '40');
    grad.addColorStop(1, 'transparent');
    orbCtx.fillStyle = grad;
    orbCtx.beginPath(); orbCtx.arc(cx, cy, r * 1.8, 0, Math.PI * 2); orbCtx.fill();
    // core rings
    for (let i = 0; i < 3; i++) {
      orbCtx.strokeStyle = accent + (i === 0 ? 'ff' : i === 1 ? '88' : '44');
      orbCtx.lineWidth = 1.5;
      orbCtx.beginPath();
      const wob = Math.sin(t * (i + 1)) * 4;
      orbCtx.arc(cx, cy, r - i * 10 + wob, 0, Math.PI * 2);
      orbCtx.stroke();
    }
    // rotating arc
    orbCtx.strokeStyle = accent;
    orbCtx.lineWidth = 2.5;
    orbCtx.beginPath();
    orbCtx.arc(cx, cy, r + 6, t, t + Math.PI * 0.5);
    orbCtx.stroke();
    orbCtx.beginPath();
    orbCtx.arc(cx, cy, r + 12, -t * 0.7, -t * 0.7 + Math.PI * 0.3);
    orbCtx.stroke();
    requestAnimationFrame(tick);
  }
  tick();
}
function pulseOrb(intensity = 1) { orbTarget = Math.max(orbTarget, intensity); }

// ===== Electron IPC events =====
function initElectronEvents() {
  if (!isElectron) return;
  window.jarvis.onMicStart && window.jarvis.onMicStart(() => {
    if (state.recognition && !state.micActive) $('#btn-mic').click();
  });
}

// ===== Controls (volume / media / lock / theme / autostart) =====
function initControls() {
  $$('.ctrl').forEach(b => b.onclick = async () => {
    const a = b.dataset.act;
    if (!isElectron && !['theme'].includes(a)) {
      pushChat('system', '⚠ Comando disponibile solo nell\'app desktop');
      return;
    }
    pulseOrb(0.8);
    switch (a) {
      case 'vol-up': await window.jarvis.volUp(); reply('Volume su.'); break;
      case 'vol-down': await window.jarvis.volDown(); reply('Volume giù.'); break;
      case 'vol-mute': await window.jarvis.volMute(); reply('Muto.'); break;
      case 'media-play': await window.jarvis.mediaPlay(); break;
      case 'media-next': await window.jarvis.mediaNext(); break;
      case 'media-prev': await window.jarvis.mediaPrev(); break;
      case 'lock': await window.jarvis.lock(); break;
      case 'theme': toggleTheme(); break;
      case 'autostart': toggleAutostart(); break;
    }
  });
}

function toggleTheme() {
  document.body.classList.toggle('theme-gold');
  const isGold = document.body.classList.contains('theme-gold');
  localStorage.setItem('theme', isGold ? 'gold' : 'cyan');
  reply(isGold ? 'Tema oro attivato, signore.' : 'Tema cyan ripristinato.');
}
(function loadTheme() {
  if (localStorage.getItem('theme') === 'gold') document.body.classList.add('theme-gold');
})();

async function initAutostart() {
  if (!isElectron) return;
  const on = await window.jarvis.autostartGet();
  $('#auto-text').textContent = on ? 'attivo' : 'off';
  if (on) $('#auto-dot').classList.add('active');
}
async function toggleAutostart() {
  if (!isElectron) return;
  const cur = await window.jarvis.autostartGet();
  await window.jarvis.autostartSet(!cur);
  await initAutostart();
  reply(!cur ? 'Avvio automatico attivato, signore.' : 'Avvio automatico disattivato.');
}

// ===== Folders =====
function initFolders() {
  $$('.folder').forEach(b => b.onclick = () => {
    if (!isElectron) return alert('Disponibile solo nell\'app desktop');
    window.jarvis.openPath(b.dataset.p);
    pulseOrb(0.6);
  });
}

// ===== Unified Comms =====
function initComms() {
  $$('.comm').forEach(b => b.onclick = () => {
    const msg = $('#comms-msg').value.trim() || 'Ciao!';
    sendComm(b.dataset.c, msg);
  });
}
function sendComm(channel, msg) {
  const enc = encodeURIComponent(msg);
  const urls = {
    email: `mailto:?subject=Da%20JARVIS&body=${enc}`,
    whatsapp: `https://web.whatsapp.com/send?text=${enc}`,
    telegram: `https://t.me/share/url?url=${enc}`,
    discord: 'https://discord.com/app',
  };
  if (urls[channel]) {
    openExternal(urls[channel]);
    reply(`Apro ${channel}, signore.`);
    pulseOrb(0.7);
  }
}

// ===== Real system info loop =====
async function startSysInfoLoop() {
  if (!isElectron) return;
  async function update() {
    try {
      const info = await window.jarvis.sysInfo();
      $('#cpu-real').textContent = info.cpuCount + ' core';
      $('#ram-real').textContent = `${info.ramUsedPct.toFixed(0)}% (${(info.ramUsed/1e9).toFixed(1)}/${(info.ramTotal/1e9).toFixed(1)} GB)`;
    } catch (e) {}
  }
  update();
  setInterval(update, 4000);
}

// ===== PARTICLES BG =====
function initParticles() {
  const c = $('#particles');
  const ctx = c.getContext('2d');
  let w, h, parts = [];
  const N = 60;
  function resize() { w = c.width = innerWidth; h = c.height = innerHeight; }
  resize(); addEventListener('resize', resize);
  for (let i = 0; i < N; i++) parts.push({
    x: Math.random() * w, y: Math.random() * h,
    vx: (Math.random() - .5) * .3, vy: (Math.random() - .5) * .3,
    r: Math.random() * 1.5 + .3,
  });
  function tick() {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,229,255,.6)';
    parts.forEach(p => {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    requestAnimationFrame(tick);
  }
  tick();
}

// ===== CLOCK =====
function initClock() {
  const giorni = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
  const mesi = ['gen','feb','mar','apr','mag','giu','lug','ago','set','ott','nov','dic'];
  function update() {
    const d = new Date();
    $('#clock').textContent = d.toLocaleTimeString('it-IT');
    $('#date').textContent = `${giorni[d.getDay()]} · ${d.getDate()} ${mesi[d.getMonth()]} ${d.getFullYear()}`;
  }
  update(); setInterval(update, 1000);
}

// ===== WINDOW CONTROLS =====
function initWindowControls() {
  $('#btn-min').onclick = () => isElectron && window.jarvis.minimize();
  $('#btn-hide').onclick = () => isElectron && window.jarvis.close();
  $('#btn-quit').onclick = () => isElectron && window.jarvis.quit();
}

// ===== 3D GLOBE =====
function initGlobe() {
  const el = $('#globe-container');
  const globe = Globe()
    .globeImageUrl('https://unpkg.com/three-globe/example/img/earth-night.jpg')
    .bumpImageUrl('https://unpkg.com/three-globe/example/img/earth-topology.png')
    .backgroundColor('rgba(0,0,0,0)')
    .atmosphereColor('#00e5ff')
    .atmosphereAltitude(0.22)
    .showAtmosphere(true)
    .pointAltitude(0.04)
    .pointColor(() => '#00e5ff')
    .pointRadius(.5)
    .arcColor(() => ['#00e5ff', '#ff9100'])
    .arcDashLength(.4)
    .arcDashGap(.2)
    .arcDashAnimateTime(2000)
    .arcStroke(.4)
    (el);
  globe.controls().autoRotate = true;
  globe.controls().autoRotateSpeed = 0.4;
  globe.controls().enableZoom = true;

  // Seed some glowing points (major cities)
  globe.pointsData([
    { lat: 40.71, lng: -74.0, name: 'New York' },
    { lat: 35.68, lng: 139.69, name: 'Tokyo' },
    { lat: 48.85, lng: 2.35, name: 'Paris' },
    { lat: 41.9, lng: 12.49, name: 'Roma' },
    { lat: 51.51, lng: -0.13, name: 'London' },
    { lat: -33.86, lng: 151.21, name: 'Sydney' },
  ]);

  state.globe = globe;

  // Resize handling
  function fit() {
    globe.width(el.clientWidth);
    globe.height(el.clientHeight);
  }
  fit(); addEventListener('resize', fit);
}

function flyToCity(geo) {
  if (!state.globe) return;
  state.globe.controls().autoRotate = false;
  state.globe.pointOfView({ lat: geo.lat, lng: geo.lon, altitude: 1.5 }, 2200);
  // Add marker
  const points = state.globe.pointsData();
  points.push({ lat: geo.lat, lng: geo.lon, name: geo.name, highlight: true });
  state.globe.pointsData(points)
    .pointColor(d => d.highlight ? '#ff9100' : '#00e5ff')
    .pointAltitude(d => d.highlight ? 0.08 : 0.04)
    .pointRadius(d => d.highlight ? 0.8 : 0.5);
  // Add arc from previous
  setTimeout(() => state.globe.controls().autoRotate = false, 100);
}

// ===== CHAT =====
function initChat() {
  $('#chat-input').addEventListener('keydown', e => {
    if (e.key === 'Enter') sendMessage($('#chat-input').value);
  });
  $('#btn-send').onclick = () => sendMessage($('#chat-input').value);
  pushChat('system', 'Connessione neurale stabilita. Pronto.');
}
function pushChat(role, text) {
  const div = document.createElement('div');
  div.className = `msg ${role}`;
  div.textContent = text;
  $('#chat').appendChild(div);
  $('#chat').scrollTop = $('#chat').scrollHeight;
}
async function sendMessage(text) {
  text = (text || '').trim();
  if (!text) return;
  $('#chat-input').value = '';
  pushChat('user', text);
  await processCommand(text);
}

// ===== INTENT PROCESSING (client-side, no backend) =====
async function processCommand(rawText) {
  const text = rawText.toLowerCase().replace(/^(jarvis|hey jarvis|ehi jarvis|ok jarvis)[,\s]+/i, '');

  // time
  if (/\b(che ore sono|che ora è|dimmi l'ora|ora attuale)\b/.test(text)) {
    const t = new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    return reply(`Sono le ${t}, signore.`);
  }
  // date
  if (/\b(che giorno è|data oggi|che data|oggi è)\b/.test(text)) {
    const d = new Date();
    const gg = ['domenica','lunedì','martedì','mercoledì','giovedì','venerdì','sabato'];
    const mm = ['gennaio','febbraio','marzo','aprile','maggio','giugno','luglio','agosto','settembre','ottobre','novembre','dicembre'];
    return reply(`Oggi è ${gg[d.getDay()]} ${d.getDate()} ${mm[d.getMonth()]} ${d.getFullYear()}, signore.`);
  }

  // show city / weather
  let m;
  if ((m = text.match(/\b(mostrami|portami|vai a|mostra|fammi vedere|vola a)\s+(.+)/))) {
    return showCity(m[2].replace(/[?.!]/g, '').trim());
  }
  if ((m = text.match(/\b(meteo|tempo|temperatura|gradi)\b(?:\s+(?:a|di|in|per))?\s+(.+)/))) {
    return showCity(m[2].replace(/[?.!]/g, '').trim());
  }

  // calculator
  if ((m = text.match(/\b(calcola|quanto fa|quanto è)\s+(.+)/))) {
    return calcAndReply(m[2]);
  }
  if (/^[\d\s\+\-\*\/\.\(\)x×÷]+$/.test(text) && /\d/.test(text)) {
    return calcAndReply(text);
  }

  // timer
  if ((m = text.match(/\b(timer|sveglia(?:mi)?|conto alla rovescia)\b.*?(\d+)\s*(secondi|minuti|ore|sec|min)/))) {
    let n = parseInt(m[2]);
    let u = m[3];
    let secs = n;
    if (/min/.test(u)) secs = n * 60;
    if (/or/.test(u)) secs = n * 3600;
    addTimer(secs, `${n} ${u}`);
    return reply(`Timer impostato per ${n} ${u}, signore.`);
  }

  // notes
  if ((m = text.match(/\b(annota|prendi nota|scrivi nota|nota)\b[:\s]*(.+)/))) {
    addNote(m[2]);
    return reply('Nota salvata, signore.');
  }
  if (/\b(leggi (le|la) (mie|mia) (note|nota)|mostra (le )?note|elenca note)\b/.test(text)) {
    if (!state.notes.length) return reply('Non ha note salvate, signore.');
    return reply(`Ha ${state.notes.length} note. La più recente: ${state.notes[0].text}.`);
  }

  // open app
  if ((m = text.match(/\b(apri|avvia|lancia)\s+(.+)/))) {
    return openAppByName(m[2].replace(/[?.!]/g, '').trim());
  }

  // search
  if ((m = text.match(/\b(cerca|ricerca|googla)\s+(.+)/))) {
    const q = m[2];
    openExternal(`https://www.google.com/search?q=${encodeURIComponent(q)}`);
    return reply(`Cerco "${q}" sul web, signore.`);
  }

  // music
  if ((m = text.match(/\b(riproduci|metti|suona|play)\s+(.+?)(?:\s+(?:su|on)\s+(spotify|youtube|yt))?$/))) {
    const q = m[2];
    const where = m[3] || 'spotify';
    if (/youtube|yt/i.test(where)) {
      playYouTubeHidden(q);
      return reply(`Riproduco ${q} su YouTube in background, signore.`);
    }
    openExternal(`https://open.spotify.com/search/${encodeURIComponent(q)}`);
    return reply(`Riproduco ${q} su Spotify, signore.`);
  }
  if (/\b(stop youtube|chiudi youtube|ferma musica)\b/.test(text)) {
    stopYouTubeHidden(); return reply('Fermo la musica, signore.');
  }

  // volume / system via voice
  if (/\b(alza (il )?volume|aumenta volume|volume su)\b/.test(text)) { isElectron && window.jarvis.volUp(); return reply('Volume su.'); }
  if (/\b(abbassa (il )?volume|riduci volume|volume giù)\b/.test(text)) { isElectron && window.jarvis.volDown(); return reply('Volume giù.'); }
  if (/\b(muto|mute|silenzia)\b/.test(text)) { isElectron && window.jarvis.volMute(); return reply('Muto.'); }
  if (/\b(blocca (il )?pc|blocca schermo|lock)\b/.test(text)) { isElectron && window.jarvis.lock(); return reply('Blocco il PC, signore.'); }
  if (/\b(tema oro|gold|jarvis classico)\b/.test(text)) { document.body.classList.add('theme-gold'); localStorage.setItem('theme','gold'); return reply('Tema oro attivato.'); }
  if (/\b(tema cyan|tema blu|tema normale)\b/.test(text)) { document.body.classList.remove('theme-gold'); localStorage.setItem('theme','cyan'); return reply('Tema cyan ripristinato.'); }
  if ((m = text.match(/\b(apri (cartella|folder)?)\s*(desktop|documenti|download|immagini|musica|video)/))) {
    const map = { 'documenti':'documents', 'download':'downloads', 'immagini':'pictures', 'musica':'music', 'video':'videos', 'desktop':'desktop' };
    isElectron && window.jarvis.openPath(map[m[3]] || 'desktop');
    return reply(`Apro la cartella ${m[3]}, signore.`);
  }

  // greeting / identity / help
  if (/\b(ciao|salve|buongiorno|buonasera|hey)\b/.test(text)) return reply('Salve signore. In cosa posso esserle utile?');
  if (/\b(chi sei|come ti chiami|presentati)\b/.test(text)) return reply('Sono JARVIS, il suo assistente personale. Versione FIRE 1.0.');
  if (/\b(come stai|tutto bene|status|stato)\b/.test(text)) return reply('Tutti i sistemi al 100%, signore. Pronto al suo comando.');
  if (/\b(aiuto|cosa sai fare|help|comandi)\b/.test(text)) return reply('Posso: mostrare città sul globo con meteo, aprire app, calcolare, impostare timer, prendere note, cercare sul web, riprodurre musica e conversare. Mi dica.');
  if (/\b(grazie|ti ringrazio)\b/.test(text)) return reply('Sempre un piacere, signore.');
  if (/\b(stop|esci|chiudi tutto|spegniti)\b/.test(text)) return reply('Come desidera, signore. Resterò in attesa.');

  // Fallback to Ollama
  await replyOllama(rawText);
}

function reply(text) { pushChat('jarvis', text); speak(text); pulseOrb(0.6); }

// ===== YouTube hidden player =====
function playYouTubeHidden(query) {
  const yt = $('#yt-hidden');
  if (!yt) return;
  // Use embed search with autoplay
  yt.style.display = 'none';
  yt.src = `https://www.youtube.com/embed?listType=search&list=${encodeURIComponent(query)}&autoplay=1`;
}
function stopYouTubeHidden() {
  const yt = $('#yt-hidden');
  if (yt) yt.src = '';
}

// ===== SHOW CITY =====
async function showCity(city) {
  pushChat('system', `🛰 Cerco ${city}…`);
  try {
    const geoRes = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=it`);
    const geoData = await geoRes.json();
    if (!geoData.results || !geoData.results.length) return reply(`Non trovo ${city}, signore.`);
    const g = geoData.results[0];
    const geo = { name: g.name, country: g.country, lat: g.latitude, lon: g.longitude, population: g.population };

    flyToCity(geo);

    const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day&timezone=auto`);
    const wData = await wRes.json();
    const cur = wData.current || {};

    let wiki = null;
    try {
      const wikiRes = await fetch(`https://it.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(geo.name)}`);
      if (wikiRes.ok) wiki = await wikiRes.json();
    } catch (e) {}

    renderCityInfo(geo, cur, wiki);

    const desc = WEATHER_CODE_IT[cur.weather_code] || '—';
    const replyText = `Volo verso ${geo.name}${geo.country ? ', ' + geo.country : ''}. ` +
      (cur.temperature_2m != null ? `Attualmente ${cur.temperature_2m}°C, ${desc}. ` : '') +
      (wiki && wiki.extract ? wiki.extract.split('. ').slice(0, 2).join('. ') + '.' : '');
    reply(replyText);
  } catch (e) {
    reply('Errore di comunicazione, signore. Riprovi.');
    console.error(e);
  }
}

const WEATHER_CODE_IT = {
  0:'sereno',1:'prevalentemente sereno',2:'parzialmente nuvoloso',3:'coperto',
  45:'nebbia',48:'nebbia con brina',
  51:'pioviggine leggera',53:'pioviggine',55:'pioviggine intensa',
  61:'pioggia leggera',63:'pioggia',65:'pioggia forte',
  71:'neve leggera',73:'neve',75:'neve forte',
  77:'granelli di neve',80:'rovesci leggeri',81:'rovesci',82:'rovesci violenti',
  85:'rovesci di neve leggeri',86:'rovesci di neve forti',
  95:'temporale',96:'temporale con grandine leggera',99:'temporale con grandine forte',
};

function renderCityInfo(geo, w, wiki) {
  $('#city-info').style.display = 'block';
  $('#ci-title').textContent = geo.name.toUpperCase();
  $('#ci-temp').textContent = w.temperature_2m != null ? `${w.temperature_2m}°C (perc. ${w.apparent_temperature}°C)` : '—';
  $('#ci-weather').textContent = WEATHER_CODE_IT[w.weather_code] || '—';
  $('#ci-hum').textContent = w.relative_humidity_2m != null ? `${w.relative_humidity_2m}%` : '—';
  $('#ci-wind').textContent = w.wind_speed_10m != null ? `${w.wind_speed_10m} km/h` : '—';
  $('#ci-pop').textContent = geo.population ? geo.population.toLocaleString('it-IT') : '—';
  $('#ci-wiki').textContent = wiki && wiki.extract ? wiki.extract : 'Nessuna descrizione disponibile.';
}
$('#ci-close') && ($('#ci-close').onclick = () => $('#city-info').style.display = 'none');
document.addEventListener('click', e => {
  if (e.target && e.target.id === 'ci-close') $('#city-info').style.display = 'none';
});

// ===== VOICE (TTS + STT) =====
function initVoice() {
  // Pick best JARVIS-like voice (UK English Male)
  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    if (!voices.length) return null;
    const preferred = [
      /Google UK English Male/i,
      /Microsoft George/i,
      /Daniel/i,
      /Microsoft Ryan/i,
      /Microsoft Mark/i,
      /en-GB.*male/i,
      /en-GB/i,
    ];
    for (const re of preferred) {
      const v = voices.find(x => re.test(x.name + ' ' + x.lang));
      if (v) return v;
    }
    return voices[0];
  }
  const setVoice = () => { state.jarvisVoice = pickVoice(); };
  setVoice();
  speechSynthesis.onvoiceschanged = setVoice;

  // STT (Italian)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR) {
    const r = new SR();
    r.lang = 'it-IT';
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (e) => {
      const t = e.results[0][0].transcript;
      $('#chat-input').value = t;
      pulseOrb(1);
      sendMessage(t);
    };
    r.onend = () => {
      state.micActive = false;
      $('#btn-mic').classList.remove('listening');
      $('#mic-dot').classList.remove('active');
      $('#mic-text').textContent = 'off';
    };
    r.onerror = () => { state.micActive = false; $('#btn-mic').classList.remove('listening'); };
    state.recognition = r;
  }

  $('#btn-mic').onclick = () => {
    if (!state.recognition) { alert('Riconoscimento vocale non disponibile.'); return; }
    if (state.micActive) { state.recognition.stop(); return; }
    state.micActive = true;
    $('#btn-mic').classList.add('listening');
    $('#mic-dot').classList.add('active');
    $('#mic-text').textContent = 'live';
    try { state.recognition.start(); } catch (e) { state.micActive = false; }
  };
}

function speak(text) {
  if (!state.voiceOn || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB'; // British accent for JARVIS feel
    if (state.jarvisVoice) u.voice = state.jarvisVoice;
    u.rate = 0.95;
    u.pitch = 0.85; // lower pitch = more JARVIS
    u.volume = 1;
    speechSynthesis.speak(u);
  } catch (e) { console.warn(e); }
}

// ===== DOUBLE-CLAP DETECTION =====
async function setupDoubleClap() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    state.micStream = stream;
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    state.audioCtx = ctx;
    const src = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    src.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);

    state.clapEnabled = true;
    $('#clap-dot').classList.add('active');
    $('#clap-text').textContent = 'attivo';

    let lastClapTime = 0;
    let lastTriggerTime = 0;
    let cooldown = false;

    function tick() {
      analyser.getByteTimeDomainData(data);
      let peak = 0;
      for (let i = 0; i < data.length; i++) {
        const v = Math.abs(data[i] - 128);
        if (v > peak) peak = v;
      }
      // peak ranges 0..128
      const now = performance.now();
      if (peak > 70 && !cooldown) {
        cooldown = true;
        setTimeout(() => cooldown = false, 120); // ignore for 120ms after spike
        if (now - lastClapTime < 700 && now - lastClapTime > 120) {
          if (now - lastTriggerTime > 2000) {
            lastTriggerTime = now;
            onDoubleClap();
          }
          lastClapTime = 0;
        } else {
          lastClapTime = now;
        }
      }
      requestAnimationFrame(tick);
    }
    tick();
  } catch (e) {
    console.warn('Microphone denied or unavailable:', e);
    $('#clap-text').textContent = 'negato';
  }
}

function onDoubleClap() {
  if (isElectron) {
    window.jarvis.toggleHud();
  } else {
    state.isHudOpen = !state.isHudOpen;
    document.querySelector('.hud').style.display = state.isHudOpen ? '' : 'none';
  }
  speak("Al suo servizio, signore.");
  // Visual flash
  const flash = document.createElement('div');
  flash.style.cssText = 'position:fixed;inset:0;background:rgba(0,229,255,.25);z-index:90;animation:fadeUp .5s reverse';
  document.body.appendChild(flash);
  setTimeout(() => flash.remove(), 500);
}

// ===== OLLAMA =====
async function checkOllama() {
  try {
    const r = await fetch('http://localhost:11434/api/tags');
    if (r.ok) {
      state.ollamaReady = true;
      $('#ollama-dot').classList.add('active');
      $('#ollama-text').textContent = 'online';
      return;
    }
  } catch (e) {}
  $('#ollama-text').textContent = 'offline';
}

async function replyOllama(prompt) {
  if (!state.ollamaReady) {
    return reply('Non ho compreso, signore. Per conversazioni avanzate avvii Ollama in locale.');
  }
  pushChat('system', '⚡ Interrogazione Ollama…');
  try {
    const r = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.2:3b',
        messages: [
          { role: 'system', content: "Sei JARVIS, assistente AI italiano stile Iron Man. Rispondi BREVE (max 2 frasi), elegante e leggermente sarcastico. Chiama l'utente 'Signore'." },
          { role: 'user', content: prompt },
        ],
        stream: false,
      }),
    });
    if (!r.ok) throw new Error('Ollama error');
    const data = await r.json();
    reply((data.message && data.message.content) || 'Non ho una risposta, signore.');
  } catch (e) {
    reply('Ollama non risponde, signore. Verifichi che sia in esecuzione.');
  }
}

// ===== CALCULATOR =====
function initCalculator() {
  const display = $('#calc-display');
  let expr = '';
  function set(v) { expr = v; display.value = v || '0'; }
  $$('.calc-grid button').forEach(b => {
    b.onclick = () => {
      const k = b.dataset.k;
      if (k === 'C') set('');
      else if (k === '=') {
        try {
          const safe = expr.replace(/[^0-9\+\-\*\/\.\(\)]/g, '');
          const val = Function('"use strict";return (' + safe + ')')();
          set(String(val));
        } catch (e) { set('ERR'); }
      } else set(expr + k);
    };
  });
}
function calcAndReply(exprText) {
  let e = exprText.toLowerCase()
    .replace(/per|x|×/g, '*')
    .replace(/diviso|÷/g, '/')
    .replace(/più/g, '+').replace(/meno/g, '-');
  e = e.replace(/[^0-9\+\-\*\/\.\(\)\s]/g, '');
  try {
    const val = Function('"use strict";return (' + e + ')')();
    $('#calc-display').value = String(val);
    return reply(`Il risultato è ${val}, signore.`);
  } catch (err) {
    return reply('Non riesco a calcolare, signore.');
  }
}

// ===== APPS =====
function initApps() {
  $$('.app-btn').forEach(b => b.onclick = () => openExternal(b.dataset.url));
}
function openExternal(url) {
  if (isElectron) window.jarvis.openExternal(url);
  else window.open(url, '_blank');
}
function openAppByName(name) {
  const map = {
    'spotify': 'https://open.spotify.com',
    'youtube': 'https://www.youtube.com',
    'google': 'https://www.google.com',
    'gmail': 'https://mail.google.com',
    'github': 'https://github.com',
    'chatgpt': 'https://chatgpt.com',
    'chat gpt': 'https://chatgpt.com',
    'whatsapp': 'https://web.whatsapp.com',
    'twitter': 'https://twitter.com',
    'x': 'https://x.com',
    'reddit': 'https://www.reddit.com',
    'netflix': 'https://www.netflix.com',
    'amazon': 'https://www.amazon.it',
    'instagram': 'https://www.instagram.com',
    'maps': 'https://maps.google.com',
    'translate': 'https://translate.google.com',
    'discord': 'https://discord.com/app',
  };
  const key = Object.keys(map).find(k => name.toLowerCase().includes(k));
  if (key) {
    openExternal(map[key]);
    return reply(`Apro ${key}, signore.`);
  }
  openExternal(`https://www.google.com/search?q=${encodeURIComponent(name)}`);
  return reply(`Cerco ${name} sul web, signore.`);
}

// ===== NOTES =====
function initNotes() {
  state.notes = JSON.parse(localStorage.getItem('jarvis_notes') || '[]');
  renderNotes();
  $('#note-add').onclick = () => {
    const t = $('#note-input').value.trim();
    if (!t) return;
    addNote(t);
    $('#note-input').value = '';
  };
  $('#note-input').addEventListener('keydown', e => { if (e.key === 'Enter') $('#note-add').click(); });
}
function addNote(text) {
  state.notes.unshift({ id: Date.now().toString(36), text, ts: Date.now() });
  saveNotes(); renderNotes();
}
function delNote(id) {
  state.notes = state.notes.filter(n => n.id !== id);
  saveNotes(); renderNotes();
}
function saveNotes() { localStorage.setItem('jarvis_notes', JSON.stringify(state.notes)); }
function renderNotes() {
  const el = $('#notes-list');
  if (!state.notes.length) { el.innerHTML = '<div class="muted">Nessuna nota</div>'; return; }
  el.innerHTML = '';
  state.notes.slice(0, 8).forEach(n => {
    const d = document.createElement('div');
    d.className = 'note-item';
    d.innerHTML = `<span>${escapeHtml(n.text)}</span><button>✕</button>`;
    d.querySelector('button').onclick = () => delNote(n.id);
    el.appendChild(d);
  });
}
function escapeHtml(s) { return s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ===== TIMERS =====
function addTimer(secs, label) {
  const t = { id: Date.now().toString(36), end: Date.now() + secs * 1000, label, ringing: false };
  state.timers.push(t);
  renderTimers();
}
function renderTimers() {
  const el = $('#timers-list');
  if (!state.timers.length) { el.innerHTML = '<div class="muted">Nessuno</div>'; return; }
  el.innerHTML = '';
  state.timers.forEach(t => {
    const remaining = Math.max(0, Math.floor((t.end - Date.now()) / 1000));
    const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
    const ss = String(remaining % 60).padStart(2, '0');
    const d = document.createElement('div');
    d.className = 'timer-item' + (t.ringing ? ' ringing' : '');
    d.innerHTML = `<span>${t.label}</span><span>${mm}:${ss}</span>`;
    el.appendChild(d);
  });
}
setInterval(() => {
  let changed = false;
  state.timers.forEach(t => {
    if (!t.ringing && Date.now() >= t.end) {
      t.ringing = true; changed = true;
      speak(`Timer terminato, signore. ${t.label}.`);
      setTimeout(() => { state.timers = state.timers.filter(x => x.id !== t.id); renderTimers(); }, 8000);
    }
  });
  if (state.timers.length) renderTimers();
}, 1000);

// ===== QUICK CMDS =====
function initQuickCmds() {
  $$('.qc').forEach(b => b.onclick = () => sendMessage(b.dataset.cmd));
}

// ===== FOOTER STATS (animated mock) =====
function initFooterStats() {
  function bar(pct) {
    const n = Math.round(pct / 10);
    return '█'.repeat(n) + '░'.repeat(10 - n);
  }
  setInterval(() => {
    const cpu = 20 + Math.floor(Math.random() * 30);
    const ram = 35 + Math.floor(Math.random() * 25);
    $('#cpu-bar').textContent = `CPU ${bar(cpu)} ${cpu}%`;
    $('#ram-bar').textContent = `MEM ${bar(ram)} ${ram}%`;
  }, 1500);
}
