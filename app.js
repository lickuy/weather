const API_KEY = '53f9d8e4213222cf517d86dc406d67fc';
const API_URL = 'https://api.openweathermap.org/data/2.5/weather';

const els = {
  status: document.getElementById('status'),
  card: document.getElementById('card'),
  temp: document.getElementById('temp'),
  summaryMain: document.getElementById('summaryMain'),
  summaryDesc: document.getElementById('summaryDesc'),
  location: document.getElementById('location'),
  feels: document.getElementById('feels'),
  humidity: document.getElementById('humidity'),
  pressure: document.getElementById('pressure'),
  wind: document.getElementById('wind'),
  clouds: document.getElementById('clouds'),
  updated: document.getElementById('updated'),
  refreshBtn: document.getElementById('refreshBtn'),
};

function setStatus(message, type = 'info') {
  els.status.textContent = message;
  els.status.className = 'status' + (type === 'loading' ? ' status--loading' : '') + (type === 'error' ? ' status--error' : '');
}

function toCelsius(kelvin) {
  return Math.round((kelvin - 273.15) * 10) / 10;
}

function formatWind(speed, deg) {
  const dirs = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  const i = Math.round(((deg ?? 0) % 360) / 22.5) % 16;
  return `${speed} m/s ${dirs[i]}`;
}

function formatTime(ts) {
  return new Date(ts * 1000).toLocaleString();
}

async function getPosition(options = { enableHighAccuracy: false, timeout: 10000, maximumAge: 0 }) {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new Error('Geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({ lat, lon, appid: API_KEY });
  const url = `${API_URL}?${params.toString()}`;
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Weather API error (${res.status}): ${text || res.statusText}`);
  }
  return res.json();
}

function renderWeather(data) {
  const { name, weather = [], main = {}, wind = {}, clouds = {}, dt } = data;
  const w = weather[0] || {};
  els.temp.textContent = toCelsius(main.temp);
  els.summaryMain.textContent = w.main || '—';
  els.summaryDesc.textContent = w.description || '—';
  els.location.textContent = name || 'Unknown location';
  els.feels.textContent = `${toCelsius(main.feels_like ?? main.temp)} °C`;
  els.humidity.textContent = `${main.humidity ?? '--'} %`;
  els.pressure.textContent = `${main.pressure ?? '--'} hPa`;
  els.wind.textContent = formatWind(wind.speed ?? '--', wind.deg);
  els.clouds.textContent = `${clouds.all ?? '--'} %`;
  els.updated.textContent = dt ? formatTime(dt) : '—';
  els.card.hidden = false;
}

function explainGeoError(err) {
  switch (err.code) {
    case 1: return 'Location permission denied.'; // PERMISSION_DENIED
    case 2: return 'Location unavailable.'; // POSITION_UNAVAILABLE
    case 3: return 'Location request timed out.'; // TIMEOUT
    default: return 'Unknown geolocation error.';
  }
}

async function load() {
  try {
    setStatus('Requesting your location…', 'loading');
    const pos = await getPosition();
    const { latitude: lat, longitude: lon } = pos.coords;

    setStatus('Fetching current weather…', 'loading');
    const data = await fetchWeather(lat, lon);

    renderWeather(data);
    setStatus('Weather updated.');
  } catch (err) {
    console.error(err);
    if ('code' in (err || {})) {
      setStatus(`${explainGeoError(err)} Please enable location services and try again.`, 'error');
    } else if (err?.message?.includes('Weather API error')) {
      setStatus(`Failed to fetch weather data. ${err.message}`, 'error');
    } else if (err?.name === 'TypeError') {
      setStatus('Network error. Check your connection and try again.', 'error');
    } else {
      setStatus('Unexpected error occurred. Try again.', 'error');
    }
  }
}

els.refreshBtn.addEventListener('click', () => {
  els.card.hidden = true;
  load();
});

// Auto-run on load
window.addEventListener('load', () => load());
