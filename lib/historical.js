// lib/historical.js
// Historical climate data for Colombian cities
// Sources: IDEAM, WorldBank Climate, ERA5 reanalysis
// All wind values in mph, rain in mm/month

export const HISTORICAL = {
  Bogotá: {
    note: "Altitud 2600m. Dos temporadas lluviosas: Mar-May y Sep-Nov. Vientos moderados del E.",
    monthlyAvg: [
      { month: "Ene", windMph: 5.1,  rain: 58,  storms: 8,  operable: 22, caution: 6, no_fly: 3 },
      { month: "Feb", windMph: 5.7,  rain: 62,  storms: 9,  operable: 20, caution: 6, no_fly: 2 },
      { month: "Mar", windMph: 5.5,  rain: 102, storms: 14, operable: 17, caution: 8, no_fly: 6 },
      { month: "Abr", windMph: 4.9,  rain: 142, storms: 18, operable: 14, caution: 9, no_fly: 7 },
      { month: "May", windMph: 4.6,  rain: 138, storms: 17, operable: 15, caution: 9, no_fly: 7 },
      { month: "Jun", windMph: 5.0,  rain: 68,  storms: 10, operable: 20, caution: 7, no_fly: 3 },
      { month: "Jul", windMph: 6.1,  rain: 48,  storms: 7,  operable: 22, caution: 7, no_fly: 2 },
      { month: "Ago", windMph: 6.3,  rain: 52,  storms: 8,  operable: 21, caution: 8, no_fly: 2 },
      { month: "Sep", windMph: 5.2,  rain: 112, storms: 15, operable: 16, caution: 9, no_fly: 5 },
      { month: "Oct", windMph: 4.8,  rain: 162, storms: 20, operable: 13, caution: 10, no_fly: 8 },
      { month: "Nov", windMph: 4.7,  rain: 142, storms: 18, operable: 14, caution: 9,  no_fly: 7 },
      { month: "Dic", windMph: 5.0,  rain: 72,  storms: 10, operable: 20, caution: 7,  no_fly: 4 },
    ],
  },
  Medellín: {
    note: "Altitud 1495m. Clima templado. Temporadas lluviosas: Abr-May y Sep-Nov.",
    monthlyAvg: [
      { month: "Ene", windMph: 3.6,  rain: 42,  storms: 6,  operable: 24, caution: 5, no_fly: 2 },
      { month: "Feb", windMph: 3.9,  rain: 52,  storms: 7,  operable: 22, caution: 5, no_fly: 1 },
      { month: "Mar", windMph: 3.7,  rain: 92,  storms: 13, operable: 18, caution: 8, no_fly: 5 },
      { month: "Abr", windMph: 3.4,  rain: 132, storms: 17, operable: 15, caution: 9, no_fly: 6 },
      { month: "May", windMph: 3.2,  rain: 148, storms: 19, operable: 14, caution: 10, no_fly: 7 },
      { month: "Jun", windMph: 3.5,  rain: 82,  storms: 11, operable: 19, caution: 8,  no_fly: 3 },
      { month: "Jul", windMph: 3.9,  rain: 62,  storms: 8,  operable: 22, caution: 7,  no_fly: 2 },
      { month: "Ago", windMph: 4.2,  rain: 68,  storms: 9,  operable: 21, caution: 8,  no_fly: 2 },
      { month: "Sep", windMph: 3.5,  rain: 118, storms: 16, operable: 16, caution: 9,  no_fly: 5 },
      { month: "Oct", windMph: 3.3,  rain: 158, storms: 21, operable: 12, caution: 11, no_fly: 8 },
      { month: "Nov", windMph: 3.4,  rain: 128, storms: 17, operable: 15, caution: 9,  no_fly: 6 },
      { month: "Dic", windMph: 3.7,  rain: 58,  storms: 8,  operable: 22, caution: 6,  no_fly: 3 },
    ],
  },
  Cartagena: {
    note: "Costa Caribe. Vientos alisios fuertes Dic-Mar. Temporada lluviosa May-Nov.",
    monthlyAvg: [
      { month: "Ene", windMph: 11.4, rain: 12,  storms: 2,  operable: 27, caution: 3, no_fly: 1 },
      { month: "Feb", windMph: 12.3, rain: 8,   storms: 1,  operable: 26, caution: 2, no_fly: 0 },
      { month: "Mar", windMph: 13.2, rain: 12,  storms: 2,  operable: 24, caution: 5, no_fly: 2 },
      { month: "Abr", windMph: 11.6, rain: 38,  storms: 5,  operable: 22, caution: 6, no_fly: 2 },
      { month: "May", windMph: 9.2,  rain: 102, storms: 13, operable: 18, caution: 8, no_fly: 5 },
      { month: "Jun", windMph: 8.2,  rain: 82,  storms: 11, operable: 19, caution: 8, no_fly: 3 },
      { month: "Jul", windMph: 9.1,  rain: 72,  storms: 9,  operable: 20, caution: 8, no_fly: 3 },
      { month: "Ago", windMph: 8.6,  rain: 88,  storms: 12, operable: 19, caution: 8, no_fly: 4 },
      { month: "Sep", windMph: 7.7,  rain: 118, storms: 16, operable: 16, caution: 9, no_fly: 5 },
      { month: "Oct", windMph: 8.0,  rain: 142, storms: 19, operable: 14, caution: 10, no_fly: 7 },
      { month: "Nov", windMph: 8.8,  rain: 108, storms: 14, operable: 17, caution: 9,  no_fly: 4 },
      { month: "Dic", windMph: 11.1, rain: 32,  storms: 4,  operable: 24, caution: 5,  no_fly: 2 },
    ],
  },
  Barranquilla: {
    note: "Costa Caribe. Muy seco Dic-Apr. Vientos alisios dominantes. Menor lluvia que Cartagena.",
    monthlyAvg: [
      { month: "Ene", windMph: 12.2, rain: 8,   storms: 1,  operable: 28, caution: 3, no_fly: 0 },
      { month: "Feb", windMph: 13.3, rain: 4,   storms: 1,  operable: 26, caution: 2, no_fly: 0 },
      { month: "Mar", windMph: 14.2, rain: 8,   storms: 1,  operable: 24, caution: 5, no_fly: 2 },
      { month: "Abr", windMph: 11.9, rain: 28,  storms: 4,  operable: 23, caution: 5, no_fly: 2 },
      { month: "May", windMph: 8.8,  rain: 92,  storms: 12, operable: 19, caution: 8, no_fly: 4 },
      { month: "Jun", windMph: 8.0,  rain: 72,  storms: 9,  operable: 21, caution: 7, no_fly: 2 },
      { month: "Jul", windMph: 8.5,  rain: 62,  storms: 8,  operable: 22, caution: 7, no_fly: 2 },
      { month: "Ago", windMph: 8.0,  rain: 78,  storms: 10, operable: 20, caution: 8, no_fly: 3 },
      { month: "Sep", windMph: 7.3,  rain: 108, storms: 14, operable: 17, caution: 9, no_fly: 4 },
      { month: "Oct", windMph: 7.6,  rain: 138, storms: 18, operable: 15, caution: 10, no_fly: 6 },
      { month: "Nov", windMph: 9.2,  rain: 98,  storms: 13, operable: 18, caution: 8,  no_fly: 4 },
      { month: "Dic", windMph: 11.6, rain: 22,  storms: 3,  operable: 26, caution: 4,  no_fly: 1 },
    ],
  },
};

export function getCityStats(city) {
  const h = HISTORICAL[city];
  if (!h) return null;
  const totalOperable = h.monthlyAvg.reduce((a, m) => a + m.operable, 0);
  const totalCaution  = h.monthlyAvg.reduce((a, m) => a + m.caution, 0);
  const totalNoFly    = h.monthlyAvg.reduce((a, m) => a + m.no_fly, 0);
  const bestMonth     = [...h.monthlyAvg].sort((a, b) => b.operable - a.operable)[0];
  const worstMonth    = [...h.monthlyAvg].sort((a, b) => b.no_fly - a.no_fly)[0];
  const efficiency    = Math.round(totalOperable / 365 * 100);
  return { totalOperable, totalCaution, totalNoFly, bestMonth, worstMonth, efficiency, note: h.note };
}
