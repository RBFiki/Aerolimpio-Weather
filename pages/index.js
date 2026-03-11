import { useState, useEffect, useCallback } from 'react';
import Head from 'next/head';
import { HISTORICAL, getCityStats } from '../lib/historical';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, Cell, Legend
} from 'recharts';

const CITIES = ['Bogotá', 'Medellín', 'Cartagena', 'Barranquilla'];

const OP_CONFIG = {
  GO:      { label: 'OPERABLE',   color: '#16a34a', bg: 'rgba(22,163,74,0.08)',  border: 'rgba(22,163,74,0.25)',   icon: '✅' },
  CAUTION: { label: 'PRECAUCIÓN', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.3)',  icon: '🟡' },
  NO_FLY:  { label: 'NO OPERABLE',color: '#ef4444', bg: 'rgba(239,68,68,0.1)',   border: 'rgba(239,68,68,0.3)',   icon: '🔴' },
};

// ── Reusable UI components ────────────────────────────────────────────────────

const Card = ({ children, style = {}, className = '' }) => (
  <div className={className} style={{
    background: '#ffffff',
    border: '1px solid #e2e8f0',
    borderRadius: 12,
    padding: 20,
    boxShadow: '0 1px 4px rgba(13,43,78,0.06)',
    ...style,
  }}>
    {children}
  </div>
);

const Label = ({ children }) => (
  <div style={{ fontSize: 10, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 1.2, marginBottom: 6, fontWeight: 600 }}>
    {children}
  </div>
);

const Mono = ({ children, style = {} }) => (
  <span style={{ fontFamily: "'DM Mono', monospace", ...style }}>{children}</span>
);

const MiniBar = ({ value, max, color }) => (
  <div style={{ width: '100%', height: 4, background: '#e2e8f0', borderRadius: 2, overflow: 'hidden', marginTop: 4 }}>
    <div style={{ width: `${Math.min(100, (value / max) * 100)}%`, height: '100%', background: color, borderRadius: 2, transition: 'width 0.8s ease' }} />
  </div>
);

const Spinner = () => (
  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 200 }}>
    <div className="spin" style={{ width: 32, height: 32, borderRadius: '50%', border: '3px solid #e2e8f0', borderTopColor: '#F5A623' }} />
  </div>
);

// ── Wind Gauge ────────────────────────────────────────────────────────────────
const WindGauge = ({ windMph, size = 130 }) => {
  const max = 50;
  const pct = Math.min(windMph / max, 1);
  const totalArc = 240;
  const startDeg = -120;
  const endDeg = startDeg + totalArc * pct;
  const toRad = d => d * Math.PI / 180;
  const cx = size / 2, cy = size / 2, r = size * 0.37;
  const color = windMph < 20 ? '#22c55e' : windMph < 30 ? '#f59e0b' : '#ef4444';

  // Background arc
  const bgStart = { x: cx + r * Math.cos(toRad(startDeg)), y: cy + r * Math.sin(toRad(startDeg)) };
  const bgEnd   = { x: cx + r * Math.cos(toRad(startDeg + totalArc)), y: cy + r * Math.sin(toRad(startDeg + totalArc)) };

  // Filled arc
  const fEnd = { x: cx + r * Math.cos(toRad(endDeg)), y: cy + r * Math.sin(toRad(endDeg)) };
  const largeArc = pct > 0.5 ? 1 : 0;
  const sw = size * 0.075;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <path d={`M ${bgStart.x} ${bgStart.y} A ${r} ${r} 0 1 1 ${bgEnd.x} ${bgEnd.y}`}
        fill="none" stroke="#e2e8f0" strokeWidth={sw} strokeLinecap="round" />
      {pct > 0.01 && (
        <path d={`M ${bgStart.x} ${bgStart.y} A ${r} ${r} 0 ${largeArc} 1 ${fEnd.x} ${fEnd.y}`}
          fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round"
          style={{ filter: `drop-shadow(0 0 6px ${color}80)` }} />
      )}
      {/* Zone markers */}
      {[
        { pct: 20/50, label: '20', color: '#f59e0b' },
        { pct: 30/50, label: '30', color: '#ef4444' },
      ].map(m => {
        const mDeg = startDeg + totalArc * m.pct;
        const mx = cx + (r + sw * 1.8) * Math.cos(toRad(mDeg));
        const my = cy + (r + sw * 1.8) * Math.sin(toRad(mDeg));
        return <circle key={m.label} cx={mx} cy={my} r={2} fill={m.color} />;
      })}
      <text x={cx} y={cy - 4} textAnchor="middle" fill="#0D2B4E" fontSize={size * 0.2} fontWeight="700" fontFamily="'DM Mono', monospace">
        {windMph.toFixed(1)}
      </text>
      <text x={cx} y={cy + size * 0.13} textAnchor="middle" fill="#64748b" fontSize={size * 0.09} fontFamily="'DM Sans', sans-serif">
        mph
      </text>
      <text x={cx + r * Math.cos(toRad(startDeg)) - 2} y={cy + r * Math.sin(toRad(startDeg)) + 12}
        textAnchor="middle" fill="#94a3b8" fontSize={size * 0.08}>0</text>
      <text x={cx + r * Math.cos(toRad(startDeg + totalArc)) + 2} y={cy + r * Math.sin(toRad(startDeg + totalArc)) + 12}
        textAnchor="middle" fill="#94a3b8" fontSize={size * 0.08}>50</text>
    </svg>
  );
};

