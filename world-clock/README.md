# NEURIX World Clock

A standalone digital clock dashboard for multiple time zones. Uses the browser's built-in `Intl.DateTimeFormat` and IANA time-zone data, so it needs no API key, external service, or network access.

## Features

- Live digital clocks with seconds, localized dates, and UTC offsets.
- Add or remove time zones from a curated list of cities.
- 12-hour and 24-hour time display.
- Saves clock selection and format preference in browser local storage.
- Daylight-saving changes are handled by the browser's time-zone database.

## Run locally

From the repository root, start a static server:

```sh
python -m http.server 8000
```

Open `http://localhost:8000/world-clock/`.

This is a standalone page. The NEURIX application source is not currently present in this repository, so it has not been integrated into the main app navigation.
