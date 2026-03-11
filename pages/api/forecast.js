// pages/api/forecast.js
const CITIES = {
  Bogotá:      { lat: 4.711,   lon: -74.0721 },
  Medellín:    { lat: 6.2518,  lon: -75.5636 },
  Cartagena:   { lat: 10.3910, lon: -75.4794 },
  Barranquilla:{ lat: 10.9685, lon: -74.7813  },
};

function getOperabilityStatus(windMph, gustMph, rainMmh, clouds) {
  if (windMph > 30 || gustMph > 40 || rainMmh > 5) return { status: 'NO_FLY', color: '#ef4444', icon: '🔴' };
  if (windMph > 20 || gustMph > 28 || rainMmh > 1 || clouds > 80) return { status: 'CAUTION', color: '#f59e0b', icon: '🟡' };
  return { status: 'GO', color: '#22c55e', icon: '🟢' };
}

export default async function handler(req, res) {
  const { city } = req.query;
  const apiKey = process.env.OPENWEATHER_API_KEY;
  const coords = CITIES[city];

  if (!coords) return res.status(400).json({ error: 'Ciudad no válida' });

  if (!apiKey || apiKey === 'TU_API_KEY_AQUI') {
    return res.status(200).json({ source: 'mock', data: getMockForecast(city) });
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/forecast?lat=${coords.lat}&lon=${coords.lon}&appid=${apiKey}&units=metric&lang=es&cnt=56`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Forecast API error: ${response.status}`);
    const data = await response.json();

    // Group by day (take midday reading ~12:00)
    const byDay = {};
    data.list.forEach(item => {
      const date = item.dt_txt.split(' ')[0];
      const hour = item.dt_txt.split(' ')[1];
      if (!byDay[date] || hour === '12:00:00') {
        byDay[date] = item;
      }
    });

    const days = ['Hoy', 'Mañana', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
    const forecast = Object.entries(byDay).slice(0, 7).map(([date, item], i) => {
      const windMph = item.wind.speed * 2.23694;
      const gustMph = (item.wind.gust || item.wind.speed * 1.4) * 2.23694;
      const rainMmh = item.rain?.['3h'] ? item.rain['3h'] / 3 : 0;
      const clouds  = item.clouds.all;
      const op      = getOperabilityStatus(windMph, gustMph, rainMmh, clouds);
      return {
        day: days[i] || date,
        date,
        windMph: +windMph.toFixed(1),
        gustMph: +gustMph.toFixed(1),
        rainChance: item.pop ? Math.round(item.pop * 100) : 0,
        rainMmh: +rainMmh.toFixed(1),
        tempMax: item.main.temp_max,
        tempMin: item.main.temp_min,
        clouds,
        description: item.weather[0].description,
        icon: item.weather[0].icon,
        op,
      };
    });

    // Hourly from first 24 items (3h intervals = 8 items = 24h)
    const hourly = data.list.slice(0, 8).map(item => {
      const windMph = item.wind.speed * 2.23694;
      return {
        time: item.dt_txt.split(' ')[1].slice(0, 5),
        windMph: +windMph.toFixed(1),
        gustMph: +((item.wind.gust || item.wind.speed * 1.4) * 2.23694).toFixed(1),
        rainMmh: item.rain?.['3h'] ? +(item.rain['3h'] / 3).toFixed(1) : 0,
        clouds: item.clouds.all,
        temp: item.main.temp,
      };
    });

    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate');
    return res.status(200).json({ source: 'live', forecast, hourly });

  } catch (error) {
    return res.status(200).json({ source: 'fallback', data: getMockForecast(city) });
  }
}

function getMockForecast(city) {
  const windBase = { Bogotá: 9, Medellín: 6.5, Cartagena: 17, Barranquilla: 18 };
  const rainBase = { Bogotá: 40, Medellín: 35, Cartagena: 15, Barranquilla: 12 };
  const days = ['Hoy', 'Mañana', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  const forecast = days.map((day, i) => {
    const windMph = Math.max(3, windBase[city] + (Math.random() - 0.5) * 6);
    const gustMph = windMph * (1.3 + Math.random() * 0.3);
    const rainChance = Math.random() * rainBase[city];
    const rainMmh = rainChance > 50 ? rainChance * 0.05 : 0;
    const clouds = rainChance > 40 ? 70 + Math.random() * 20 : 20 + Math.random() * 30;
    const op = getOperabilityStatus(windMph, gustMph, rainMmh, clouds);
    return { day, windMph: +windMph.toFixed(1), gustMph: +gustMph.toFixed(1), rainChance: Math.round(rainChance), rainMmh: +rainMmh.toFixed(1), clouds: Math.round(clouds), op };
  });

  const hourly = Array.from({ length: 8 }, (_, i) => {
    const hour = (i * 3).toString().padStart(2, '0') + ':00';
    const variation = Math.sin((i * 3 - 14) * Math.PI / 12) * 3;
    const windMph = Math.max(2, windBase[city] + variation + (Math.random() - 0.5) * 2);
    return { time: hour, windMph: +windMph.toFixed(1), gustMph: +(windMph * 1.35).toFixed(1), rainMmh: 0, clouds: 40, temp: 20 };
  });

  return { forecast, hourly };
}
