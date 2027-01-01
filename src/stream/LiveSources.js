// One static sidebar line, shared with the data-flow meter. Add a key to
// WIRED only when its watcher AND consumer ship. Polls, outages, and a
// temporary switch to the aircraft fallback never change attribution.
const labels = {
  aircraft: 'adsb.fi (opendata.adsb.fi)',
  fallback: 'adsb.lol (ODbL)',
  traffic: '©TomTom',
  water: 'NOAA',
  weather: 'NWS',
  transit: 'HRT',
};
const WIRED = ['aircraft', 'fallback', 'water', 'weather', 'transit'];

export function sourceLine(feeds = WIRED) {
  const names = Object.keys(labels).filter(key => feeds.includes(key)).map(key => labels[key]);
  return names.length ? 'Live sources: ' + names.join(', ') : '';
}

export function liveSources(side) {
  const text = sourceLine();
  if (!text) return;
  let line = side.querySelector('.so-sources');
  if (!line) {
    line = document.createElement('p');
    line.className = 'so-sources';
    side.classList.add('has-sources');
    side.appendChild(line);
  }
  if (line.textContent !== text) line.textContent = text;
}

// Automatic build reloads reuse the broadcast profile. Pin this edition
// independently of any other sidebar rollout before the first walk save.
export function newSidebar(page) {
  if (page.location.port !== '5182') return true;
  const key = 'stream-credits-agent:norfolk';
  try {
    const storage = page.localStorage;
    const edition = storage.getItem(key);
    if (edition !== null) return edition === 'new';
    const fresh = storage.getItem('stream-walk:norfolk') === null;
    storage.setItem(key, fresh ? 'new' : 'legacy');
    return fresh;
  } catch {
    return false;
  }
}