// ── Custom Tooltip ────────────────────────────────────────────────────────────
const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ fontWeight: 600, marginBottom: 6, color: '#0D2B4E' }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ color: p.color, display: 'flex', gap: 8, alignItems: 'center' }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: p.color, display: 'inline-block' }} />
          {p.name}: <b><Mono>{p.value}</Mono></b>
        </div>
      ))}
    </div>
  );
};

// ── OperabilityBadge ──────────────────────────────────────────────────────────
const OpBadge = ({ status, small }) => {
  const cfg = OP_CONFIG[status] || OP_CONFIG.GO;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: small ? '2px 7px' : '4px 10px',
      borderRadius: 20,
      background: cfg.bg, border: `1px solid ${cfg.border}`,
      color: cfg.color, fontSize: small ? 10 : 12, fontWeight: 600,
    }}>
      {cfg.icon} {cfg.label}
    </span>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [selectedCity, setSelectedCity] = useState('Bogotá');
  const [weatherData, setWeatherData]   = useState({});
  const [forecastData, setForecastData] = useState(null);
  const [loading, setLoading]           = useState(true);
  const [forecastLoading, setFcastLoad] = useState(false);
  const [activeTab, setActiveTab]       = useState('dashboard');
  const [dataSource, setDataSource]     = useState('');
  const [lastUpdated, setLastUpdated]   = useState('');
  const [alertDismissed, setAlertDismissed] = useState({});

  // Fetch live weather for all cities
  const fetchWeather = useCallback(async () => {
    try {
      const res = await fetch('/api/weather');
      const json = await res.json();
      const map = {};
      json.data.forEach(d => { map[d.city] = d; });
      setWeatherData(map);
      setDataSource(json.source);
      setLastUpdated(new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }));
    } catch (e) {
      console.error('Weather fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch forecast for selected city
  const fetchForecast = useCallback(async (city) => {
    setFcastLoad(true);
    try {
      const res = await fetch(`/api/forecast?city=${encodeURIComponent(city)}`);
      const json = await res.json();
      setForecastData(json.source === 'live' ? json : json.data);
    } catch (e) {
      console.error('Forecast fetch error:', e);
    } finally {
      setFcastLoad(false);
    }
  }, []);

  useEffect(() => {
    fetchWeather();
    const interval = setInterval(fetchWeather, 600000); // refresh every 10 min
    return () => clearInterval(interval);
  }, [fetchWeather]);

  useEffect(() => {
    fetchForecast(selectedCity);
  }, [selectedCity, fetchForecast]);

  const city     = selectedCity;
  const live     = weatherData[city] || {};
  const op       = live.operability || { status: 'GO', label: 'OPERABLE', reasons: [] };
  const opCfg    = OP_CONFIG[op.status] || OP_CONFIG.GO;
  const hist     = HISTORICAL[city];
  const stats    = getCityStats(city);
  const forecast = forecastData?.forecast || forecastData?.data?.forecast || [];
  const hourly   = forecastData?.hourly   || forecastData?.data?.hourly   || [];

  // Active alerts across all cities
  const alerts = CITIES.flatMap(c => {
    const d = weatherData[c];
    if (!d) return [];
    const o = d.operability || {};
    if (o.status === 'GO') return [];
    return [{
      city: c,
      status: o.status,
      reasons: o.reasons || [],
      wind: d.wind_mph,
      rain: d.rain_mmh,
    }];
  }).filter(a => !alertDismissed[`${a.city}-${a.status}`]);

  const s = {
    page: { minHeight: '100vh', background: '#f8fafc', display: 'flex', flexDirection: 'column' },
    header: {
      background: '#ffffff',
      borderBottom: '1px solid #e2e8f0',
      padding: '14px 24px',
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      gap: 12, flexWrap: 'wrap', position: 'sticky', top: 0, zIndex: 100,
    },
    logo: { display: 'flex', alignItems: 'center', gap: 10 },

    nav: { display: 'flex', gap: 2 },
    navBtn: (active) => ({
      padding: '7px 18px', borderRadius: 8, 
      border: active ? '1px solid rgba(13,43,78,0.2)' : '1px solid transparent',
      background: active ? 'rgba(13,43,78,0.06)' : 'transparent',
      color: active ? '#0D2B4E' : '#64748b',
      fontSize: 13, fontWeight: active ? 600 : 400, transition: 'all 0.2s',
    }),
    cityTabs: {
      display: 'flex', gap: 0, padding: '0 24px', borderBottom: '1px solid #e2e8f0', background: '#ffffff',
    },
    cityBtn: (active) => ({
      padding: '9px 20px',
      borderRadius: 0,
      border: 'none',
      borderBottom: active ? '3px solid #F5A623' : '3px solid transparent',
      background: 'transparent',
      color: active ? '#0D2B4E' : '#94a3b8',
      fontSize: 13, fontWeight: active ? 700 : 500,
      transition: 'all 0.15s',
    }),
    content: { padding: 20, flex: 1, display: 'flex', flexDirection: 'column', gap: 12 },
  };

  return (
    <>
      <Head>
        <title>Aerolimpio — Plataforma Climática para Drones</title>
        <meta name="description" content="Análisis climático en tiempo real para operaciones de drones en Colombia" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🚁</text></svg>" />
      </Head>

      <div style={s.page}>

        {/* ── Header ── */}
        <header style={s.header}>
          <div style={s.logo}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <svg width="42" height="42" viewBox="0 0 42 42" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="21" cy="21" r="21" fill="#0D2B4E"/>
                <circle cx="21" cy="21" r="17" fill="none" stroke="#F5A623" strokeWidth="1.5"/>
                <text x="21" y="26" textAnchor="middle" fontSize="18" fill="#F5A623">🚁</text>
              </svg>
              <div>
                <div style={{ fontSize: 17, fontWeight: 800, color: '#0D2B4E', letterSpacing: -0.5, lineHeight: 1 }}>AEROLIMPIO</div>
                <div style={{ fontSize: 9, color: '#F5A623', letterSpacing: 2.5, textTransform: 'uppercase', marginTop: 3, fontWeight: 700 }}>WEATHER OPS PLATFORM</div>
              </div>
            </div>
          </div>

          <nav style={s.nav}>
            {[
              { id: 'dashboard', label: '📡 Dashboard' },
              { id: 'historico', label: '📊 Histórico' },
              { id: 'alertas',   label: `🔔 Alertas${alerts.length ? ` (${alerts.length})` : ''}` },
            ].map(tab => (
              <button key={tab.id} style={s.navBtn(activeTab === tab.id)} onClick={() => setActiveTab(tab.id)}>
                {tab.label}
              </button>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: '#94a3b8' }}>
            {dataSource === 'live'
              ? <><span className="pulse" style={{ width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' }} /> Live OpenWeather · {lastUpdated}</>
              : <><span className="pulse" style={{ width: 7, height: 7, borderRadius: '50%', background: '#f59e0b', display: 'inline-block' }} /> Demo · {lastUpdated || 'cargando...'}</>
            }
            <button onClick={fetchWeather} style={{ marginLeft: 4, background: '#F5A623', border: '1px solid #F5A623', borderRadius: 6, padding: '4px 12px', color: '#0D2B4E', fontSize: 11, fontWeight: 700 }}>
              ↺ Actualizar
            </button>
          </div>
        </header>

        {/* ── City Tabs ── */}
        <div style={s.cityTabs}>
          {CITIES.map(c => {
            const d = weatherData[c] || {};
            const o = d.operability || { status: 'GO' };
            const cfg = OP_CONFIG[o.status] || OP_CONFIG.GO;
            return (
              <button key={c} style={s.cityBtn(selectedCity === c)} onClick={() => setSelectedCity(c)}>
                {cfg.icon} {c}
              </button>
            );
          })}
        </div>

        {/* ── Content ── */}
        <main style={s.content}>
          {loading ? <Spinner /> : (

            <>
              {/* ══ DASHBOARD ══ */}
              {activeTab === 'dashboard' && (
                <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                  {/* Row 1: Status + Wind + Stats */}
                  <div style={{ display: 'grid', gridTemplateColumns: '180px 160px 1fr 1fr 1fr', gap: 12, alignItems: 'stretch' }}>

                    {/* Operability status */}
                    <Card style={{ background: opCfg.bg, border: `1px solid ${opCfg.border}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 6, padding: 16 }}>
                      <div style={{ fontSize: 42 }}>{opCfg.icon}</div>
                      <div style={{ fontSize: 16, fontWeight: 700, color: opCfg.color }}>{opCfg.label}</div>
                      <div style={{ fontSize: 11, color: '#64748b' }}>{city}</div>
                      {op.reasons?.length > 0 && (
                        <div style={{ marginTop: 4 }}>
                          {op.reasons.map((r, i) => (
                            <div key={i} style={{ fontSize: 10, color: opCfg.color, background: `${opCfg.color}18`, padding: '2px 6px', borderRadius: 4, marginTop: 2 }}>{r}</div>
                          ))}
                        </div>
                      )}
                    </Card>

                    {/* Wind gauge */}
                    <Card style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: 14 }}>
                      <Label>Viento</Label>
                      <WindGauge windMph={live.wind_mph || 0} size={120} />
                      <div style={{ fontSize: 11, color: '#64748b' }}>
                        Ráfaga: <Mono style={{ color: (live.gust_mph || 0) > 28 ? '#f59e0b' : '#0D2B4E' }}>{(live.gust_mph || 0).toFixed(1)} mph</Mono>
                      </div>
                    </Card>

                    {/* Rain */}
                    <Card>
                      <Label>Precipitación</Label>
                      <div style={{ fontSize: 30, fontWeight: 700 }}>
                        <Mono>{(live.rain_mmh || 0).toFixed(1)}</Mono>
                        <span style={{ fontSize: 14, fontWeight: 400, color: '#64748b' }}> mm/h</span>
                      </div>
                      <MiniBar value={live.rain_mmh || 0} max={15} color="#3b82f6" />
                      <div style={{ fontSize: 11, color: '#64748b', marginTop: 6 }}>
                        {(live.rain_mmh || 0) === 0 ? '☀️ Sin lluvia' : (live.rain_mmh || 0) < 1 ? '🌦️ Llovizna' : (live.rain_mmh || 0) < 5 ? '🌧️ Lluvia moderada' : '⛈️ Lluvia intensa'}
                      </div>
                      <div style={{ marginTop: 10 }}>
                        <Label>Nubosidad</Label>
                        <div style={{ fontSize: 20, fontWeight: 700 }}><Mono>{Math.round(live.clouds || 0)}%</Mono></div>
                        <MiniBar value={live.clouds || 0} max={100} color="#64748b" />
                      </div>
                    </Card>

                    {/* Temp & Humidity */}
                    <Card>
                      <Label>Temperatura</Label>
                      <div style={{ fontSize: 30, fontWeight: 700 }}><Mono>{(live.temp || 0).toFixed(0)}</Mono><span style={{ fontSize: 14, color: '#64748b' }}>°C</span></div>
                      <div style={{ fontSize: 11, color: '#64748b', marginBottom: 10 }}>Sensación: {(live.feels_like || 0).toFixed(0)}°C</div>
                      <Label>Humedad</Label>
                      <div style={{ fontSize: 20, fontWeight: 700 }}><Mono>{Math.round(live.humidity || 0)}%</Mono></div>
                      <MiniBar value={live.humidity || 0} max={100} color="#06b6d4" />
                      <div style={{ marginTop: 10 }}>
                        <Label>Visibilidad</Label>
                        <div style={{ fontSize: 20, fontWeight: 700 }}><Mono>{(live.visibility || 0).toFixed(1)}</Mono> <span style={{ fontSize: 12, color: '#64748b' }}>km</span></div>
                      </div>
                    </Card>

                    {/* Risk factors */}
                    <Card>
                      <Label>Factores de riesgo</Label>
                      {[
                        { name: 'Viento',       val: live.wind_mph || 0,  unit: 'mph', warn: 20,  danger: 30 },
                        { name: 'Ráfaga',       val: live.gust_mph || 0,  unit: 'mph', warn: 28,  danger: 40 },
                        { name: 'Lluvia',       val: live.rain_mmh || 0,  unit: 'mm/h',warn: 1,   danger: 5  },
                        { name: 'Nubosidad',    val: live.clouds || 0,    unit: '%',   warn: 70,  danger: 85 },
                        { name: 'Visibilidad',  val: live.visibility || 0,unit: 'km',  warn: 5,   danger: 3, invert: true },
                      ].map(f => {
                        const bad = f.invert ? f.val <= f.danger : f.val >= f.danger;
                        const mid = f.invert ? f.val <= f.warn : f.val >= f.warn;
                        const c = bad ? '#ef4444' : mid ? '#f59e0b' : '#22c55e';
                        return (
                          <div key={f.name} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #f1f5f9' }}>
                            <span style={{ fontSize: 12, color: '#64748b' }}>{f.name}</span>
                            <span style={{ fontSize: 13, fontWeight: 600, color: c }}>
                              <Mono>{f.val.toFixed(1)} {f.unit}</Mono>
                            </span>
                          </div>
                        );
                      })}
                    </Card>
                  </div>

                  {/* Row 2: Hourly wind chart */}
                  {hourly.length > 0 && (
                    <Card>
                      <Label>⚡ Viento por hora (próximas 24h)</Label>
                      <ResponsiveContainer width="100%" height={160}>
                        <AreaChart data={hourly} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
                          <defs>
                            <linearGradient id="windGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#1558A8" stopOpacity={0.4} />
                              <stop offset="95%" stopColor="#1558A8" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip content={<CustomTooltip />} />
                          <Area type="monotone" dataKey="windMph" name="Viento (mph)" stroke="#2C7BB6" fill="url(#windGrad)" strokeWidth={2} dot={false} />
                          <Area type="monotone" dataKey="gustMph" name="Ráfaga (mph)" stroke="#f59e0b" fill="none" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                          {/* Threshold lines */}
                          <Area type="monotone" dataKey={() => 20} stroke="rgba(245,158,11,0.3)" fill="none" strokeWidth={1} strokeDasharray="2 4" dot={false} name="Límite precaución" />
                          <Area type="monotone" dataKey={() => 30} stroke="rgba(239,68,68,0.3)" fill="none" strokeWidth={1} strokeDasharray="2 4" dot={false} name="Límite no volar" />
                        </AreaChart>
                      </ResponsiveContainer>
                      <div style={{ display: 'flex', gap: 16, fontSize: 11, color: '#64748b', marginTop: 4 }}>
                        <span style={{ color: '#1558A8' }}>— Viento</span>
                        <span style={{ color: '#f59e0b' }}>--- Ráfaga</span>
                        <span style={{ color: 'rgba(245,158,11,0.5)' }}>--- 20mph (precaución)</span>
                        <span style={{ color: 'rgba(239,68,68,0.5)' }}>--- 30mph (no volar)</span>
                      </div>
                    </Card>
                  )}

                  {/* Row 3: 7-day forecast */}
                  {forecastLoading ? <Spinner /> : forecast.length > 0 && (
                    <Card>
                      <Label>📅 Pronóstico 7 días — {city}</Label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, marginTop: 8 }}>
                        {forecast.map((f, i) => {
                          const cfg = OP_CONFIG[f.op?.status] || OP_CONFIG.GO;
                          return (
                            <div key={i} style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 10, padding: '12px 8px', textAlign: 'center' }}>
                              <div style={{ fontSize: 11, color: '#64748b', marginBottom: 4 }}>{f.day}</div>
                              <div style={{ fontSize: 22, marginBottom: 4 }}>{cfg.icon}</div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: cfg.color }}>
                                <Mono>{f.windMph}</Mono> mph
                              </div>
                              <div style={{ fontSize: 11, color: '#3b82f6', marginTop: 3 }}>
                                💧 {f.rainChance}%
                              </div>
                              <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>
                                {f.description || ''}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </Card>
                  )}

                  {/* Row 4: All cities quick grid */}
                  <Card>
                    <Label>🗺️ Todas las ciudades — ahora</Label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 8 }}>
                      {CITIES.map(c => {
                        const d = weatherData[c] || {};
                        const o = d.operability || { status: 'GO', reasons: [] };
                        const cfg = OP_CONFIG[o.status] || OP_CONFIG.GO;
                        return (
                          <div key={c} onClick={() => setSelectedCity(c)} style={{
                            background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 10,
                            padding: 14, cursor: 'pointer', transition: 'all 0.15s',
                          }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                              <span style={{ fontWeight: 700, fontSize: 14 }}>{c}</span>
                              <OpBadge status={o.status} small />
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, fontSize: 12 }}>
                              {[
                                ['💨', `${(d.wind_mph || 0).toFixed(0)} mph`],
                                ['🌧️', `${(d.rain_mmh || 0).toFixed(1)} mm/h`],
                                ['🌡️', `${(d.temp || 0).toFixed(0)}°C`],
                                ['☁️', `${Math.round(d.clouds || 0)}%`],
                              ].map(([icon, val]) => (
                                <div key={icon} style={{ color: '#475569' }}>
                                  {icon} <Mono style={{ color: '#0D2B4E' }}>{val}</Mono>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}

              {/* ══ HISTÓRICO ══ */}
              {activeTab === 'historico' && (
                <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                  {/* Annual KPIs */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                    {[
                      { label: 'Días Operables / año', val: stats.totalOperable, color: '#22c55e', of: 365 },
                      { label: 'Días con Precaución', val: stats.totalCaution,  color: '#f59e0b', of: 365 },
                      { label: 'Días No Operables',   val: stats.totalNoFly,    color: '#ef4444', of: 365 },
                      { label: 'Eficiencia anual',    val: `${stats.efficiency}%`, color: '#3b82f6', of: null },
                    ].map((item, i) => (
                      <Card key={i}>
                        <Label>{item.label}</Label>
                        <div style={{ fontSize: 34, fontWeight: 700, color: item.color }}><Mono>{item.val}</Mono></div>
                        {item.of && (
                          <>
                            <MiniBar value={typeof item.val === 'number' ? item.val : 0} max={item.of} color={item.color} />
                            <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 4 }}>
                              {Math.round((typeof item.val === 'number' ? item.val : 0) / item.of * 100)}% del año
                            </div>
                          </>
                        )}
                      </Card>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 12 }}>
                    {/* Monthly chart */}
                    <Card>
                      <Label>📆 Días operables por mes — {city}</Label>
                      <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 10 }}>{stats.note}</div>
                      <ResponsiveContainer width="100%" height={200}>
                        <BarChart data={hist.monthlyAvg} margin={{ top: 0, right: 0, bottom: 0, left: -25 }}>
                          <XAxis dataKey="month" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                          <Tooltip content={<CustomTooltip />} />
                          <Legend wrapperStyle={{ fontSize: 11, color: '#64748b' }} />
                          <Bar dataKey="operable"  name="Operable"   stackId="a" fill="#22c55e" opacity={0.85} />
                          <Bar dataKey="caution"   name="Precaución" stackId="a" fill="#f59e0b" opacity={0.85} />
                          <Bar dataKey="no_fly"    name="No Operable" stackId="a" fill="#ef4444" opacity={0.85} radius={[3, 3, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Card>

                    {/* Best/Worst + highlights */}
                    <Card>
                      <Label>📌 Highlights — {city}</Label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
                        <div style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, padding: 12 }}>
                          <div style={{ fontSize: 11, color: '#22c55e', fontWeight: 600 }}>⭐ Mejor mes</div>
                          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>{stats.bestMonth.month}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{stats.bestMonth.operable} días operables</div>
                        </div>
                        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: 12 }}>
                          <div style={{ fontSize: 11, color: '#ef4444', fontWeight: 600 }}>⚠️ Peor mes</div>
                          <div style={{ fontSize: 20, fontWeight: 700, marginTop: 2 }}>{stats.worstMonth.month}</div>
                          <div style={{ fontSize: 12, color: '#64748b' }}>{stats.worstMonth.no_fly} días no operables</div>
                        </div>
                        <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6, padding: '8px 0' }}>
                          En temporada seca la operabilidad sube al{' '}
                          <span style={{ color: '#22c55e', fontWeight: 600 }}>
                            {Math.round(hist.monthlyAvg.filter(m => m.operable > 20).reduce((a, m) => a + m.operable, 0) /
                              (hist.monthlyAvg.filter(m => m.operable > 20).length * 31) * 100)}%
                          </span>.
                        </div>
                      </div>
                    </Card>
                  </div>

                  {/* Monthly table */}
                  <Card>
                    <Label>📋 Tabla mensual detallada — {city}</Label>
                    <div style={{ overflowX: 'auto' }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 8 }}>
                        <thead>
                          <tr style={{ borderBottom: '1px solid #f1f5f9' }}>
                            {['Mes', 'Viento avg', 'Lluvia mm', '🟢 Días OK', '🟡 Precaución', '🔴 No Volar', 'Operabilidad'].map(h => (
                              <th key={h} style={{ padding: '8px 14px', textAlign: 'left', color: '#64748b', fontWeight: 500, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.8, whiteSpace: 'nowrap' }}>{h}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {hist.monthlyAvg.map((m, i) => {
                            const total = m.operable + m.caution + m.no_fly;
                            const pct = Math.round(m.operable / total * 100);
                            const isBest = m.month === stats.bestMonth.month;
                            const isWorst = m.month === stats.worstMonth.month;
                            return (
                              <tr key={i} style={{
                                borderBottom: '1px solid #f1f5f9',
                                background: isBest ? 'rgba(34,197,94,0.04)' : isWorst ? 'rgba(239,68,68,0.04)' : 'transparent',
                              }}>
                                <td style={{ padding: '10px 14px', fontWeight: 600 }}>
                                  {m.month} {isBest ? '⭐' : isWorst ? '⚠️' : ''}
                                </td>
                                <td style={{ padding: '10px 14px' }}><Mono>{m.windMph.toFixed(1)} mph</Mono></td>
                                <td style={{ padding: '10px 14px' }}><Mono>{m.rain}</Mono></td>
                                <td style={{ padding: '10px 14px', color: '#22c55e', fontWeight: 700 }}>{m.operable}</td>
                                <td style={{ padding: '10px 14px', color: '#f59e0b', fontWeight: 700 }}>{m.caution}</td>
                                <td style={{ padding: '10px 14px', color: '#ef4444', fontWeight: 700 }}>{m.no_fly}</td>
                                <td style={{ padding: '10px 14px' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                    <div style={{ flex: 1, height: 6, background: '#e2e8f0', borderRadius: 3, overflow: 'hidden', minWidth: 60 }}>
                                      <div style={{ width: `${pct}%`, height: '100%', background: pct > 70 ? '#22c55e' : pct > 55 ? '#f59e0b' : '#ef4444', borderRadius: 3 }} />
                                    </div>
                                    <Mono style={{ fontSize: 12, minWidth: 32 }}>{pct}%</Mono>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </Card>

                  {/* City comparison */}
                  <Card>
                    <Label>🏙️ Comparación anual entre ciudades</Label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginTop: 8 }}>
                      {CITIES.map(c => {
                        const st = getCityStats(c);
                        const color = st.efficiency > 68 ? '#22c55e' : st.efficiency > 58 ? '#f59e0b' : '#ef4444';
                        return (
                          <div key={c} onClick={() => setSelectedCity(c)} style={{ background: '#ffffff', border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', borderRadius: 10, padding: 14, cursor: 'pointer', transition: 'border 0.15s' }}>
                            <div style={{ fontWeight: 700, marginBottom: 4 }}>{c}</div>
                            <div style={{ fontSize: 32, fontWeight: 700, color }}><Mono>{st.efficiency}%</Mono></div>
                            <div style={{ fontSize: 11, color: '#94a3b8', marginBottom: 8 }}>operabilidad anual</div>
                            <MiniBar value={st.efficiency} max={100} color={color} />
                            <div style={{ marginTop: 8, fontSize: 12, display: 'flex', flexDirection: 'column', gap: 2 }}>
                              <span style={{ color: '#22c55e' }}>✔ {st.totalOperable} días OK</span>
                              <span style={{ color: '#ef4444' }}>✖ {st.totalNoFly} días NO</span>
                              <span style={{ color: '#64748b' }}>⭐ Mejor: {st.bestMonth.month}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </div>
              )}

              {/* ══ ALERTAS ══ */}
              {activeTab === 'alertas' && (
                <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                  <Card>
                    <Label>🔔 Alertas activas</Label>
                    {alerts.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '32px 0', color: '#22c55e', fontSize: 15 }}>
                        ✅ Sin alertas. Todas las ciudades en condiciones operables.
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                        {alerts.map((a, i) => {
                          const cfg = OP_CONFIG[a.status];
                          return (
                            <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 12, padding: '12px 16px', background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 8 }}>
                              <span className="pulse" style={{ width: 8, height: 8, borderRadius: '50%', background: cfg.color, display: 'inline-block', marginTop: 4, flexShrink: 0 }} />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, color: cfg.color }}>{cfg.icon} {a.city} — {cfg.label}</div>
                                <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                                  {a.reasons.join(' · ')}
                                </div>
                              </div>
                              <button onClick={() => setAlertDismissed(p => ({ ...p, [`${a.city}-${a.status}`]: true }))}
                                style={{ background: 'rgba(245,166,35,0.12)', border: '1px solid rgba(245,166,35,0.3)', borderRadius: 4, color: '#92400e', fontSize: 11, padding: '2px 10px', fontWeight: 500 }}>
                                Descartar
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </Card>

                  {/* Thresholds reference */}
                  <Card>
                    <Label>⚙️ Umbrales operacionales — Apellix + RAC 100</Label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 10 }}>
                      {[
                        { status: 'GO',      rules: ['Viento < 20 mph', 'Ráfaga < 28 mph', 'Lluvia < 1 mm/h', 'Nubosidad < 70%', 'Visibilidad > 5 km'] },
                        { status: 'CAUTION', rules: ['Viento 20–30 mph', 'Ráfaga 28–40 mph', 'Lluvia 1–5 mm/h', 'Nubosidad 70–85%', 'Visibilidad 3–5 km'] },
                        { status: 'NO_FLY',  rules: ['Viento > 30 mph', 'Ráfaga > 40 mph', 'Lluvia > 5 mm/h', 'Nubosidad > 85%', 'Visibilidad < 3 km'] },
                      ].map(cat => {
                        const cfg = OP_CONFIG[cat.status];
                        return (
                          <div key={cat.status} style={{ background: cfg.bg, border: `1px solid ${cfg.border}`, borderRadius: 8, padding: 14 }}>
                            <div style={{ fontWeight: 700, color: cfg.color, marginBottom: 10 }}>{cfg.icon} {cfg.label}</div>
                            {cat.rules.map((r, i) => (
                              <div key={i} style={{ fontSize: 12, color: '#475569', marginBottom: 4 }}>
                                <span style={{ color: cfg.color }}>›</span> {r}
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  </Card>


                </div>
              )}
            </>
          )}
        </main>

        {/* Footer */}
        <footer style={{ padding: '12px 24px', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#94a3b8' }}>
          <span>© 2026 Aerolimpio SAS — Plataforma Climática para Operaciones UAS</span>
          <span>Datos: OpenWeather · IDEAM · RAC 100</span>
        </footer>
      </div>
    </>
  );
}
