// One reserved line. The meter selects active keys from this approved
// vocabulary. Existing broadcasts without the meter keep their static line.
import { flowSources as labels } from '../cities/norfolk/DataFlow.js';
const WIRED = ['aircraft', 'fallback', 'water', 'weather', 'transit'];

export function sourceLine(feeds = WIRED) {
  const names = Object.keys(labels).filter(key => feeds.includes(key)).map(key => labels[key]);
  return names.length ? 'Live sources: ' + names.join(', ') : '';
}

export function liveSources(side, feeds) {
  const text = sourceLine(feeds);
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
export function newSidebar(page, key = 'stream-credits-agent:norfolk') {
  if (page.location.port !== '5182') return true;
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
