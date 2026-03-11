// pages/api/weather.js
// Fetches real-time weather for Colombian drone operation cities

const CITIES = {
  Bogotá:      { lat: 4.711,   lon: -74.0721 },
  Medellín:    { lat: 6.2518,  lon: -75.5636 },
  Cartagena:   { lat: 10.3910, lon: -75.4794 },
  Barranquilla:{ lat: 10.9685, lon: -74.7813  },
};

// Operability logic based on Apellix drone specs + RAC 100
function getOperability(data) {
  const windMph  = data.wind_speed * 2.23694;
  const gustMph  = (data.wind_gust || data.wind_speed * 1.4) * 2.23694;
  const rainMmh  = data.rain?.['1h'] || 0;
  const clouds   = data.clouds?.all || 0;
  const visCapped = Math.min((data.visibility || 10000) / 1000, 20); // km

  const reasons = [];

  if (windMph > 30)   reasons.push(`Viento ${windMph.toFixed(0)} mph`);
  if (gustMph > 40)   reasons.push(`Ráfaga ${gustMph.toFixed(0)} mph`);
  if (rainMmh > 5)    reasons.push(`Lluvia ${rainMmh.toFixed(1)} mm/h`);
  if (visCapped < 3)  reasons.push(`Visibilidad ${visCapped.toFixed(1)} km`);

  if (reasons.length > 0) {
    return { status: 'NO_FLY', label: 'NO OPERABLE', reasons };
  }

  const cautionReasons = [];
  if (windMph > 20)   cautionReasons.push(`Viento ${windMph.toFixed(0)} mph`);
  if (gustMph > 28)   cautionReasons.push(`Ráfaga ${gustMph.toFixed(0)} mph`);
  if (rainMmh > 1)    cautionReasons.push(`Lluvia ${rainMmh.toFixed(1)} mm/h`);
  if (clouds > 80)    cautionReasons.push(`Nubes ${clouds}%`);
  if (visCapped < 5)  cautionReasons.push(`Visibilidad ${visCapped.toFixed(1)} km`);

  if (cautionReasons.length > 0) {
    return { status: 'CAUTION', label: 'PRECAUCIÓN', reasons: cautionReasons };
  }

  return { status: 'GO', label: 'OPERABLE', reasons: [] };
}

export default async function handler(req, res) {
  const apiKey = process.env.OPENWEATHER_API_KEY;

  // If no API key, return realistic mock data so the app still works
  if (!apiKey || apiKey === 'TU_API_KEY_AQUI') {
    const mockData = getMockData();
    return res.status(200).json({ source: 'mock', data: mockData });
  }

  try {
    const results = await Promise.all(
      Object.entries(CITIES).map(async ([city, coords]) => {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${coords.lat}&lon=${coords.lon}&appid=${apiKey}&units=metric&lang=es`;
        const response = await fetch(url);
        if (!response.ok) throw new Error(`OpenWeather error for ${city}: ${response.status}`);
        const data = await response.json();

        const windMph  = data.wind.speed * 2.23694;
        const gustMph  = (data.wind.gust || data.wind.speed * 1.4) * 2.23694;
        const rainMmh  = data.rain?.['1h'] || 0;
        const op       = getOperability(data.main ? { ...data.wind, ...data, wind_speed: data.wind.speed, wind_gust: data.wind.gust } : {});

        return {
          city,
          wind_ms:     data.wind.speed,
          wind_mph:    +windMph.toFixed(1),
          gust_ms:     data.wind.gust || data.wind.speed * 1.4,
          gust_mph:    +gustMph.toFixed(1),
          rain_mmh:    rainMmh,
          temp:        data.main.temp,
          feels_like:  data.main.feels_like,
          humidity:    data.main.humidity,
          pressure:    data.main.pressure,
          clouds:      data.clouds.all,
          visibility:  Math.min((data.visibility || 10000) / 1000, 20),
          description: data.weather[0].description,
          icon:        data.weather[0].icon,
          operability: getOperability({
            wind_speed: data.wind.speed,
            wind_gust:  data.wind.gust,
            rain:       data.rain,
            clouds:     data.clouds,
            visibility: data.visibility,
          }),
          updated_at: new Date().toISOString(),
        };
      })
    );

    res.setHeader('Cache-Control', 's-maxage=600, stale-while-revalidate');
    return res.status(200).json({ source: 'live', data: results });

  } catch (error) {
    console.error('Weather API error:', error.message);
    // Fallback to mock if API fails
    return res.status(200).json({ source: 'fallback', error: error.message, data: getMockData() });
  }
}

function getMockData() {
  const bases = {
    Bogotá:      { wind_ms: 4.1,  gust_ms: 6.3,  rain_mmh: 0.0, temp: 14, humidity: 72, clouds: 65, visibility: 8.2,  description: 'nubes dispersas' },
    Medellín:    { wind_ms: 2.9,  gust_ms: 4.4,  rain_mmh: 1.2, temp: 24, humidity: 68, clouds: 45, visibility: 9.8,  description: 'lluvia ligera' },
    Cartagena:   { wind_ms: 7.5,  gust_ms: 10.8, rain_mmh: 0.0, temp: 32, humidity: 78, clouds: 20, visibility: 12.0, description: 'cielo despejado' },
    Barranquilla:{ wind_ms: 8.1,  gust_ms: 12.0, rain_mmh: 0.0, temp: 33, humidity: 74, clouds: 15, visibility: 14.0, description: 'cielo despejado' },
  };

  return Object.entries(bases).map(([city, b]) => {
    const jitter = (v, pct) => +(v * (1 + (Math.random() - 0.5) * pct)).toFixed(2);
    const wind_ms   = jitter(b.wind_ms, 0.15);
    const gust_ms   = jitter(b.gust_ms, 0.2);
    const wind_mph  = +(wind_ms * 2.23694).toFixed(1);
    const gust_mph  = +(gust_ms * 2.23694).toFixed(1);

    return {
      city,
      wind_ms, wind_mph, gust_ms, gust_mph,
      rain_mmh:   Math.max(0, jitter(b.rain_mmh, 0.5)),
      temp:       jitter(b.temp, 0.03),
      feels_like: jitter(b.temp - 1, 0.04),
      humidity:   Math.min(100, jitter(b.humidity, 0.05)),
      pressure:   jitter(1013, 0.01),
      clouds:     Math.min(100, jitter(b.clouds, 0.15)),
      visibility: jitter(b.visibility, 0.08),
      description: b.description,
      icon: b.clouds > 60 ? '04d' : b.rain_mmh > 0 ? '10d' : '01d',
      operability: getOperability({
        wind_speed: wind_ms, wind_gust: gust_ms,
        rain: b.rain_mmh > 0 ? { '1h': b.rain_mmh } : undefined,
        clouds: { all: b.clouds }, visibility: b.visibility * 1000,
      }),
      updated_at: new Date().toISOString(),
    };
  });
}
