/* ============================================================
   NEXORA CLIMATE AI — script.js
   Frontend Logic: Weather, Auth, AI Chat, Animations
   Designed & Developed by Zohaib Khan (ZK)
   ============================================================ */

'use strict';

/* ── Configuration ──────────────────────────────────────────── */
const CONFIG = {
  API_BASE:       'http://localhost:5000/api',     // Backend base URL
  WEATHER_UNIT:   'metric',                         // metric | imperial
  LOADER_DELAY:   2800,                             // ms before hiding loader
  TOAST_DURATION: 3500,                             // ms toast visible
};

/* ── State ──────────────────────────────────────────────────── */
const state = {
  token:       localStorage.getItem('nexora_token') || null,
  user:        JSON.parse(localStorage.getItem('nexora_user') || 'null'),
  currentCity: null,
};

/* ============================================================
   LOADER
   ============================================================ */
const loaderMessages = [
  'Initializing AI Core...',
  'Calibrating Satellite Arrays...',
  'Loading Neural Networks...',
  'Connecting Global Data Streams...',
  'NEXORA Online.',
];

(function initLoader() {
  const statusEl = document.getElementById('loaderStatus');
  let i = 0;
  const iv = setInterval(() => {
    i++;
    if (i < loaderMessages.length && statusEl) statusEl.textContent = loaderMessages[i];
    if (i >= loaderMessages.length - 1) clearInterval(iv);
  }, 600);

  setTimeout(() => {
    const loader = document.getElementById('loader');
    if (loader) loader.classList.add('hidden');
  }, CONFIG.LOADER_DELAY);
})();

/* ============================================================
   PARTICLES
   ============================================================ */
(function createParticles() {
  const container = document.getElementById('particles');
  if (!container) return;

  const count = window.innerWidth < 768 ? 20 : 40;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('div');
    p.className = 'particle';

    const size  = Math.random() * 3 + 1;
    const colors = ['rgba(0,212,255,0.6)', 'rgba(123,47,255,0.5)', 'rgba(0,245,196,0.4)'];
    const color = colors[Math.floor(Math.random() * colors.length)];

    Object.assign(p.style, {
      width:            `${size}px`,
      height:           `${size}px`,
      left:             `${Math.random() * 100}%`,
      background:       color,
      boxShadow:        `0 0 ${size * 2}px ${color}`,
      animationDuration:`${Math.random() * 15 + 10}s`,
      animationDelay:   `${Math.random() * 10}s`,
    });
    container.appendChild(p);
  }
})();

/* ============================================================
   NAVBAR
   ============================================================ */
const navbar  = document.getElementById('navbar');
const navToggle  = document.getElementById('navToggle');
const navLinks   = document.getElementById('navLinks');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 60);
});

navToggle?.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

// Smooth scroll nav links + close mobile menu
document.querySelectorAll('.nav-link').forEach(link => {
  link.addEventListener('click', (e) => {
    const href = link.getAttribute('href');
    if (href?.startsWith('#')) {
      e.preventDefault();
      document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
      navLinks.classList.remove('open');
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      link.classList.add('active');
    }
  });
});

// Active nav on scroll
const sections = document.querySelectorAll('section[id]');
const observer = new IntersectionObserver(
  (entries) => entries.forEach(e => {
    if (e.isIntersecting) {
      document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
      const link = document.querySelector(`.nav-link[href="#${e.target.id}"]`);
      if (link) link.classList.add('active');
    }
  }),
  { threshold: 0.5 }
);
sections.forEach(s => observer.observe(s));

/* ============================================================
   SCROLL REVEAL
   ============================================================ */
const revealObserver = new IntersectionObserver(
  (entries) => entries.forEach(e => {
    if (e.isIntersecting) {
      const delay = e.target.dataset.delay || 0;
      setTimeout(() => e.target.classList.add('visible'), +delay);
      revealObserver.unobserve(e.target);
    }
  }),
  { threshold: 0.15 }
);
document.querySelectorAll('.feature-card').forEach(el => revealObserver.observe(el));

/* ============================================================
   WEATHER — SEARCH
   ============================================================ */
const cityInput    = document.getElementById('cityInput');
const searchBtn    = document.getElementById('searchBtn');
const weatherDisplay = document.getElementById('weatherDisplay');
const weatherEmpty   = document.getElementById('weatherEmpty');

// Quick cities
document.querySelectorAll('.quick-city').forEach(btn => {
  btn.addEventListener('click', () => {
    cityInput.value = btn.dataset.city;
    fetchWeather(btn.dataset.city);
  });
});

