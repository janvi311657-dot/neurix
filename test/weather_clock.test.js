'use strict';

const assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');

const widget = require('../weather_clock');

function jsonResponse(data) {
  return { ok: true, json: async () => data };
}

(async () => {
  assert.equal(widget.weatherCodes[0], 'Clear sky');

  let calls = 0;
  const fetchMock = async url => {
    calls++;
    const parsed = new URL(url);
    if (parsed.hostname === 'geocoding-api.open-meteo.com') {
      return jsonResponse({ results: [{ name: 'New York', country: 'United States', latitude: 40.7128, longitude: -74.006 }] });
    }
    return jsonResponse({ current: { temperature_2m: 21.4, weather_code: 1 } });
  };

  const dom = new JSDOM(`<!doctype html><body>
    <form id="weather-form"><input id="location" value="New York"></form>
    <p id="weather-status"></p><div id="weather-result" hidden>
      <strong id="place"></strong><span id="temperature"></span><span id="condition"></span>
    </div><div id="clocks"></div>
  </body>`);

  await widget.loadWeather(dom.window.document, 'New York', fetchMock);
  assert.equal(calls, 2);
  assert.equal(dom.window.document.getElementById('place').textContent, 'New York, United States');
  assert.equal(dom.window.document.getElementById('temperature').textContent, '21');

  widget.renderClocks(dom.window.document);
  assert.equal(dom.window.document.querySelectorAll('.clock').length, 3);
  const clock = widget.formatClock('Asia/Tokyo', new Date('2026-11-30T12:00:00Z'));
  assert.match(clock.time, /^\d{2}:\d{2}:\d{2}$/);

  await assert.rejects(widget.weather(40, -74, async () => ({ ok: false })), /Weather request failed/);

  console.log('PASS weather and world-clock module tests');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
