# 🚁 Aerolimpio — Plataforma Climática para Drones

Dashboard en tiempo real para análisis de condiciones operacionales de drones en Colombia.

## ✨ Features

- **Datos en vivo** via OpenWeather API (actualización cada 10 min)
- **4 ciudades**: Bogotá, Medellín, Cartagena, Barranquilla
- **Clasificación automática**: 🟢 Operable / 🟡 Precaución / 🔴 No Operable
- **Gauge de viento** con umbrales visuales
- **Pronóstico 7 días** con operabilidad por día
- **Análisis histórico anual** con datos IDEAM
- **Sistema de alertas** en tiempo real
- **Modo demo** (sin API key, con datos realistas)

## 🚀 Deploy en Vercel (5 minutos)

### 1. Sube a GitHub

```bash
git init
git add .
git commit -m "Aerolimpio Weather Platform"
git remote add origin https://github.com/TU_USUARIO/aerolimpio-weather.git
git push -u origin main
```

### 2. Deploy en Vercel

1. Ve a [vercel.com](https://vercel.com) → **New Project**
2. Importa tu repositorio de GitHub
3. En **Environment Variables** agrega:
   ```
   OPENWEATHER_API_KEY = tu_api_key_aqui
   ```
4. Click **Deploy** → ¡Listo! URL pública en ~2 minutos

### 3. Obtener API Key de OpenWeather (gratis)

1. Crea cuenta en [openweathermap.org](https://openweathermap.org)
2. Ve a **API keys** en tu perfil
3. Copia la key generada automáticamente
4. Plan **Free**: 1,000 llamadas/día — más que suficiente

> **Sin API key**: La plataforma funciona con datos demo realistas.

## 🛠️ Desarrollo local

```bash
# Instalar dependencias
npm install

# Crear archivo de entorno
cp .env.example .env.local
# Edita .env.local y agrega tu OPENWEATHER_API_KEY

# Correr en desarrollo
npm run dev
# Abre http://localhost:3000
```

## 🏗️ Estructura del proyecto

```
aerolimpio-weather/
├── pages/
│   ├── index.js          # Dashboard principal
│   └── api/
│       ├── weather.js    # API: clima en vivo (4 ciudades)
│       └── forecast.js   # API: pronóstico 7 días + horario
├── lib/
│   └── historical.js     # Datos históricos IDEAM
├── styles/
│   └── globals.css
└── .env.example          # Template de variables de entorno
```

## ⚙️ Umbrales operacionales (Apellix + RAC 100)

| Condición | 🟢 Operable | 🟡 Precaución | 🔴 No Operable |
|-----------|-------------|---------------|----------------|
| Viento    | < 20 mph    | 20–30 mph     | > 30 mph       |
| Ráfaga    | < 28 mph    | 28–40 mph     | > 40 mph       |
| Lluvia    | < 1 mm/h    | 1–5 mm/h      | > 5 mm/h       |
| Nubosidad | < 70%       | 70–85%        | > 85%          |
| Visibilidad | > 5 km   | 3–5 km        | < 3 km         |

## 📊 Operabilidad anual estimada

| Ciudad       | Días Operables | Eficiencia |
|--------------|----------------|------------|
| Barranquilla | ~255 días      | ~70%       |
| Cartagena    | ~248 días      | ~68%       |
| Medellín     | ~224 días      | ~61%       |
| Bogotá       | ~214 días      | ~59%       |

*Fuente: IDEAM + ERA5 reanalysis*

## 🔮 Roadmap (próximas features)

- [ ] Mapa de viento con Windy API
- [ ] Alertas push (Telegram/WhatsApp)
- [ ] Histórico guardado en base de datos (TimescaleDB)
- [ ] Integración con planes de vuelo RAC 100
- [ ] App móvil (React Native)