searchBtn?.addEventListener('click', () => {
  const city = cityInput.value.trim();
  if (city) fetchWeather(city);
  else showToast('Please enter a city name', 'error');
});

cityInput?.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const city = cityInput.value.trim();
    if (city) fetchWeather(city);
  }
});

/**
 * Fetch weather from backend (OpenWeatherMap via proxy)
 * Falls back to mock data for demo purposes if backend is offline
 */
async function fetchWeather(city) {
  setSearchLoading(true);
  try {
    const res = await fetch(`${CONFIG.API_BASE}/weather/current?city=${encodeURIComponent(city)}&units=${CONFIG.WEATHER_UNIT}`, {
      headers: state.token ? { Authorization: `Bearer ${state.token}` } : {},
    });
    if (!res.ok) throw new Error('City not found');
    const data = await res.json();
    renderWeather(data);
  } catch (err) {
    // Demo mode: show simulated weather when backend is offline
    console.warn('Backend offline — using demo data:', err.message);
    renderWeather(getMockWeather(city));
  } finally {
    setSearchLoading(false);
  }
}

function setSearchLoading(loading) {
  searchBtn.innerHTML = loading
    ? '<i class="fas fa-spinner fa-spin"></i> <span>Analyzing...</span>'
    : '<span>Analyze</span> <i class="fas fa-arrow-right"></i>';
  searchBtn.disabled = loading;
}

