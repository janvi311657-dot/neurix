# NEURIX Weather & World Clock

A dependency-free, browser-only add-on for the NEURIX local application.

## Features

- Free weather geocoding and forecasts from Open-Meteo
- No API key or paid account
- New York, London and Tokyo world clocks
- Responsive layout
- Loading and error states
- Uses the browser's IANA timezone database

## Use

Include `weather_clock.js` and the `weather-clock.html` demo:

```html
<script src="weather_clock.js"></script>
<script>NEURIXWeatherClock.init(document);</script>
```

Open `weather-clock.html` through a local HTTP server. This module makes HTTPS requests only to:

- `https://geocoding-api.open-meteo.com`
- `https://api.open-meteo.com`

No credentials or personal information are stored.
