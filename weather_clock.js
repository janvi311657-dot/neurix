'use strict';

const NEURIXWeatherClock = (() => {
  const defaultClocks = [
    { name: 'New York', zone: 'America/New_York' },
    { name: 'London', zone: 'Europe/London' },
    { name: 'Tokyo', zone: 'Asia/Tokyo' }
  ];

  const weatherCodes = {
    0: 'Clear sky', 1: 'Mostly clear', 2: 'Partly cloudy', 3: 'Overcast',
    45: 'Fog', 48: 'Depositing rime fog', 51: 'Light drizzle', 53: 'Drizzle',
    55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain',
    71: 'Light snow', 73: 'Snow', 75: 'Heavy snow', 80: 'Rain showers',
    81: 'Rain showers', 82: 'Heavy rain showers', 95: 'Thunderstorm'
  };

  async function geocode(name, fetchImpl = fetch) {
    const url = new URL('https://geocoding-api.open-meteo.com/v1/search');
    url.searchParams.set('name', name);
    url.searchParams.set('count', '1');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Location search failed.');
    const data = await response.json();
    if (!data.results?.length) throw new Error('Location not found.');
    return data.results[0];
  }

  async function weather(latitude, longitude, fetchImpl = fetch) {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude', String(latitude));
    url.searchParams.set('longitude', String(longitude));
    url.searchParams.set('current', 'temperature_2m,weather_code');
    url.searchParams.set('temperature_unit', 'celsius');
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(10000) });
    if (!response.ok) throw new Error('Weather request failed.');
    return response.json();
  }

  async function loadWeather(document, name, fetchImpl = fetch) {
    const status = document.getElementById('weather-status');
    const result = document.getElementById('weather-result');
    status.textContent = 'Loading…';
    result.hidden = true;
    try {
      const place = await geocode(name, fetchImpl);
      const data = await weather(place.latitude, place.longitude, fetchImpl);
      const temperature = data.current?.temperature_2m;
      const code = data.current?.weather_code;
      if (!Number.isFinite(Number(temperature))) throw new Error('Weather data unavailable.');
      document.getElementById('place').textContent = [place.name, place.country].filter(Boolean).join(', ');
      document.getElementById('temperature').textContent = Math.round(Number(temperature));
      document.getElementById('condition').textContent = weatherCodes[code] || 'Local conditions';
      status.textContent = '';
      result.hidden = false;
      return data;
    } catch (error) {
      status.textContent = error.message || 'Could not load weather.';
      throw error;
    }
  }

  function formatClock(zone, date = new Date()) {
    const time = new Intl.DateTimeFormat('en-US', {
      timeZone: zone,
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    }).format(date);
    const dateText = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, weekday: 'short', month: 'short', day: 'numeric'
    }).format(date);
    return { time, date: dateText };
  }

  function renderClocks(document, clocks = defaultClocks) {
    const container = document.getElementById('clocks');
    container.replaceChildren();
    clocks.forEach(({ name, zone }) => {
      const card = document.createElement('article');
      card.className = 'clock';
      const label = document.createElement('span');
      label.className = 'muted';
      label.textContent = name;
      const time = document.createElement('strong');
      time.dataset.zone = zone;
      const date = document.createElement('span');
      date.className = 'muted';
      card.append(label, time, date);
      container.append(card);
    });
  }

  function updateClocks(document) {
    document.querySelectorAll('[data-zone]').forEach(element => {
      const formatted = formatClock(element.dataset.zone);
      element.textContent = formatted.time;
      const date = element.nextElementSibling;
      if (date) date.textContent = formatted.date;
    });
  }

  function init(document, options = {}) {
    renderClocks(document, options.clocks || defaultClocks);
    updateClocks(document);
    const timer = setInterval(() => updateClocks(document), 1000);
    const form = document.getElementById('weather-form');
    form.addEventListener('submit', event => {
      event.preventDefault();
      const input = document.getElementById('location');
      loadWeather(document, input.value.trim(), options.fetchImpl).catch(() => {});
    });
    loadWeather(document, document.getElementById('location').value, options.fetchImpl).catch(() => {});
    return () => clearInterval(timer);
  }

  return { geocode, weather, loadWeather, formatClock, renderClocks, updateClocks, init, weatherCodes };
})();

if (typeof module !== 'undefined') module.exports = NEURIXWeatherClock;