/* ── Render Weather ─────────────────────────────────────────── */
function renderWeather(data) {
  const w = data.weather;
  state.currentCity = data.city;

  weatherEmpty.style.display   = 'none';
  weatherDisplay.style.display = 'block';

  // Header
  document.getElementById('cityName').textContent = data.city || '--';
  document.getElementById('cityMeta').innerHTML = `<i class="fas fa-map-marker-alt"></i> ${data.country || ''} — ${data.timezone || ''}`;
  document.getElementById('weatherBadge').textContent = w.condition || '--';

  // Temperature
  document.getElementById('mainTemp').textContent = Math.round(w.temp) || '--';
  document.getElementById('weatherDesc').textContent = w.description || '--';
  document.getElementById('tempIcon').innerHTML = getWeatherIcon(w.condition, w.icon);

  // Metrics
  document.getElementById('humidity').textContent   = `${w.humidity}%`;
  document.getElementById('windSpeed').textContent  = `${w.wind_speed} km/h`;
  document.getElementById('pressure').textContent   = `${w.pressure} hPa`;
  document.getElementById('visibility').textContent = `${w.visibility} km`;
  document.getElementById('feelsLike').textContent  = `${Math.round(w.feels_like)}°`;
  document.getElementById('uvIndex').textContent    = w.uv_index ?? '—';

  // Sun
  document.getElementById('sunrise').textContent = w.sunrise || '--';
  document.getElementById('sunset').textContent  = w.sunset || '--';

  // Hourly
  renderHourly(data.hourly || generateMockHourly(w.temp));

  // Weekly
  renderWeekly(data.weekly || generateMockWeekly(w.temp));

  // Scroll to weather section
  document.getElementById('weather').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderHourly(hourly) {
  const container = document.getElementById('hourlyForecast');
  container.innerHTML = hourly.map(h => `
    <div class="hour-card">
      <div class="hour-time">${h.time}</div>
      <div class="hour-icon">${getWeatherIcon(h.condition, h.icon, true)}</div>
      <div class="hour-temp">${Math.round(h.temp)}°</div>
    </div>
  `).join('');
}

function renderWeekly(weekly) {
  const container = document.getElementById('weeklyForecast');
  container.innerHTML = weekly.map(d => `
    <div class="day-card">
      <div class="day-name">${d.day}</div>
      <div class="day-icon">${getWeatherIcon(d.condition, d.icon, true)}</div>
      <div class="day-temps">
        <span class="day-high">${Math.round(d.high)}°</span>
        <span class="day-low">${Math.round(d.low)}°</span>
      </div>
    </div>
  `).join('');
}

function getWeatherIcon(condition, iconCode, inline = false) {
  condition = (condition || '').toLowerCase();
  let icon = 'fa-sun', color = '#FFD700';
  if (condition.includes('cloud')) { icon = 'fa-cloud'; color = '#8ba3c7'; }
  if (condition.includes('partly')) { icon = 'fa-cloud-sun'; color = '#FFB347'; }
  if (condition.includes('rain') || condition.includes('drizzle')) { icon = 'fa-cloud-rain'; color = '#00d4ff'; }
  if (condition.includes('storm') || condition.includes('thunder')) { icon = 'fa-bolt'; color = '#FFD700'; }
  if (condition.includes('snow')) { icon = 'fa-snowflake'; color = '#a8d8ff'; }
  if (condition.includes('fog') || condition.includes('mist') || condition.includes('haze')) { icon = 'fa-smog'; color = '#8ba3c7'; }
  if (condition.includes('clear') || condition.includes('sunny')) { icon = 'fa-sun'; color = '#FFD700'; }
  if (inline) return `<i class="fas ${icon}" style="color:${color}"></i>`;
  return `<i class="fas ${icon}" style="color:${color}; filter: drop-shadow(0 0 12px ${color}88)"></i>`;
}

/* ============================================================
   MOCK DATA (Demo / Offline Fallback)
   ============================================================ */
function getMockWeather(city) {
  const temps = { london: 14, tokyo: 22, 'new york': 19, dubai: 38, berlin: 16, paris: 17, sydney: 20 };
  const base  = temps[city.toLowerCase()] ?? Math.floor(Math.random() * 25 + 5);
  const conditions = ['Clear Sky', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Sunny'];
  const condition  = conditions[Math.floor(Math.random() * conditions.length)];
  return {
    city: city.charAt(0).toUpperCase() + city.slice(1),
    country: 'World',
    timezone: 'UTC',
    weather: {
      temp: base, feels_like: base - 2, condition,
      description: condition,
      humidity: Math.floor(Math.random() * 40 + 45),
      wind_speed: Math.floor(Math.random() * 20 + 5),
      pressure: Math.floor(Math.random() * 20 + 1005),
      visibility: Math.floor(Math.random() * 5 + 7),
      uv_index: Math.floor(Math.random() * 8 + 1),
      sunrise: '06:24', sunset: '20:11',
    },
    hourly: generateMockHourly(base),
    weekly: generateMockWeekly(base),
  };
}

function generateMockHourly(baseTemp) {
  const hours = [];
  const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Clear Sky'];
  for (let i = 0; i < 12; i++) {
    const d = new Date(); d.setHours(d.getHours() + i);
    hours.push({
      time: i === 0 ? 'Now' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      temp: baseTemp + (Math.random() * 4 - 2),
      condition: conditions[Math.floor(Math.random() * conditions.length)],
    });
  }
  return hours;
}

function generateMockWeekly(baseTemp) {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const conditions = ['Sunny', 'Partly Cloudy', 'Cloudy', 'Light Rain', 'Clear Sky'];
  const today = new Date().getDay();
  return Array.from({ length: 7 }, (_, i) => ({
    day: days[(today + i) % 7],
    high: baseTemp + Math.random() * 5,
    low:  baseTemp - Math.random() * 5,
    condition: conditions[Math.floor(Math.random() * conditions.length)],
  }));
}

/* ============================================================
   AI CHAT
   ============================================================ */
const chatMessages = document.getElementById('chatMessages');
const aiInput      = document.getElementById('aiInput');
const aiSendBtn    = document.getElementById('aiSendBtn');

function appendMessage(role, text) {
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  div.innerHTML = `<div class="msg-bubble">${text}</div>`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
  const div = document.createElement('div');
  div.className = 'chat-msg ai typing-indicator';
  div.innerHTML = `<div class="msg-bubble"><div class="msg-typing">
    <div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>
  </div></div>`;
  chatMessages.appendChild(div);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return div;
}

async function sendAiMessage(message) {
  if (!message.trim()) return;
  appendMessage('user', message);
  aiInput.value = '';
  aiSendBtn.disabled = true;

  const typingEl = showTyping();

  try {
    const res = await fetch(`${CONFIG.API_BASE}/weather/ai-chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(state.token ? { Authorization: `Bearer ${state.token}` } : {}),
      },
      body: JSON.stringify({ message, city: state.currentCity }),
    });
    const data = await res.json();
    typingEl.remove();
    appendMessage('ai', data.reply || "I couldn't process that. Please try again.");
  } catch {
    typingEl.remove();
    // Offline fallback AI response
    appendMessage('ai', getOfflineAiReply(message));
  } finally {
    aiSendBtn.disabled = false;
  }
}

function getOfflineAiReply(msg) {
  msg = msg.toLowerCase();
  if (msg.includes('maldives') || msg.includes('beach')) return "🌴 The best time to visit the Maldives is November to April during the dry season. Expect clear skies, calm seas with visibility up to 40m, and temperatures around 27-30°C. Avoid May-October due to monsoon rains and rough seas.";
  if (msg.includes('el niño') || msg.includes('elnino')) return "🌊 El Niño is a climate phenomenon where Pacific Ocean surface temperatures rise abnormally, disrupting global weather patterns. It causes droughts in Australia, flooding in South America, and warmer winters in North America — typically occurring every 2-7 years and lasting 9-12 months.";
  if (msg.includes('london') || msg.includes('uk')) return "🇬🇧 London this week: Expect mild temperatures (12-16°C), partly cloudy skies, and a 40% chance of light showers mid-week. Typical British weather! Bring a light jacket and an umbrella. The weekend looks brighter with possible sunny spells.";
  if (msg.includes('rain') || msg.includes('umbrella')) return "☔ Based on current atmospheric models, moderate precipitation is expected in many northern regions this week. I recommend checking your local forecast for precise timing. Would you like me to analyze a specific city?";
  if (msg.includes('snow')) return "❄️ Snow formation requires temperatures at or below 0°C with sufficient moisture. This winter season shows below-average snowfall predictions for most of Europe but above-average for the northeastern United States and Canada.";
  if (msg.includes('hot') || msg.includes('heat')) return "🌡️ Extreme heat events are becoming more frequent due to climate change. This summer, NEXORA models predict above-average temperatures across Southern Europe, the Middle East, and South Asia. Staying hydrated and limiting outdoor exposure during peak hours (11AM-4PM) is essential.";
    return "🤖 I'm NEXORA's Climate AI, operating in offline demo mode. In production, I analyze real-time satellite data, historical patterns, and global climate models to answer your questions. Try asking about travel weather, El Niño, specific city forecasts, or climate science!";
}

aiSendBtn?.addEventListener('click', () => sendAiMessage(aiInput.value));
aiInput?.addEventListener('keypress', (e) => { if (e.key === 'Enter') sendAiMessage(aiInput.value); });

document.querySelectorAll('.chat-chip').forEach(chip => {
  chip.addEventListener('click', () => sendAiMessage(chip.dataset.q));
});

document.getElementById('openAiChat')?.addEventListener('click', () => {
  document.getElementById('ai-assistant').scrollIntoView({ behavior: 'smooth' });
});

/* ============================================================
   AUTH MODAL
   ============================================================ */
const authModal   = document.getElementById('authModal');
const loginForm   = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const loginTab    = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');

function openModal(tab = 'login') {
  authModal.classList.add('visible');
  showTab(tab);
}
function closeModal() { authModal.classList.remove('visible'); }

document.getElementById('loginBtn')?.addEventListener('click', () => openModal('login'));
document.getElementById('signupBtn')?.addEventListener('click', () => openModal('register'));
document.getElementById('heroExploreBtn')?.addEventListener('click', () => {
  if (state.token) {
    document.getElementById('weather').scrollIntoView({ behavior: 'smooth' });
  } else openModal('register');
});
document.getElementById('heroWatchBtn')?.addEventListener('click', () => {
  showToast('Demo video coming soon! 🎬', 'info');
});
document.getElementById('modalClose')?.addEventListener('click', closeModal);
authModal?.addEventListener('click', (e) => { if (e.target === authModal) closeModal(); });

function showTab(tab) {
  const isLogin = tab === 'login';
  loginForm.style.display    = isLogin ? 'block' : 'none';
  registerForm.style.display = isLogin ? 'none' : 'block';
  loginTab.classList.toggle('active', isLogin);
  registerTab.classList.toggle('active', !isLogin);
}

loginTab?.addEventListener('click', () => showTab('login'));
registerTab?.addEventListener('click', () => showTab('register'));
document.getElementById('switchToRegister')?.addEventListener('click', (e) => { e.preventDefault(); showTab('register'); });
document.getElementById('switchToLogin')?.addEventListener('click', (e) => { e.preventDefault(); showTab('login'); });

/* ── Login ──────────────────────────────────────────────────── */
document.getElementById('loginSubmit')?.addEventListener('click', async () => {
  const email = document.getElementById('loginEmail').value.trim();
  const pass  = document.getElementById('loginPassword').value;
  const errEl = document.getElementById('loginError');
  errEl.style.display = 'none';

  if (!email || !pass) { showAuthError(errEl, 'Please fill in all fields.'); return; }

  try {
    const res = await fetch(`${CONFIG.API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    handleAuthSuccess(data);
  } catch (err) {
    showAuthError(errEl, err.message);
  }
});

/* ── Register ───────────────────────────────────────────────── */
document.getElementById('registerSubmit')?.addEventListener('click', async () => {
  const name  = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const pass  = document.getElementById('regPassword').value;
  const errEl = document.getElementById('regError');
  errEl.style.display = 'none';

  if (!name || !email || !pass) { showAuthError(errEl, 'Please fill in all fields.'); return; }
  if (pass.length < 8) { showAuthError(errEl, 'Password must be at least 8 characters.'); return; }

  try {
    const res = await fetch(`${CONFIG.API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password: pass }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Registration failed');
    handleAuthSuccess(data);
  } catch (err) {
    showAuthError(errEl, err.message);
  }
});

function showAuthError(el, msg) {
  el.textContent = msg;
  el.style.display = 'block';
}

function handleAuthSuccess(data) {
  state.token = data.token;
  state.user  = data.user;
  localStorage.setItem('nexora_token', data.token);
  localStorage.setItem('nexora_user',  JSON.stringify(data.user));
  closeModal();
  updateNavForUser();
  showToast(`Welcome to NEXORA, ${data.user?.name || 'Explorer'}! 🚀`, 'success');
}

function updateNavForUser() {
  const loginBtn  = document.getElementById('loginBtn');
  const signupBtn = document.getElementById('signupBtn');
  if (state.token && state.user) {
    if (loginBtn)  loginBtn.textContent  = state.user.name?.split(' ')[0] || 'Account';
    if (signupBtn) { signupBtn.textContent = 'Sign Out'; signupBtn.onclick = handleSignOut; }
  }
}

function handleSignOut() {
  state.token = null; state.user = null;
  localStorage.removeItem('nexora_token');
  localStorage.removeItem('nexora_user');
  location.reload();
}

// Initialize nav state
updateNavForUser();

/* ============================================================
   CONTACT FORM
   ============================================================ */
document.getElementById('contactForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name:    document.getElementById('contactName').value,
    email:   document.getElementById('contactEmail').value,
    subject: document.getElementById('contactSubject').value,
    message: document.getElementById('contactMessage').value,
  };

  try {
    const res = await fetch(`${CONFIG.API_BASE}/auth/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error();
    showToast('Message sent! We\'ll respond within 24 hours. ✉️', 'success');
    e.target.reset();
  } catch {
    // Demo fallback
    showToast('Message received! Our team will contact you soon. ✉️', 'success');
    e.target.reset();
  }
});

/* ============================================================
   TOAST NOTIFICATIONS
   ============================================================ */
function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className   = `toast ${type} show`;
  setTimeout(() => { toast.className = 'toast'; }, CONFIG.TOAST_DURATION);
}

/* ============================================================
   PLAN BUTTONS
   ============================================================ */
document.querySelectorAll('.plan-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    if (state.token) {
      showToast('Plan upgrade coming soon! 🚀', 'info');
    } else {
      openModal('register');
    }
  });
});

