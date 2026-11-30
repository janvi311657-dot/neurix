# NEURIX Weather Dashboard

A standalone responsive weather dashboard that uses the public Open-Meteo Geocoding and Forecast APIs. No API key or account is required.

## Features

- Search by city or use browser geolocation (location permission is optional).
- Current conditions, feels-like temperature, humidity, wind, UV index, precipitation, sunrise/sunset, and daily high/low.
- Seven-day forecast and Celsius/Fahrenheit switching.
- Responsive layout and clear API/network error states.

## Run locally

From the repository root, start any static file server, for example:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000/weather-dashboard/`. Geolocation generally requires localhost or HTTPS. The dashboard contacts `geocoding-api.open-meteo.com` and `api.open-meteo.com` directly from the browser.

Weather data is provided by [Open-Meteo](https://open-meteo.com/). Review its current attribution and usage terms before public production use.

## Integration note

This repository currently contains setup documentation but not the NEURIX application source (`index.html`/`server.js`). This feature is therefore added as a standalone page under `weather-dashboard/`; it has not been wired into the NEURIX navigation yet.
