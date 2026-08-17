# UI and Acceptance Criteria

## Visual direction
Simple, clean and information-first. Think “personal weather dashboard,” not a commercial weather portal.

Mobile is important because this will often be checked quickly.

Suggested vertical order:

### Header
**Cantrell Weather**

Secondary label:
**Canyon Meadows, Calgary**

The full street address does not need to be shown in the interface.

### Current conditions card
Make the temperature visually dominant.

Example structure:

> 17°C  ·  Partly Cloudy  
> Feels like 16°C  
> Humidity 54%  
> SW 14 km/h · Gusts 23 km/h

The exact values are live data; this is only the layout concept.

### Hourly forecast
Horizontal scroll on mobile or a compact responsive row/list.

Each hour needs only:

- time
- condition/icon
- temperature
- precipitation
- wind/gust

Show roughly the next **12 hours by default**. Up to 24 is acceptable if the design remains uncluttered.

### Daily forecast
Compact cards or rows for the available multi-day forecast.

Each day:

- day/date
- condition/icon
- high / low
- rain/snow summary
- optional wind/gust

### Footer/status
Small and unobtrusive:

- Last updated: [local time]
- Source/model label if known
- Attribution

## Weather icons
Use a small, consistent icon set mapped from WMO/Open-Meteo weather codes.

Do not rely on emoji if a lightweight proper weather-icon set is readily available, but do not introduce a heavy dependency just for icons.

## Wind direction
Translate degrees into a human-readable compass direction (N, NE, E, SE, S, SW, W, NW) while retaining speed in km/h.

## Precipitation presentation
Avoid implying more certainty than the data supports.

Where available, distinguish:

- probability: `%`
- forecast amount: `mm`
- snowfall: `cm`

Do not label a precipitation amount as a probability or vice versa.

## Model transparency
Some “current” values from Open-Meteo are model-based rather than a thermometer physically at the house. Avoid labelling them as an on-property sensor reading.

A short unobtrusive note such as **Local model forecast for Canyon Meadows** is sufficient.

## Acceptance checklist
The MVP is complete when all of the following work:

- [ ] Page is permanently configured for 723 Cantrell Drive SW / verified coordinates.
- [ ] User does not need to enter a location.
- [ ] Times display correctly for Calgary using `America/Edmonton`.
- [ ] Temperatures are Celsius.
- [ ] Wind is km/h.
- [ ] Precipitation is mm; snow is shown appropriately.
- [ ] Current conditions are visible without scrolling on a typical phone.
- [ ] Next 12 hours are easy to scan.
- [ ] Multi-day outlook is available below.
- [ ] Wind gusts are included, not only sustained wind.
- [ ] Rain/snow information is included.
- [ ] “Last updated” is shown.
- [ ] Loading state is clear.
- [ ] API failure does not show fake weather data.
- [ ] Open-Meteo/source attribution is visible.
- [ ] Layout works on desktop and mobile.
- [ ] No database/account/location-search functionality has been added.

## Nice-to-have only after MVP
If there is extra time and it remains simple:

- Colour or icon emphasis for rain/snow hours
- Sunrise/sunset
- UV index from a suitable source
- A tiny “next precipitation” summary
- Installable PWA/home-screen shortcut

These are not requirements for the first version.