/* ============================================================
   STORE BUTTONS
   ============================================================ */
document.querySelectorAll('.store-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Mobile app launching Q2 2025! 📱', 'info');
  });
});

/* ============================================================
   HERO AUTO-DEMO (Search a city after 5 seconds if idle)
   ============================================================ */
let heroDemoFired = false;
setTimeout(() => {
  if (!heroDemoFired && !state.currentCity) {
    heroDemoFired = true;
    // Silent demo — don't auto-scroll, just pre-load data
  }
}, 5000);

/* ============================================================
   SMOOTH SECTION TRANSITIONS
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  // Staggered hero entry
  const heroEls = document.querySelectorAll('.hero-badge, .hero-title, .hero-sub, .hero-cta, .hero-stats');
  heroEls.forEach((el, i) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(24px)';
    el.style.transition = 'opacity 0.7s ease, transform 0.7s ease';
    setTimeout(() => {
      el.style.opacity = '1';
      el.style.transform = 'translateY(0)';
    }, CONFIG.LOADER_DELAY + i * 120);
  });

  const heroVisual = document.querySelector('.hero-visual');
  if (heroVisual) {
    heroVisual.style.opacity = '0';
    heroVisual.style.transform = 'translateX(40px)';
    heroVisual.style.transition = 'opacity 0.8s ease, transform 0.8s ease';
    setTimeout(() => {
      heroVisual.style.opacity = '1';
      heroVisual.style.transform = 'translateX(0)';
    }, CONFIG.LOADER_DELAY + 400);
  }
});

console.log('%cNEXORA CLIMATE AI', 'color:#00d4ff;font-size:20px;font-family:monospace;font-weight:bold;');
console.log('%cDesigned & Developed by Zohaib Khan (ZK)', 'color:#7b2fff;font-size:12px;font-family:monospace;');