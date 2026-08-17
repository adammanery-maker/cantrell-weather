# Cantrell Weather — Antigravity Handoff

## Goal
Build a very simple personal weather page for one fixed location:

**723 Cantrell Drive SW, Calgary, Alberta, T2W 1W9**  
Neighbourhood: **Canyon Meadows**  
Timezone: **America/Edmonton**  
Units: **°C, km/h, mm**

The point of the project is to give a more locally relevant forecast than a generic “Calgary” forecast by requesting forecast data for the coordinates of this specific address and favouring Environment and Climate Change Canada’s high-resolution GEM/HRDPS forecast data.

This does **not** mean the forecast is literally resolved to one house. Numerical weather models use grid cells. The address is used to select the most locally relevant grid point/model data.

## Desired product
A lightweight, mobile-friendly page that can be bookmarked and opened quickly.

It should show:

1. **Current / near-current conditions**
   - Temperature
   - Feels-like temperature
   - Weather condition
   - Humidity
   - Wind speed + direction
   - Wind gusts
   - Current precipitation, where available

2. **Next 12–24 hours**
   - Hour
   - Weather icon/condition
   - Temperature
   - Precipitation amount and/or probability when supported
   - Wind + gusts

3. **Daily outlook**
   - Keep this compact
   - Date/day
   - Condition
   - High / low
   - Precipitation
   - Maximum wind/gust if useful

4. **Data/status line**
   - Last updated time
   - Forecast source/model where practical
   - Required Open-Meteo attribution

## Keep it simple
Do **not** add these unless they become necessary later:

- User accounts
- Database
- Location search
- Maps
- Push notifications
- Historical weather
- AI-generated summaries
- Complex charts
- Multiple pages
- A heavy application framework if plain HTML/CSS/JS is sufficient

A single responsive page is preferred.

## Important privacy note
This is intended as a personal page. If it is deployed publicly, avoid prominently displaying the full home address unless explicitly desired.

Using exact latitude/longitude in client-side code also means those coordinates can be inspected by visitors. If that matters, either:

- display only **Canyon Meadows, Calgary**, while accepting that the coordinates remain discoverable in client code; or
- proxy the weather request through a small server/serverless function so the coordinates are not shipped directly to the browser.

Do not add a backend solely for this reason unless privacy is a concern.

## Definition of success
When Adam opens the page, he should immediately be able to answer:

- What is it like outside now?
- What will the next few hours be like at this part of Calgary?
- Is rain/snow likely soon?
- How strong will the wind/gusts be?
- What does the next several days look like?

The page should load quickly and require zero interaction to reach those answers.
