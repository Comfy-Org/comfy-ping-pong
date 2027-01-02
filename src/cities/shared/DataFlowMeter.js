import { flowReading } from './DataFlow.js';

const format = new Intl.NumberFormat('en-US');
function put(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
function element(parent, tag, cls, text = '') {
  const node = document.createElement(tag);
  node.className = cls;
  put(node, text);
  parent.appendChild(node);
  return node;
}

// One timer per panel, independent of the renderer. No measurements or
// per-frame hooks. Additional feeds share the same bounded set of tracks.
export function dataFlowMeter(side, config, credits) {
  const meter = element(side, 'section', 'so-dataflow');
  meter.setAttribute('aria-label', 'Incoming city data');
  const left = element(meter, 'div', 'flow-total');
  const records = element(left, 'b', '', '—');
  element(left, 'span', '', 'records received today');
  const tracks = element(meter, 'div', 'flow-tracks');
  tracks.setAttribute('aria-hidden', 'true');
  const right = element(meter, 'div', 'flow-active');
  const count = element(right, 'b', '', '—');
  const status = element(right, 'span', '', 'waiting for data');
  const groups = Object.values(config.feeds).filter(f => f.live !== false);
  const lanes = groups.slice(0, 6).map(() => {
    const line = element(tracks, 'div', 'flow-line');
    return { line, dot: element(line, 'i', 'flow-pulse') };
  });
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let baseline, lastCredits, timer, controller, stopped = false, next = 0;
  function stopPulses() {
    for (const lane of lanes) lane.animation?.cancel();
  }
  function draw(reading) {
    put(records, reading ? format.format(reading.records) : '—');
    put(count, reading && !reading.stale ? String(reading.active) : '—');
    put(status, !reading ? 'waiting for data' : reading.stale ? 'feeds stale' :
      reading.active === 1 ? 'active feed' : 'active feeds');
    const sources = reading?.credits ?? [];
    if (sources.join() !== lastCredits) {
      lastCredits = sources.join();
      credits?.(sources);
    }
    const feeds = Object.values(reading?.lanes ?? {});
    lanes.forEach((lane, i) => {
      const group = feeds.filter((_, j) => j % lanes.length === i);
      const active = group.some(f => f.active);
      if (lane.active !== active) {
        lane.line.classList.toggle('active', active);
        lane.active = active;
      }
      const delta = group.reduce((sum, f) => sum + f.delta, 0);
      if (!active) lane.animation?.cancel();
      if (!delta || reduced.matches) return;
      lane.animation?.cancel();
      lane.animation = lane.dot.animate([
        { transform: 'translateX(0)', opacity: 0 },
        { opacity: Math.min(1, .5 + Math.log10(delta + 1) / 5), offset: .32 },
        { transform: 'translateX(82%)', opacity: 0 },
      ], { duration: 1050, easing: 'ease-in-out' });
    });
  }
  async function poll() {
    if (stopped || document.hidden || side.hidden || controller) return;
    const delay = next - performance.now();
    if (delay > 0) {
      timer = setTimeout(poll, delay);
      return;
    }
    next = performance.now() + 1500;
    controller = new AbortController();
    const deadline = setTimeout(() => controller.abort(), 4000);
    let reading = null;
    try {
      const response = await fetch(config.url, { cache: 'no-store', signal: controller.signal });
      if (response.ok && response.headers.get('content-type')?.includes('json')) {
        reading = flowReading(config, await response.json(), baseline);
      }
    } catch { /* A missing snapshot never changes the layout. */ }
    clearTimeout(deadline);
    controller = null;
    if (!stopped && side.isConnected && !document.hidden && !side.hidden) {
      baseline = reading;
      draw(reading);
      next = performance.now() + 1500;
      timer = setTimeout(poll, 1500);
    }
  }
  function visibility() {
    clearTimeout(timer);
    baseline = null;
    if (!side.isConnected || !meter.isConnected) return dispose();
    if (document.hidden || side.hidden) {
      controller?.abort();
      stopPulses();
    } else void poll();
  }
  function dispose() {
    stopped = true;
    clearTimeout(timer);
    controller?.abort();
    stopPulses();
    observer.disconnect();
    reduced.removeEventListener('change', stopPulses);
    document.removeEventListener('visibilitychange', visibility);
  }
  const observer = new MutationObserver(() => {
    if (!meter.isConnected || !side.isConnected || side.hidden !== hidden) {
      hidden = side.hidden;
      visibility();
    }
  });
  let hidden = side.hidden;
  observer.observe(side, { attributes: true, attributeFilter: ['hidden'], childList: true });
  observer.observe(side.parentNode, { childList: true });
  observer.observe(document.body, { childList: true });
  document.addEventListener('visibilitychange', visibility);
  reduced.addEventListener('change', stopPulses);
  visibility();
  return dispose;
}
