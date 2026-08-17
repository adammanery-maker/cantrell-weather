# Technical Notes

## Preferred data source
Use **Open-Meteo’s GEM API** as the simplest interface to Canadian Meteorological Centre / ECCC GEM model output.

Documentation:
- https://open-meteo.com/en/docs/gem-api
- https://open-meteo.com/en/docs
- https://open-meteo.com/en/pricing

ECCC HRDPS background:
- https://eccc-msc.github.io/open-data/msc-data/nwp_hrdps/readme_hrdps-datamart_en/

As verified August 16, 2026, Open-Meteo lists:

- **GEM HRDPS West (Experimental): 1 km, hourly, 2-day forecast, updated every 12 hours**
- **GEM HRDPS Continental: 2.5 km, hourly, 2-day forecast, updated every 6 hours**
- **GEM RDPS Regional: 10 km, hourly, 3.5-day forecast**
- **GEM Global: ~15 km, up to 10 days**

The ECCC operational HRDPS continental grid is 2.5 km and produces forecasts to 48 hours.

## Model approach
Prioritize local detail without making the implementation fragile.

Preferred logic:

1. For the first ~48 hours, favour **HRDPS West** for Calgary when the API supports it cleanly.
2. **HRDPS Continental** is the primary fallback for the same short-range period.
3. For later days, allow Open-Meteo’s GEM seamless/best-match approach to supply the longer-range GEM products.
4. If explicitly selecting models complicates the implementation or causes gaps, prefer a reliable **GEM seamless / best-match** response over complicated manual stitching.

The project goal is a useful personal forecast, not a meteorological model-comparison dashboard.

## Location setup
The address is fixed:

**723 Cantrell Drive SW, Calgary, AB T2W 1W9**

During implementation:

1. Geocode the address once using a trustworthy geocoder.
2. Verify the returned point is actually on/at the property in Canyon Meadows.
3. Save the verified WGS84 latitude/longitude in configuration.
4. Do not geocode the address on every page load.

Do not guess the coordinates from the postal code or neighbourhood centroid.

Open-Meteo accepts WGS84 `latitude` and `longitude`. It may select a nearby model grid cell rather than the literal requested coordinate; this is expected. Its documentation notes that terrain-aware land-cell selection and elevation adjustment can be applied.

## Time and units
Use:

- `timezone=America/Edmonton` (or `timezone=auto` only if this reliably resolves to the same result)
- Celsius
- km/h
- millimetres
- 24-hour or 12-hour display is a UI choice; use familiar local formatting

Daylight-saving transitions must be handled by the timezone rather than by hardcoding UTC-6 or UTC-7.

## Weather variables
Keep the API request focused.

### Current
Request the equivalents of:

- `temperature_2m`
- `apparent_temperature`
- `relative_humidity_2m`
- `weather_code`
- `precipitation`
- `rain`
- `showers`
- `snowfall`
- `wind_speed_10m`
- `wind_direction_10m`
- `wind_gusts_10m`

### Hourly
Request:

- `temperature_2m`
- `apparent_temperature` if desired
- `weather_code`
- `precipitation`
- `rain`
- `showers`
- `snowfall`
- `precipitation_probability` when available in the chosen response/model path
- `wind_speed_10m`
- `wind_direction_10m`
- `wind_gusts_10m`
- `relative_humidity_2m` only if useful in the UI

### Daily
Request:

- `weather_code`
- `temperature_2m_max`
- `temperature_2m_min`
- `precipitation_sum`
- `rain_sum`
- `snowfall_sum`
- `wind_speed_10m_max`
- `wind_gusts_10m_max`

Do not request dozens of unused fields.

## Refresh behaviour
A personal weather page does not need aggressive polling.

Recommended:

- Fetch on page load.
- Provide a small manual refresh control if useful.
- If kept open, refresh approximately every 15–30 minutes.
- Avoid repeated requests every minute.

## API/licence considerations
As verified August 16, 2026, Open-Meteo’s free API permits non-commercial use under its stated limits (currently less than 10,000 calls/day) and requires attribution under CC BY 4.0.

Include visible attribution such as:

**Weather data: Open-Meteo; GEM model data from Environment and Climate Change Canada / Canadian Meteorological Centre.**

If the page later becomes commercial, re-check Open-Meteo licensing/pricing before relying on the free endpoint.

## Reliability/error behaviour
If the forecast request fails:

- Keep the existing forecast visible if cached in the browser.
- Clearly show that it may be stale and display the last successful update time.
- If no data has ever loaded, show a short error with a Retry button.
- Do not display fabricated/default weather values.

A small `localStorage` cache is sufficient; no database is needed.

## Optional future addition — not MVP
For “what is happening right now,” a nearby high-quality personal weather station or official observation could eventually complement model-derived current conditions.

Do not include this in the initial build unless it is genuinely easy and reliable. The MVP should remain a forecast page based on the fixed address/coordinates.
