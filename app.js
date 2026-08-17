/**
 * Cantrell Weather — Personal Local Weather for Canyon Meadows, Calgary AB
 * Data: ECCC GEM / HRDPS models via Open-Meteo & Live ECCC Weather Station Telemetry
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
    CACHE_KEY_HOME: 'cantrell_weather_home_v1',
    CACHE_KEY_GPS: 'cantrell_weather_gps_v1',
    CACHE_TTL_MS: 15 * 60 * 1000, // 15 minutes fresh cache
    AUTO_REFRESH_MS: 20 * 60 * 1000 // 20 minutes auto refresh
  };

  // State
  const state = {
    mode: 'home', // 'home' or 'gps'
    lat: HOME_LOCATION.latitude,
    lon: HOME_LOCATION.longitude,
    locName: HOME_LOCATION.name,
    locAddress: HOME_LOCATION.address,
    isLocating: false
  };

  // Known ECCC Stations around Calgary region for fast resolution
  const ECCC_STATIONS = [
    { id: '3031875', name: 'Calgary Olympic Park (ECCC)', lat: 51.0762, lon: -114.2225, elev: 1236 },
    { id: '3031094', name: "Calgary Int'l Airport (ECCC)", lat: 51.1093, lon: -114.0003, elev: 1083 },
    { id: '3031109', name: 'Calgary Springbank (ECCC)', lat: 51.1053, lon: -114.3710, elev: 1201 },
    { id: '3031092', name: "Calgary Int'l CS (ECCC)", lat: 51.1226, lon: -114.0130, elev: 1099 },
    { id: '3035252', name: 'Priddis Observatory (ECCC)', lat: 50.8642, lon: -114.2931, elev: 1270 },
    { id: '3033240', name: 'High River (ECCC)', lat: 50.5833, lon: -113.8333, elev: 1040 }
  ];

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

  // High quality SVG Icon definitions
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

  // Calculate distance between two lat/lon coordinates in km using Haversine formula
  function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  // Convert degree bearing to 16-point cardinal direction
  function getCompassDirection(degrees) {
    if (degrees === null || degrees === undefined || isNaN(degrees)) return '--';
    const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
    const index = Math.round((degrees % 360) / 22.5) % 16;
    return directions[index];
  }

  // Get condition info based on WMO code and day/night status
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

  // Check if given date string/hour is daytime in Calgary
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
    currentWind: document.getElementById('current-wind'),
    currentDirection: document.getElementById('current-direction'),
    currentGusts: document.getElementById('current-gusts'),
    gustLevel: document.getElementById('gust-level'),
    currentHumidity: document.getElementById('current-humidity'),
    dewOrComfort: document.getElementById('dew-or-comfort'),
    currentPrecip: document.getElementById('current-precip'),
    precipDesc: document.getElementById('precip-desc'),
    stationPanel: document.getElementById('station-panel'),
    stationName: document.getElementById('station-name'),
    stationDistance: document.getElementById('station-distance'),
    stnTemp: document.getElementById('stn-temp'),
    stnHum: document.getElementById('stn-hum'),
    stnPres: document.getElementById('stn-pres'),
    stnTime: document.getElementById('stn-time'),
    hourlyContainer: document.getElementById('hourly-container'),
    dailyContainer: document.getElementById('daily-container'),
    lastUpdatedText: document.getElementById('last-updated-text'),
    footerLocCoords: document.getElementById('footer-loc-coords')
  };

  // Build Open-Meteo API URL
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

  // Find and fetch closest official ECCC Weather Station telemetry
  async function fetchNearestStationTelemetry(userLat, userLon) {
    try {
      // Find nearest station from known list first as quick fallback
      let nearest = null;
      let minDistance = 99999;

      ECCC_STATIONS.forEach(stn => {
        const dist = calculateDistance(userLat, userLon, stn.lat, stn.lon);
        if (dist < minDistance) {
          minDistance = dist;
          nearest = { ...stn, dist_km: dist };
        }
      });

      // Query live real-time observation from api.weather.gc.ca
      const bbox = `${userLon - 0.5},${userLat - 0.5},${userLon + 0.5},${userLat + 0.5}`;
      const url = `https://api.weather.gc.ca/collections/swob-realtime/items?bbox=${bbox}&limit=25&f=json`;

      const resp = await fetch(url, { headers: { 'Accept': 'application/json' } });
      if (resp.ok) {
        const data = await resp.json();
        let closestObs = null;
        let closestObsDist = 99999;

        (data.features || []).forEach(f => {
          const coords = (f.geometry && f.geometry.coordinates) || [];
          if (coords.length >= 2) {
            const stnLon = coords[0];
            const stnLat = coords[1];
            const dist = calculateDistance(userLat, userLon, stnLat, stnLon);
            const props = f.properties || {};

            if (dist < closestObsDist && (props.air_temp !== null && props.air_temp !== undefined)) {
              closestObsDist = dist;
              closestObs = {
                dist_km: dist,
                lat: stnLat,
                lon: stnLon,
                temp: props.air_temp,
                humidity: props.rel_hum,
                pressure: props.stn_pres,
                time: props.obs_date_tm || props.processed_date_tm,
                stationName: props.STN_NAM || props.stn_nam || nearest.name
              };
            }
          }
        });

        if (closestObs) {
          renderStationData(closestObs.stationName, closestObs.dist_km, closestObs.temp, closestObs.humidity, closestObs.pressure, closestObs.time);
          return;
        }
      }

      // If online live observation query was empty, render nearest known station reference
      if (nearest) {
        renderStationData(nearest.name, nearest.dist_km, null, null, null, null);
      }
    } catch (err) {
      console.warn('Weather station telemetry lookup note:', err);
      // Display nearest known station distance gracefully
      const nearest = ECCC_STATIONS[0];
      const dist = calculateDistance(userLat, userLon, nearest.lat, nearest.lon);
      renderStationData(nearest.name, dist, null, null, null, null);
    }
  }

  // Render Station UI
  function renderStationData(name, distKm, temp, humidity, pressure, timeStr) {
    els.stationName.textContent = name;
    els.stationDistance.textContent = `${distKm.toFixed(1)} km away`;

    els.stnTemp.textContent = temp !== null && temp !== undefined ? `${temp.toFixed(1)}°C` : '--°C';
    els.stnHum.textContent = humidity !== null && humidity !== undefined ? `${Math.round(humidity)}%` : '--%';
    els.stnPres.textContent = pressure !== null && pressure !== undefined ? `${Math.round(pressure)} hPa` : '-- hPa';

    if (timeStr) {
      const d = new Date(timeStr);
      const timeFmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: CONFIG.TIMEZONE,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true
      });
      els.stnTime.textContent = timeFmt.format(d);
    } else {
      els.stnTime.textContent = 'Active';
    }
  }

  // Cache management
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

  // Format local Calgary time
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

  // Render weather UI
  function renderWeather(data, updateTime) {
    if (!data || !data.current || !data.hourly || !data.daily) return;

    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;

    // Header & Subtitles
    els.locationName.textContent = state.locName;
    els.footerLocCoords.textContent = `${state.locName} (${state.lat.toFixed(4)}°N, ${state.lon.toFixed(4)}°W)`;

    // 1. Current Conditions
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

    // Metrics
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

    // 2. Hourly Forecast
    renderHourly(hourly);

    // 3. 7-Day Outlook
    renderDaily(daily);

    // 4. Update Time
    els.lastUpdatedText.textContent = `Last updated: ${formatUpdateTime(updateTime || Date.now())}`;

    // 5. Query live nearest station telemetry
    fetchNearestStationTelemetry(state.lat, state.lon);
  }

  // Render Hourly Scroll Track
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
      if (item.snow > 0.1) {
        precipHtml = `<span class="hourly-precip" title="Snowfall">${item.snow.toFixed(1)}cm</span>`;
      } else if (item.pop !== null && item.pop > 10) {
        precipHtml = `<span class="hourly-precip" title="Precipitation chance">${item.pop}%</span>`;
      } else if (item.precip > 0.1) {
        precipHtml = `<span class="hourly-precip" title="Rain">${item.precip.toFixed(1)}mm</span>`;
      }

      html += `
        <div class="hourly-item ${item.isNow ? 'now-hour' : ''}">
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

  // Render 7-Day Forecast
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

  // Show / Hide Status Banner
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

  // Fetch forecast data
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

  // Geolocation Handler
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

        // Try reverse geocoding via Open-Meteo or Nominatim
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
          console.log('Reverse geocode fallback to coords');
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

  // Set Mode (home vs gps)
  function setMode(mode) {
    state.mode = mode;
    if (mode === 'home') {
      state.lat = HOME_LOCATION.latitude;
      state.lon = HOME_LOCATION.longitude;
      state.locName = HOME_LOCATION.name;
      els.geoBtn.classList.remove('active');
    }
    updateModePills();

    // Check cache for this mode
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

  // Init App
  function init() {
    const cached = loadCache();
    if (cached && cached.data) {
      renderWeather(cached.data, cached.timestamp);
    }

    fetchForecast(false);

    // Event listeners
    els.refreshBtn.addEventListener('click', () => fetchForecast(true));
    els.retryBtn.addEventListener('click', () => fetchForecast(true));
    els.geoBtn.addEventListener('click', handleGeolocation);
    els.pillGps.addEventListener('click', handleGeolocation);
    els.pillHome.addEventListener('click', () => setMode('home'));

    // Auto refresh
    setInterval(() => {
      fetchForecast(false);
    }, CONFIG.AUTO_REFRESH_MS);

    // Tab visibility refresh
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
