// Only the broadcast profile pinned to the previous edition still needs the
// synchronous fitting code in Overlay. Here the browser reports the space
// left by the header, notice, support and CTA after normal layout. A new
// caption can change its own line count, never the size of that space.
export class SidebarLayout {
  constructor(overlay, print, code) {
    this.o = overlay;
    this.print = print;
    this.code = code;
    this.title = overlay.cards.changed.firstElementChild;
    this.heights = new Map();
    this.sizes = new ResizeObserver(entries => {
      for (const { target, contentRect } of entries) {
        this.heights.set(target, contentRect.height);
        if (target === overlay.cards.changed) this.cards();
      }
      this.fit();
    });
    this.sizes.observe(overlay.cards.changed);
    this.sizes.observe(this.title);
  }

  // Keep the caption node across swaps. Changing a picture with the same
  // caption height requires no sizing work at all.
  picture(caption, dates) {
    if (!this.caption) {
      this.caption = caption;
      this.sizes.observe(caption);
    }
    if (this.dates === dates) return;
    if (this.dates) {
      this.sizes.unobserve(this.dates);
      this.heights.delete(this.dates);
    }
    this.dates = dates;
    if (dates) this.sizes.observe(dates);
    else this.fit();
  }

  fit() {
    const { sideBuild, cards, next } = this.o;
    const height = this.heights.get(cards.changed);
    const caption = this.heights.get(this.caption) ?? 0;
    if (!height || !this.caption || !this.unit || (this.dates && !this.heights.has(this.dates))) return;
    // Match the stylesheet's margins and mat padding, rounded down to layout
    // units. The paired dates sit beside the photos, the single print's below.
    const px = n => Math.floor(n * this.unit * 64) / 64;
    const count = this.dates ? 1 : 2;
    const fixed = this.heights.get(this.title) + px(.7) + caption + (next.hidden ? 0 : px(.5)) +
      count * (px(.8) + 2 * px(.3)) + (this.dates ? px(.45) + this.heights.get(this.dates) : 0);
    // Preserve the old one-pixel overflow tolerance and 128-size ladder
    // without trial writes. scrollHeight and clientHeight rounded to pixels.
    const available = (Math.round(height) + 1.5 - fixed) / count;
    const low = this.print.least * this.unit;
    const step = (this.print.most - this.print.least) * this.unit / 128;
    const n = Math.max(0, Math.min(128, Math.floor((available - low) / step)));
    const size = ((this.print.least + n * (this.print.most - this.print.least) / 128) * this.unit).toFixed(2) + 'px';
    if (size !== this.size) {
      sideBuild.style.setProperty('--ph', size);
      this.size = size;
    }
  }

  // Snap the two possible gap positions once. The credit line below the
  // support card moves the code slightly when the chat CTA is present.
  resize() {
    const { code, side, _squares } = this.o;
    this.unit = Math.min(innerWidth / 100, innerHeight / 56.25);
    this.fit();
    this.cards();
    if (!_squares || side.hidden) return;
    const size = Math.max(2, Math.floor(this.code * this.unit / _squares)) * _squares;
    code.style.width = code.style.height = size + 'px';
    code.style.left = '0px';
    code.style.setProperty('--qr-chat', '0px');
    code.style.setProperty('--qr-rest', '0px');
    cancelAnimationFrame(this.snap);
    this.snap = requestAnimationFrame(() => {
      this.snap = requestAnimationFrame(() => {
        if (side.hidden || code.hidden) return;
        const { left, top } = code.getBoundingClientRect();
        const gap = (Math.floor(.4 * this.unit * 64) - Math.floor(.25 * this.unit * 64)) / 64;
        const rest = top - (side.classList.contains('has-sources') && !this.o.cta.hidden ? gap : 0);
        const snap = v => (Math.round(v) - v).toFixed(6) + 'px';
        code.style.left = snap(left);
        code.style.setProperty('--qr-rest', snap(rest));
        code.style.setProperty('--qr-chat', snap(rest + gap));
      });
    });
  }

  // Coalesce chat changes. Each pass reads every card before making any
  // changes, and leaves a frame for those changes to be laid out.
  cards() {
    if (this.o.side.hidden || this.queued) return;
    this.queued = true;
    cancelAnimationFrame(this.check);
    this.check = requestAnimationFrame(() => {
      this.queued = false;
      const { vote, how, board } = this.o.cards;
      const rows = [...board.querySelectorAll('.so-ideas li')];
      for (const card of [vote, how]) card.classList.remove('tight', 'tighter');
      for (const row of rows) row.hidden = false;
      const over = card => card.scrollHeight > card.clientHeight + 1;
      const foot = this.o.boardFoot;
      const fresh = this.foot !== foot;
      this.check = requestAnimationFrame(() => {
        this.foot = foot;
        const tight = [vote, how].filter(over);
        let keep = rows.length;
        if (keep > 2 && over(board)) {
          // A new board was historically fitted before its countdown was
          // filled in. Let that line use the deck's bottom padding, but
          // never let it run past the deck.
          const bottom = (fresh ? this.o.deck : board).getBoundingClientRect().bottom;
          const limit = bottom - foot.getBoundingClientRect().height + 1;
          while (keep > 2 && rows[keep - 1].getBoundingClientRect().bottom > limit) keep--;
        }
        for (const card of tight) card.classList.add('tight');
        for (const row of rows.slice(keep)) row.hidden = true;
        if (tight.length) this.check = requestAnimationFrame(() => {
          for (const card of tight.filter(over)) card.classList.add('tighter');
        });
      });
    });
  }
}
