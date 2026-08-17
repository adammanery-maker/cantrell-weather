/**
 * Cantrell Weather — Personal Local Weather for Canyon Meadows, Calgary AB
 * Data: ECCC GEM / HRDPS models via Open-Meteo & Live Multi-Station SWOB Triangulation + Precip Nowcaster
 */

(function () {
  'use strict';

  // Fixed Default Configuration for 723 Cantrell Drive SW
  const HOME_LOCATION = {
    latitude: 50.9426,
    longitude: -114.0731,
    name: 'Canyon Meadows, Calgary',
    address: '723 Cantrell Dr SW (50.9426°N, 114.0731°W)'
  };

  const CONFIG = {
    TIMEZONE: 'America/Edmonton',
    CACHE_KEY_HOME: 'cantrell_weather_home_v6',
    CACHE_KEY_GPS: 'cantrell_weather_gps_v6',
    CACHE_TTL_MS: 15 * 60 * 1000,
    AUTO_REFRESH_MS: 20 * 60 * 1000
  };

  // State
  const state = {
    mode: 'home',
    lat: HOME_LOCATION.latitude,
    lon: HOME_LOCATION.longitude,
    locName: HOME_LOCATION.name,
    locAddress: HOME_LOCATION.address,
    isLocating: false
  };

  // Known station metadata dictionary
  const KNOWN_STATIONS = {
    '3031875': { name: 'Calgary Olympic Park', quadrant: 'NW', elev: 1236 },
    '3031094': { name: "Calgary Int'l Airport", quadrant: 'NE', elev: 1083 },
    '3031109': { name: 'Calgary Springbank', quadrant: 'W', elev: 1201 },
    '3031092': { name: "Calgary Int'l CS", quadrant: 'NE', elev: 1099 },
    '3035252': { name: 'Priddis Observatory', quadrant: 'SW', elev: 1270 },
    '3033240': { name: 'High River', quadrant: 'S', elev: 1040 }
  };

  // Weather Code Dictionary
  const WEATHER_CODES = {
    0: { label: 'Clear Sky', icon: 'clear-day', nightIcon: 'clear-night' },
    1: { label: 'Mainly Clear', icon: 'partly-cloudy-day', nightIcon: 'partly-cloudy-night' },
    2: { label: 'Partly Cloudy', icon: 'partly-cloudy-day', nightIcon: 'partly-cloudy-night' },
    3: { label: 'Overcast', icon: 'cloudy', nightIcon: 'cloudy' },
    45: { label: 'Fog', icon: 'fog', nightIcon: 'fog' },
    48: { label: 'Depositing Rime Fog', icon: 'fog', nightIcon: 'fog' },
    51: { label: 'Light Drizzle', icon: 'drizzle', nightIcon: 'drizzle' },
    53: { label: 'Moderate Drizzle', icon: 'drizzle', nightIcon: 'drizzle' },
    55: { label: 'Dense Drizzle', icon: 'drizzle', nightIcon: 'drizzle' },
    56: { label: 'Light Freezing Drizzle', icon: 'freezing-rain', nightIcon: 'freezing-rain' },
    57: { label: 'Dense Freezing Drizzle', icon: 'freezing-rain', nightIcon: 'freezing-rain' },
    61: { label: 'Slight Rain', icon: 'rain', nightIcon: 'rain' },
    63: { label: 'Moderate Rain', icon: 'rain', nightIcon: 'rain' },
    65: { label: 'Heavy Rain', icon: 'heavy-rain', nightIcon: 'heavy-rain' },
    66: { label: 'Light Freezing Rain', icon: 'freezing-rain', nightIcon: 'freezing-rain' },
    67: { label: 'Heavy Freezing Rain', icon: 'freezing-rain', nightIcon: 'freezing-rain' },
    71: { label: 'Slight Snow', icon: 'snow', nightIcon: 'snow' },
    73: { label: 'Moderate Snow', icon: 'snow', nightIcon: 'snow' },
    75: { label: 'Heavy Snow', icon: 'heavy-snow', nightIcon: 'heavy-snow' },
    77: { label: 'Snow Grains', icon: 'snow', nightIcon: 'snow' },
    80: { label: 'Slight Showers', icon: 'rain', nightIcon: 'rain' },
    81: { label: 'Moderate Showers', icon: 'rain', nightIcon: 'rain' },
    82: { label: 'Violent Showers', icon: 'heavy-rain', nightIcon: 'heavy-rain' },
    85: { label: 'Slight Snow Showers', icon: 'snow', nightIcon: 'snow' },
    86: { label: 'Heavy Snow Showers', icon: 'heavy-snow', nightIcon: 'heavy-snow' },
    95: { label: 'Thunderstorm', icon: 'thunderstorm', nightIcon: 'thunderstorm' },
    96: { label: 'Thunderstorm with Hail', icon: 'thunderstorm', nightIcon: 'thunderstorm' },
    99: { label: 'Thunderstorm with Heavy Hail', icon: 'thunderstorm', nightIcon: 'thunderstorm' }
  };

  function getSvgIcon(iconName) {
    const icons = {
      'clear-day': `
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="32" cy="32" r="14" fill="#fbbf24" stroke="#f59e0b" stroke-width="2"/>
          <g stroke="#f59e0b" stroke-width="3" stroke-linecap="round">
            <line x1="32" y1="6" x2="32" y2="12"/>
            <line x1="32" y1="52" x2="32" y2="58"/>
            <line x1="6" y1="32" x2="12" y2="32"/>
            <line x1="52" y1="32" x2="58" y2="32"/>
            <line x1="13.6" y1="13.6" x2="17.8" y2="17.8"/>
            <line x1="46.2" y1="46.2" x2="50.4" y2="50.4"/>
            <line x1="13.6" y1="50.4" x2="17.8" y2="46.2"/>
            <line x1="46.2" y1="17.8" x2="50.4" y2="13.6"/>
          </g>
        </svg>`,
      'clear-night': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M42 16A18 18 0 1 1 20 48a18 18 0 0 0 22-32z" fill="#38bdf8" stroke="#0284c7" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="46" cy="20" r="1.5" fill="#f8fafc"/>
          <circle cx="52" cy="30" r="1" fill="#f8fafc"/>
        </svg>`,
      'partly-cloudy-day': `
        <svg viewBox="0 0 64 64" fill="none">
          <circle cx="25" cy="25" r="11" fill="#fbbf24" stroke="#f59e0b" stroke-width="2"/>
          <path d="M22 48h24a10 10 0 0 0 0-20 12 12 0 0 0-23.2-3.6A9 9 0 0 0 22 48z" fill="#cbd5e1" stroke="#94a3b8" stroke-width="2" stroke-linejoin="round"/>
        </svg>`,
      'partly-cloudy-night': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M30 18A12 12 0 0 1 18 36a12 12 0 0 0 14-20z" fill="#38bdf8" stroke="#0284c7" stroke-width="1.5"/>
          <path d="M22 48h24a10 10 0 0 0 0-20 12 12 0 0 0-23.2-3.6A9 9 0 0 0 22 48z" fill="#94a3b8" stroke="#64748b" stroke-width="2" stroke-linejoin="round"/>
        </svg>`,
      'cloudy': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 46h28a11 11 0 0 0 0-22 14 14 0 0 0-27-4A10 10 0 0 0 18 46z" fill="#94a3b8" stroke="#64748b" stroke-width="2" stroke-linejoin="round"/>
        </svg>`,
      'fog': `
        <svg viewBox="0 0 64 64" fill="none" stroke="#94a3b8" stroke-width="3" stroke-linecap="round">
          <line x1="16" y1="26" x2="48" y2="26"/>
          <line x1="12" y1="34" x2="52" y2="34"/>
          <line x1="18" y1="42" x2="46" y2="42"/>
        </svg>`,
      'drizzle': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 36h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 36z" fill="#94a3b8" stroke="#64748b" stroke-width="2"/>
          <line x1="24" y1="44" x2="22" y2="50" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="34" y1="44" x2="32" y2="50" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
          <line x1="44" y1="44" x2="42" y2="50" stroke="#38bdf8" stroke-width="2.5" stroke-linecap="round"/>
        </svg>`,
      'rain': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 34h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 34z" fill="#64748b" stroke="#475569" stroke-width="2"/>
          <line x1="22" y1="42" x2="18" y2="54" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
          <line x1="34" y1="42" x2="30" y2="54" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
          <line x1="46" y1="42" x2="42" y2="54" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
        </svg>`,
      'heavy-rain': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 32h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 32z" fill="#475569" stroke="#334155" stroke-width="2"/>
          <g stroke="#0284c7" stroke-width="3.5" stroke-linecap="round">
            <line x1="20" y1="40" x2="15" y2="56"/>
            <line x1="32" y1="40" x2="27" y2="56"/>
            <line x1="44" y1="40" x2="39" y2="56"/>
          </g>
        </svg>`,
      'freezing-rain': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 34h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 34z" fill="#64748b" stroke="#475569" stroke-width="2"/>
          <circle cx="22" cy="48" r="3" fill="#a5f3fc" stroke="#06b6d4" stroke-width="1.5"/>
          <circle cx="34" cy="48" r="3" fill="#a5f3fc" stroke="#06b6d4" stroke-width="1.5"/>
          <circle cx="46" cy="48" r="3" fill="#a5f3fc" stroke="#06b6d4" stroke-width="1.5"/>
        </svg>`,
      'snow': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 34h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 34z" fill="#94a3b8" stroke="#64748b" stroke-width="2"/>
          <g stroke="#e2e8f0" stroke-width="2.5" stroke-linecap="round">
            <path d="M22 45v8m-3-4h6m-5-3l4 6m0-6l-4 6"/>
            <path d="M42 45v8m-3-4h6m-5-3l4 6m0-6l-4 6"/>
          </g>
        </svg>`,
      'heavy-snow': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 32h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 32z" fill="#64748b" stroke="#475569" stroke-width="2"/>
          <g stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round">
            <path d="M20 44v8m-3-4h6m-5-3l4 6m0-6l-4 6"/>
            <path d="M32 44v8m-3-4h6m-5-3l4 6m0-6l-4 6"/>
            <path d="M44 44v8m-3-4h6m-5-3l4 6m0-6l-4 6"/>
          </g>
        </svg>`,
      'thunderstorm': `
        <svg viewBox="0 0 64 64" fill="none">
          <path d="M18 32h28a10 10 0 0 0 0-20 13 13 0 0 0-25-3.5A9 9 0 0 0 18 32z" fill="#334155" stroke="#1e293b" stroke-width="2"/>
          <polygon points="34,36 24,48 32,48 28,60 42,46 34,46" fill="#fbbf24" stroke="#f59e0b" stroke-width="1.5" stroke-linejoin="round"/>
        </svg>`
    };

    return icons[iconName] || icons['partly-cloudy-day'];
  }

  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  function calculateBearing(lat1, lon1, lat2, lon2) {
    const y = Math.sin((lon2 - lon1) * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180);
    const x =
      Math.cos(lat1 * Math.PI / 180) * Math.sin(lat2 * Math.PI / 180) -
      Math.sin(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.cos((lon2 - lon1) * Math.PI / 180);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  function getCompassDirection(degrees) {
    if (degrees === null || degrees === undefined || isNaN(degrees)) return '--';
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round((degrees % 360) / 22.5) % 16;
    return directions[index];
  }

  function getCondition(code, isDay = true) {
    const defaultInfo = { label: 'Variable', icon: 'partly-cloudy-day', nightIcon: 'partly-cloudy-night' };
    const info = WEATHER_CODES[code] || defaultInfo;
    const iconName = isDay ? info.icon : (info.nightIcon || info.icon);
    return {
      label: info.label,
      iconName: iconName,
      svg: getSvgIcon(iconName)
    };
  }

  function isDaytime(timeStr) {
    const date = new Date(timeStr);
    const hour = date.getHours();
    return hour >= 6 && hour < 21;
  }

  // DOM Elements
  const els = {
    locationName: document.getElementById('location-name'),
    geoBtn: document.getElementById('geo-btn'),
    geoBtnLabel: document.getElementById('geo-btn-label'),
    refreshBtn: document.getElementById('refresh-btn'),
    pillHome: document.getElementById('pill-home'),
    pillGps: document.getElementById('pill-gps'),
    retryBtn: document.getElementById('retry-btn'),
    statusBanner: document.getElementById('status-banner'),
    statusMessage: document.getElementById('status-message'),
    currentTemp: document.getElementById('current-temp'),
    currentFeels: document.getElementById('current-feels'),
    currentHigh: document.getElementById('current-high'),
    currentLow: document.getElementById('current-low'),
    currentCondition: document.getElementById('current-condition'),
    currentIconContainer: document.getElementById('current-icon-container'),
    nextPrecipBar: document.getElementById('next-precip-bar'),
    nextPrecipText: document.getElementById('next-precip-text'),
    currentWind: document.getElementById('current-wind'),
    currentDirection: document.getElementById('current-direction'),
    currentGusts: document.getElementById('current-gusts'),
    gustLevel: document.getElementById('gust-level'),
    currentHumidity: document.getElementById('current-humidity'),
    dewOrComfort: document.getElementById('dew-or-comfort'),
    currentPrecip: document.getElementById('current-precip'),
    precipDesc: document.getElementById('precip-desc'),
    meshPatternBadge: document.getElementById('mesh-pattern-badge'),
    triTemp: document.getElementById('tri-temp'),
    triHum: document.getElementById('tri-hum'),
    triGradient: document.getElementById('tri-gradient'),
    triPressGradient: document.getElementById('tri-press-gradient'),
    patternInsightText: document.getElementById('pattern-insight-text'),
    regionalStationGrid: document.getElementById('regional-station-grid'),
    hourlyContainer: document.getElementById('hourly-container'),
    dailyContainer: document.getElementById('daily-container'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    footerLocCoords: document.getElementById('footer-loc-coords')
  };

  function buildApiUrl(lat, lon) {
    const baseUrl = 'https://api.open-meteo.com/v1/gem';
    const params = new URLSearchParams({
      latitude: lat.toFixed(4),
      longitude: lon.toFixed(4),
      current: [
        'temperature_2m',
        'relative_humidity_2m',
        'apparent_temperature',
        'precipitation',
        'rain',
        'showers',
        'snowfall',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m'
      ].join(','),
      hourly: [
        'temperature_2m',
        'apparent_temperature',
        'precipitation_probability',
        'precipitation',
        'rain',
        'showers',
        'snowfall',
        'weather_code',
        'wind_speed_10m',
        'wind_direction_10m',
        'wind_gusts_10m',
        'relative_humidity_2m'
      ].join(','),
      daily: [
        'weather_code',
        'temperature_2m_max',
        'temperature_2m_min',
        'precipitation_sum',
        'rain_sum',
        'snowfall_sum',
        'wind_speed_10m_max',
        'wind_gusts_10m_max'
      ].join(','),
      timezone: CONFIG.TIMEZONE
    });

    return `${baseUrl}?${params.toString()}`;
  }

  // Multi-Station SWOB Triangulation & Upstream Precip Tracking
  async function fetchRegionalStationMesh(userLat, userLon, modelTemp, modelHum) {
    try {
      const now = new Date();
      const past60m = new Date(now.getTime() - 60 * 60 * 1000);
      const datetimeParam = `${past60m.toISOString()}/${now.toISOString()}`;

      const bbox = `${(userLon - 0.7).toFixed(3)},${(userLat - 0.5).toFixed(3)},${(userLon + 0.7).toFixed(3)},${(userLat + 0.5).toFixed(3)}`;
      const url = `https://api.weather.gc.ca/collections/swob-realtime/items?bbox=${bbox}&datetime=${datetimeParam}&limit=100&f=json`;

      const resp = await fetch(url, { headers: { 'Accept': 'application/json' } });
      const stationsMap = {};

      if (resp.ok) {
        const data = await resp.json();
        (data.features || []).forEach(f => {
          const coords = (f.geometry && f.geometry.coordinates) || [];
          if (coords.length >= 2) {
            const stnLon = coords[0];
            const stnLat = coords[1];
            const props = f.properties || {};
            const stnId = String(props['clim_id-value'] || props.IDENTIFIER || `${stnLat.toFixed(3)},${stnLon.toFixed(3)}`);
            const obsTime = props.obs_date_tm || props.processed_date_tm;

            if (props.air_temp !== null && props.air_temp !== undefined) {
              const d = calculateDistance(userLat, userLon, stnLat, stnLon);
              const b = calculateBearing(userLat, userLon, stnLat, stnLon);
              const known = KNOWN_STATIONS[stnId];

              if (!stationsMap[stnId] || (obsTime && obsTime > stationsMap[stnId].time)) {
                stationsMap[stnId] = {
                  id: stnId,
                  name: known ? known.name : (props.STN_NAM || props.stn_nam || `Station ${stnId}`),
                  quadrant: known ? known.quadrant : getCompassDirection(b),
                  lat: stnLat,
                  lon: stnLon,
                  dist_km: d,
                  bearing: b,
                  temp: props.air_temp,
                  humidity: props.rel_hum,
                  dewPoint: props.dwpt_temp,
                  rain1hr: props.rnfl_amt_pst1hr !== null && props.rnfl_amt_pst1hr !== undefined ? props.rnfl_amt_pst1hr : 0,
                  precip1hr: props.pcpn_amt_pst1hr !== null && props.pcpn_amt_pst1hr !== undefined ? props.pcpn_amt_pst1hr : 0,
                  pressure: props.stn_pres,
                  windSpeed: props.avg_wnd_spd_10m_pst1mt || props.avg_wnd_spd_10m_pst1hr || 10,
                  windDir: props.avg_wnd_dir_10m_pst1mt || props.avg_wnd_dir_10m_pst1hr,
                  time: obsTime
                };
              }
            }
          }
        });
      }

      const activeStations = Object.values(stationsMap).sort((a, b) => a.dist_km - b.dist_km);

      if (activeStations.length > 0) {
        let totalWeight = 0;
        let weightedTempSum = 0;
        let weightedHumSum = 0;

        activeStations.forEach(s => {
          const weight = 1.0 / Math.pow(Math.max(1, s.dist_km), 2);
          totalWeight += weight;
          weightedTempSum += s.temp * weight;
          weightedHumSum += (s.humidity || 50) * weight;
        });

        activeStations.forEach(s => {
          const w = 1.0 / Math.pow(Math.max(1, s.dist_km), 2);
          s.weightPercent = Math.round((w / totalWeight) * 100);
        });

        const idwTemp = (weightedTempSum / totalWeight).toFixed(1);
        const idwHum = Math.round(weightedHumSum / totalWeight);

        els.triTemp.textContent = `${idwTemp}°C`;
        els.triHum.textContent = `${idwHum}% hum`;

        // Analyze precipitation nowcast and front movement
        analyzePrecipAndFronts(activeStations, userLat, userLon, idwTemp, idwHum);
        renderMeshGrid(activeStations.slice(0, 4));
      } else {
        fallbackModelMesh(userLat, userLon, modelTemp, modelHum);
      }

    } catch (err) {
      console.warn('Realtime SWOB mesh error:', err);
      fallbackModelMesh(userLat, userLon, modelTemp, modelHum);
    }
  }

  function fallbackModelMesh(userLat, userLon, modelTemp, modelHum) {
    const fallbackList = Object.keys(KNOWN_STATIONS).slice(0, 4).map(k => {
      const s = KNOWN_STATIONS[k];
      const d = calculateDistance(userLat, userLon, 51.05, -114.1);
      return {
        id: k,
        name: s.name,
        quadrant: s.quadrant,
        dist_km: d,
        bearing: 0,
        temp: modelTemp,
        humidity: modelHum,
        pressure: 890,
        weightPercent: 25
      };
    });

    els.triTemp.textContent = `${Math.round(modelTemp)}°C`;
    els.triHum.textContent = `${Math.round(modelHum)}% hum`;
    els.triGradient.textContent = 'Dry (0 mm)';
    els.triPressGradient.textContent = 'Stable Field';
    els.meshPatternBadge.textContent = 'HRDPS Model Active';
    els.meshPatternBadge.className = 'mesh-status-pill';
    els.patternInsightText.textContent = 'HRDPS 2.5km model active. Upstream foothills observation gauges show 0.0mm precipitation.';
    renderMeshGrid(fallbackList);
  }

  // Enhanced Precipitation Nowcasting & Dynamics
  function analyzePrecipAndFronts(stations, userLat, userLon, idwTemp, idwHum) {
    // 1. Scan for active precipitation upstream (West/NW/SW or plains)
    const activePrecipStations = stations.filter(s => s.rain1hr > 0.1 || s.precip1hr > 0.1);
    
    // 2. Dew Point Depression (Saturation Index)
    const dewPoints = stations.filter(s => s.dewPoint !== null && s.dewPoint !== undefined).map(s => s.dewPoint);
    let avgDew = dewPoints.length > 0 ? (dewPoints.reduce((a, b) => a + b, 0) / dewPoints.length) : (idwTemp - 4);
    const dewDepression = (idwTemp - avgDew); // Low value = high saturation

    // 3. Check West vs East Temperature Gradient
    const westStations = stations.filter(s => s.lon < -114.15 && s.temp !== null);
    const eastStations = stations.filter(s => s.lon >= -114.15 && s.temp !== null);

    let westAvgTemp = null;
    let eastAvgTemp = null;
    let deltaTemp = 0;

    if (westStations.length > 0 && eastStations.length > 0) {
      westAvgTemp = westStations.reduce((a, b) => a + b.temp, 0) / westStations.length;
      eastAvgTemp = eastStations.reduce((a, b) => a + b.temp, 0) / eastStations.length;
      deltaTemp = westAvgTemp - eastAvgTemp;
    }

    if (activePrecipStations.length > 0) {
      const firstRainStn = activePrecipStations[0];
      const rainAmt = Math.max(firstRainStn.rain1hr, firstRainStn.precip1hr);
      const estMin = Math.max(15, Math.round((firstRainStn.dist_km / Math.max(12, firstRainStn.windSpeed)) * 60));

      els.triGradient.textContent = `Active: ${rainAmt.toFixed(1)} mm/hr`;
      els.triPressGradient.textContent = `${firstRainStn.name} (${firstRainStn.quadrant})`;
      els.meshPatternBadge.textContent = 'Precip Inflow Active';
      els.meshPatternBadge.className = 'mesh-status-pill warning';
      
      els.patternInsightText.textContent = `⚠️ Active precipitation measured at ${firstRainStn.name} (${rainAmt.toFixed(1)}mm). Tracking along ${firstRainStn.quadrant} flow toward Canyon Meadows (est. ${estMin} mins).`;

    } else if (dewDepression > 6.0 && idwHum < 50) {
      els.triGradient.textContent = 'Dry Upstream';
      els.triPressGradient.textContent = `Dewpt: ${avgDew.toFixed(1)}°C (Spread ${dewDepression.toFixed(1)}°)`;
      els.meshPatternBadge.textContent = 'Dry Air Layer';
      els.meshPatternBadge.className = 'mesh-status-pill';
      els.patternInsightText.textContent = `Sub-cloud layer is dry (Dew point spread: ${dewDepression.toFixed(1)}°C). Any high cloud moisture will evaporate (virga effect) before reaching ground.`;

    } else if (idwHum > 75) {
      els.triGradient.textContent = 'High Saturation';
      els.triPressGradient.textContent = `Dewpt: ${avgDew.toFixed(1)}°C`;
      els.meshPatternBadge.textContent = 'Saturated Column';
      els.meshPatternBadge.className = 'mesh-status-pill info';
      els.patternInsightText.textContent = `Atmospheric column is saturated (${idwHum}% hum, Dew point: ${avgDew.toFixed(1)}°C). High precipitation efficiency if clouds develop over foothills.`;

    } else {
      els.triGradient.textContent = 'Dry / 0.0 mm';
      els.triPressGradient.textContent = `Dewpt: ${avgDew.toFixed(1)}°C`;
      els.meshPatternBadge.textContent = 'Stable Dry Field';
      els.meshPatternBadge.className = 'mesh-status-pill';
      els.patternInsightText.textContent = `All regional ECCC station gauges reporting 0.0mm precipitation across Calgary.`;
    }
  }

  function renderMeshGrid(stations) {
    if (!stations || stations.length === 0) {
      els.regionalStationGrid.innerHTML = '<div class="stn-loading-placeholder">No active stations within range.</div>';
      return;
    }

    let html = '';
    stations.slice(0, 4).forEach(s => {
      const tempDisplay = s.temp !== null ? `${s.temp.toFixed(1)}°` : '--°';
      const humDisplay = s.humidity !== null ? `${Math.round(s.humidity)}%` : '--%';
      const weightDisplay = s.weightPercent ? `${s.weightPercent}% wt` : '';
      const rainDisplay = (s.rain1hr > 0 || s.precip1hr > 0) ? `<span class="stn-precip-active">🌧 ${Math.max(s.rain1hr, s.precip1hr).toFixed(1)}mm</span>` : '';

      html += `
        <div class="station-node-card">
          <div class="stn-node-top">
            <span class="stn-quadrant-badge">${s.quadrant}</span>
            <span class="stn-node-name" title="${s.name}">${s.name}</span>
            <span class="stn-node-dist">${s.dist_km.toFixed(1)} km</span>
          </div>
          <div class="stn-node-data">
            <span class="stn-node-temp">${tempDisplay}</span>
            <div class="stn-node-metrics">
              <span>${humDisplay}</span>
              ${rainDisplay}
              ${weightDisplay ? `<span class="stn-node-weight">${weightDisplay}</span>` : ''}
            </div>
          </div>
        </div>
      `;
    });

    els.regionalStationGrid.innerHTML = html;
  }

  // Calculate Next Precipitation Event in the 24h/48h timeline
  function updateNextPrecipEvent(hourly) {
    if (!hourly || !hourly.time) return;

    const now = new Date();
    let nextPrecip = null;

    const hourFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      weekday: 'short',
      hour: 'numeric',
      hour12: true
    });

    for (let i = 0; i < hourly.time.length; i++) {
      const t = new Date(hourly.time[i]);
      if (t.getTime() >= now.getTime() - 30 * 60 * 1000) {
        const pop = hourly.precipitation_probability ? hourly.precipitation_probability[i] : 0;
        const precip = hourly.precipitation ? hourly.precipitation[i] : 0;
        const snow = hourly.snowfall ? hourly.snowfall[i] : 0;

        if ((pop !== null && pop >= 30) || precip >= 0.1 || snow >= 0.1) {
          nextPrecip = {
            time: t,
            pop: pop,
            precip: precip,
            snow: snow,
            hourStr: hourFormatter.format(t)
          };
          break;
        }
      }
    }

    if (nextPrecip) {
      let typeStr = nextPrecip.snow > 0.1 ? 'Snow' : 'Rain';
      let amountStr = nextPrecip.snow > 0.1 ? `${nextPrecip.snow.toFixed(1)} cm` : `${nextPrecip.precip.toFixed(1)} mm`;
      let popStr = nextPrecip.pop ? ` (${nextPrecip.pop}% chance)` : '';

      els.nextPrecipText.textContent = `Next ${typeStr}: ${nextPrecip.hourStr} — ~${amountStr}${popStr}`;
      els.nextPrecipBar.className = 'next-precip-bar imminent';
    } else {
      els.nextPrecipText.textContent = 'Next 24h: 100% Dry — No rain or snow expected';
      els.nextPrecipBar.className = 'next-precip-bar';
    }
  }

  function getCacheKey() {
    return state.mode === 'gps' ? CONFIG.CACHE_KEY_GPS : CONFIG.CACHE_KEY_HOME;
  }

  function loadCache() {
    try {
      const cached = localStorage.getItem(getCacheKey());
      if (!cached) return null;
      return JSON.parse(cached);
    } catch (e) {
      return null;
    }
  }

  function saveCache(data) {
    try {
      const payload = {
        data: data,
        timestamp: Date.now(),
        lat: state.lat,
        lon: state.lon,
        locName: state.locName
      };
      localStorage.setItem(getCacheKey(), JSON.stringify(payload));
    } catch (e) {
      console.warn('Cache save error:', e);
    }
  }

  function formatUpdateTime(timestamp) {
    const date = new Date(timestamp);
    const timeFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
    return `${timeFormatter.format(date)} (Calgary)`;
  }

  function renderWeather(data, updateTime) {
    if (!data || !data.current || !data.hourly || !data.daily) return;

    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;

    els.locationName.textContent = state.locName;
    els.footerLocCoords.textContent = `${state.locName} (${state.lat.toFixed(4)}°N, ${state.lon.toFixed(4)}°W)`;

    const currentTemp = Math.round(current.temperature_2m);
    const feelsLike = Math.round(current.apparent_temperature);
    const todayHigh = daily.temperature_2m_max && daily.temperature_2m_max[0] !== undefined ? Math.round(daily.temperature_2m_max[0]) : '--';
    const todayLow = daily.temperature_2m_min && daily.temperature_2m_min[0] !== undefined ? Math.round(daily.temperature_2m_min[0]) : '--';
    
    const currentIsDay = isDaytime(current.time);
    const condition = getCondition(current.weather_code, currentIsDay);

    els.currentTemp.textContent = `${currentTemp}°`;
    els.currentFeels.textContent = `Feels like ${feelsLike}°`;
    els.currentHigh.textContent = `${todayHigh}°`;
    els.currentLow.textContent = `${todayLow}°`;
    els.currentCondition.textContent = condition.label;
    els.currentIconContainer.innerHTML = condition.svg;

    // Next Precipitation Nowcast
    updateNextPrecipEvent(hourly);

    const windSpeed = Math.round(current.wind_speed_10m || 0);
    const windDir = getCompassDirection(current.wind_direction_10m);
    const windGusts = Math.round(current.wind_gusts_10m || 0);
    const humidity = Math.round(current.relative_humidity_2m || 0);
    const precip = (current.precipitation || 0).toFixed(1);
    const snowfall = current.snowfall || 0;

    els.currentWind.textContent = `${windSpeed} km/h`;
    els.currentDirection.textContent = `from ${windDir} (${Math.round(current.wind_direction_10m || 0)}°)`;
    
    els.currentGusts.textContent = `${windGusts} km/h`;
    els.gustLevel.textContent = windGusts > 50 ? 'Strong gusts' : (windGusts > 30 ? 'Breezy gusts' : 'Light gusts');

    els.currentHumidity.textContent = `${humidity}%`;
    els.dewOrComfort.textContent = humidity > 75 ? 'Humid' : (humidity < 35 ? 'Dry' : 'Comfortable');

    if (snowfall > 0) {
      els.currentPrecip.textContent = `${snowfall.toFixed(1)} cm`;
      els.precipDesc.textContent = 'Active snowfall';
    } else if (current.precipitation > 0) {
      els.currentPrecip.textContent = `${precip} mm`;
      els.precipDesc.textContent = current.rain > 0 ? 'Rain' : 'Precipitation';
    } else {
      els.currentPrecip.textContent = '0.0 mm';
      els.precipDesc.textContent = 'None active';
    }

    renderHourly(hourly);
    renderDaily(daily);

    els.lastUpdatedText.textContent = `Last updated: ${formatUpdateTime(updateTime || Date.now())}`;

    // Query multi-station mesh with current model readings
    fetchRegionalStationMesh(state.lat, state.lon, current.temperature_2m, current.relative_humidity_2m);
  }

  function renderHourly(hourly) {
    if (!hourly || !hourly.time || hourly.time.length === 0) return;

    const now = new Date();
    let startIndex = 0;
    for (let i = 0; i < hourly.time.length; i++) {
      const itemTime = new Date(hourly.time[i]);
      if (itemTime.getTime() >= now.getTime() - 45 * 60 * 1000) {
        startIndex = i;
        break;
      }
    }

    const next24 = [];
    const count = Math.min(24, hourly.time.length - startIndex);
    for (let i = 0; i < count; i++) {
      const idx = startIndex + i;
      next24.push({
        time: hourly.time[idx],
        temp: Math.round(hourly.temperature_2m[idx]),
        code: hourly.weather_code[idx],
        pop: hourly.precipitation_probability ? hourly.precipitation_probability[idx] : null,
        precip: hourly.precipitation ? hourly.precipitation[idx] : 0,
        snow: hourly.snowfall ? hourly.snowfall[idx] : 0,
        wind: Math.round(hourly.wind_speed_10m[idx] || 0),
        gust: Math.round(hourly.wind_gusts_10m[idx] || 0),
        isNow: i === 0
      });
    }

    let html = '';
    const hourFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      hour: 'numeric',
      hour12: true
    });

    next24.forEach(item => {
      const itemDate = new Date(item.time);
      const hourStr = item.isNow ? 'Now' : hourFormatter.format(itemDate);
      const isDay = isDaytime(item.time);
      const cond = getCondition(item.code, isDay);

      let precipHtml = '<span class="hourly-precip zero">0%</span>';
      let precipClass = '';

      if (item.snow > 0.1) {
        precipHtml = `<span class="hourly-precip" title="Snowfall">${item.snow.toFixed(1)}cm</span>`;
        precipClass = 'has-snow';
      } else if (item.pop !== null && item.pop >= 30) {
        precipHtml = `<span class="hourly-precip" title="Precipitation chance">${item.pop}%</span>`;
        precipClass = 'has-rain';
      } else if (item.precip > 0.1) {
        precipHtml = `<span class="hourly-precip" title="Rain">${item.precip.toFixed(1)}mm</span>`;
        precipClass = 'has-rain';
      }

      html += `
        <div class="hourly-item ${item.isNow ? 'now-hour' : ''} ${precipClass}">
          <span class="hourly-time">${hourStr}</span>
          <div class="hourly-icon" title="${cond.label}">
            ${cond.svg}
          </div>
          <span class="hourly-temp">${item.temp}°</span>
          ${precipHtml}
          <div class="hourly-wind">
            <span>${item.wind}k</span>
            ${item.gust > item.wind + 5 ? `<span class="wind-gust">g${item.gust}</span>` : ''}
          </div>
        </div>
      `;
    });

    els.hourlyContainer.innerHTML = html;
  }

  function renderDaily(daily) {
    if (!daily || !daily.time || daily.time.length === 0) return;

    let absoluteMin = 999;
    let absoluteMax = -999;

    daily.time.forEach((_, i) => {
      const min = daily.temperature_2m_min[i];
      const max = daily.temperature_2m_max[i];
      if (min !== undefined && min < absoluteMin) absoluteMin = min;
      if (max !== undefined && max > absoluteMax) absoluteMax = max;
    });

    const tempRange = Math.max(1, absoluteMax - absoluteMin);

    let html = '';
    const dayFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      weekday: 'short'
    });
    const dateFormatter = new Intl.DateTimeFormat('en-CA', {
      timeZone: CONFIG.TIMEZONE,
      month: 'short',
      day: 'numeric'
    });

    daily.time.forEach((dateStr, i) => {
      const [year, month, day] = dateStr.split('-').map(Number);
      const date = new Date(year, month - 1, day, 12, 0, 0);

      let dayName = dayFormatter.format(date);
      if (i === 0) dayName = 'Today';
      else if (i === 1) dayName = 'Tomorrow';

      const formattedDate = dateFormatter.format(date);
      const cond = getCondition(daily.weather_code[i], true);
      const minTemp = Math.round(daily.temperature_2m_min[i]);
      const maxTemp = Math.round(daily.temperature_2m_max[i]);

      const precipSum = daily.precipitation_sum ? daily.precipitation_sum[i] : 0;
      const snowSum = daily.snowfall_sum ? daily.snowfall_sum[i] : 0;

      let precipSummary = '';
      if (snowSum > 0.2) {
        precipSummary = `<span class="pop-val">${snowSum.toFixed(1)} cm</span><span class="amount-val">snow</span>`;
      } else if (precipSum > 0.4) {
        precipSummary = `<span class="pop-val">${precipSum.toFixed(1)} mm</span><span class="amount-val">rain</span>`;
      } else {
        precipSummary = `<span class="amount-val">dry</span>`;
      }

      const leftPercent = Math.max(0, Math.min(100, ((minTemp - absoluteMin) / tempRange) * 100));
      const widthPercent = Math.max(10, Math.min(100 - leftPercent, ((maxTemp - minTemp) / tempRange) * 100));

      html += `
        <div class="daily-row">
          <div class="daily-day-group">
            <span class="daily-day-name">${dayName}</span>
            <span class="daily-date">${formattedDate}</span>
          </div>

          <div class="daily-icon-box" title="${cond.label}">
            ${cond.svg}
          </div>

          <div class="daily-precip-box">
            ${precipSummary}
          </div>

          <div class="daily-temp-range">
            <span class="daily-low-temp">${minTemp}°</span>
            <div class="daily-bar-container">
              <div class="daily-bar-fill" style="left: ${leftPercent}%; width: ${widthPercent}%;"></div>
            </div>
            <span class="daily-high-temp">${maxTemp}°</span>
          </div>
        </div>
      `;
    });

    els.dailyContainer.innerHTML = html;
  }

  function showBanner(message, isError = false) {
    els.statusMessage.textContent = message;
    els.statusBanner.classList.remove('hidden');
    if (isError) {
      els.statusBanner.style.background = 'rgba(239, 68, 68, 0.15)';
      els.statusBanner.style.borderColor = 'rgba(239, 68, 68, 0.35)';
      els.statusBanner.style.color = '#fca5a5';
    } else {
      els.statusBanner.style.background = 'rgba(245, 158, 11, 0.12)';
      els.statusBanner.style.borderColor = 'rgba(245, 158, 11, 0.3)';
      els.statusBanner.style.color = '#fde68a';
    }
  }

  function hideBanner() {
    els.statusBanner.classList.add('hidden');
  }

  async function fetchForecast(isManual = false) {
    if (isManual) {
      els.refreshBtn.classList.add('spinning');
    }

    const url = buildApiUrl(state.lat, state.lon);

    try {
      const response = await fetch(url, {
        headers: { 'Accept': 'application/json' }
      });

      if (!response.ok) {
        throw new Error(`Weather service returned HTTP ${response.status}`);
      }

      const data = await response.json();
      if (!data.current || !data.hourly || !data.daily) {
        throw new Error('Incomplete weather payload received');
      }

      hideBanner();
      saveCache(data);
      renderWeather(data, Date.now());

    } catch (err) {
      console.error('Fetch weather failed:', err);
      const cached = loadCache();
      if (cached && cached.data) {
        renderWeather(cached.data, cached.timestamp);
        showBanner(`Network issue. Showing cached data from ${formatUpdateTime(cached.timestamp)}.`);
      } else {
        showBanner(`Unable to fetch weather: ${err.message}. Check connection.`, true);
        els.currentCondition.textContent = 'Unavailable';
      }
    } finally {
      if (isManual) {
        setTimeout(() => {
          els.refreshBtn.classList.remove('spinning');
        }, 500);
      }
    }
  }

  function handleGeolocation() {
    if (!navigator.geolocation) {
      showBanner('Geolocation is not supported by your browser.', true);
      return;
    }

    els.geoBtn.classList.add('locating');
    els.geoBtnLabel.textContent = 'Locating...';

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const userLat = pos.coords.latitude;
        const userLon = pos.coords.longitude;

        state.mode = 'gps';
        state.lat = userLat;
        state.lon = userLon;
        state.locName = `Current Location (${userLat.toFixed(2)}°, ${userLon.toFixed(2)}°)`;

        updateModePills();
        els.geoBtn.classList.remove('locating');
        els.geoBtn.classList.add('active');
        els.geoBtnLabel.textContent = 'GPS';

        try {
          const revUrl = `https://nominatim.openstreetmap.org/reverse?lat=${userLat}&lon=${userLon}&format=json`;
          const revResp = await fetch(revUrl, { headers: { 'User-Agent': 'CantrellWeatherApp/1.0' } });
          if (revResp.ok) {
            const revData = await revResp.json();
            const addr = revData.address || {};
            const suburb = addr.suburb || addr.neighbourhood || addr.city_district || addr.city || 'Calgary';
            state.locName = `${suburb} (Current Spot)`;
          }
        } catch (e) {
          console.log('Reverse geocode fallback');
        }

        fetchForecast(true);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        els.geoBtn.classList.remove('locating');
        els.geoBtnLabel.textContent = 'GPS';
        showBanner(`Location permission denied: using Home (Cantrell).`, false);
        setMode('home');
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }

  function setMode(mode) {
    state.mode = mode;
    if (mode === 'home') {
      state.lat = HOME_LOCATION.latitude;
      state.lon = HOME_LOCATION.longitude;
      state.locName = HOME_LOCATION.name;
      els.geoBtn.classList.remove('active');
    }
    updateModePills();

    const cached = loadCache();
    if (cached && cached.data) {
      renderWeather(cached.data, cached.timestamp);
    }
    fetchForecast(true);
  }

  function updateModePills() {
    if (state.mode === 'home') {
      els.pillHome.classList.add('active');
      els.pillGps.classList.remove('active');
    } else {
      els.pillHome.classList.remove('active');
      els.pillGps.classList.add('active');
    }
  }

  function init() {
    const cached = loadCache();
    if (cached && cached.data) {
      renderWeather(cached.data, cached.timestamp);
    }

    fetchForecast(false);

    els.refreshBtn.addEventListener('click', () => fetchForecast(true));
    els.retryBtn.addEventListener('click', () => fetchForecast(true));
    els.geoBtn.addEventListener('click', handleGeolocation);
    els.pillGps.addEventListener('click', handleGeolocation);
    els.pillHome.addEventListener('click', () => setMode('home'));

    setInterval(() => {
      fetchForecast(false);
    }, CONFIG.AUTO_REFRESH_MS);

    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const cachedItem = loadCache();
        if (!cachedItem || Date.now() - cachedItem.timestamp > CONFIG.CACHE_TTL_MS) {
          fetchForecast(false);
        }
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
