// Only groups with a network consumer in the Norfolk watcher. Attribution
// keys select approved copy in LiveSources, never text from a response.
export const flowSources = {
  aircraft: 'adsb.fi (opendata.adsb.fi)',
  fallback: 'adsb.lol (ODbL)',
  traffic: '©TomTom',
  water: 'NOAA',
  weather: 'NWS',
  transit: 'HRT',
};

export const norfolkFlow = {
  sources: flowSources,
  city: 'norfolk', timeZone: 'America/New_York',
  url: (import.meta.env?.DEV ? '/dist/' : '/') + '__dataflow.json',
  feeds: {
    transit: { label: 'transit', freshMs: 60000, credit: 'transit' },
    weather: { label: 'weather', freshMs: 12 * 60000, credit: 'weather' },
    water: { label: 'water', freshMs: 15 * 60000, credit: 'water' },
    air: { label: 'air traffic', freshMs: 120000, credit: 'aircraft', alternatives: {
      fallback: { credit: 'fallback', freshMs: 300000 },
    } },
    roads: { label: 'roads', freshMs: 10 * 60000, alternatives: {
      traffic: { credit: 'traffic', freshMs: 15 * 60000 },
    } },
    permits: { label: 'permits', freshMs: 6 * 3600000 },
    radar: { label: 'radar', freshMs: 12 * 60000 },
    currents: { label: 'currents', freshMs: 18 * 60000 },
    orbit: { label: 'orbit', freshMs: 150 * 60000 },
    quality: { label: 'air quality', freshMs: 70 * 60000 },
    power: { label: 'power', freshMs: 35 * 60000 },
    schedules: { label: 'schedules', freshMs: 26 * 3600000, live: false },
  },
};
