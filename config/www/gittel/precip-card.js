/*
 * precip-card  —  Gittel302/Home-assistant
 * "Is it going to rain / snow / ice in the next few hours?" in 15-minute steps.
 * Data: Open-Meteo (free, no account, no key for personal use) — fetched straight from the
 * dashboard every 5 minutes for Home Assistant's home location (or lat/lon in the card config).
 * All text is set with textContent (no HTML injection). Only numbers are read from the reply.
 *
 *   type: custom:precip-card
 *   hours: 3            # optional, 1-6
 */
const CSS = `
:host{display:block}
.w{background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.08);border-radius:18px;padding:12px 14px;
  color:#EEF2FA;font-family:Inter,system-ui,sans-serif}
.top{display:flex;align-items:center;gap:10px;margin-bottom:8px}
.ic{width:30px;height:30px;border-radius:10px;display:grid;place-items:center;font-size:17px;background:rgba(255,255,255,.07)}
.msg{font-size:15px;font-weight:600}
.sub{font-size:12px;opacity:.6}
.bars{display:flex;align-items:flex-end;gap:3px;height:54px;padding:0 2px;border-bottom:1px solid rgba(255,255,255,.1)}
.b{flex:1;border-radius:4px 4px 0 0;min-height:2px;background:rgba(255,255,255,.08);transition:height .4s}
.b.rain{background:#4F9DFF}.b.snow{background:#E8F0FF}.b.ice{background:#B18CFF}
.ticks{display:flex;justify-content:space-between;font-size:11px;opacity:.55;margin-top:4px;font-variant-numeric:tabular-nums}
.leg{display:flex;gap:12px;font-size:11px;opacity:.7;margin-top:6px}
.w.dry .bars,.w.dry .ticks,.w.dry .leg{display:none}
.w.dry .top{margin-bottom:0}
.leg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-inline-end:4px;vertical-align:-1px}
`;
const ICE = new Set([56, 57, 66, 67]);
const SNOW = new Set([71, 73, 75, 77, 85, 86]);

class PrecipCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this._build(); }
  getCardSize() { return 3; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(h) {
    this._h = h;
    if (!this._started) { this._started = true; this._load(); this._t = setInterval(() => this._load(), 5 * 60000); }
  }
  disconnectedCallback() { clearInterval(this._t); this._started = false; }

  _el(t, c, p) { const e = document.createElement(t); if (c) e.className = c; if (p) p.appendChild(e); return e; }
  _build() {
    const r = this.attachShadow({ mode: "open" });
    const s = document.createElement("style"); s.textContent = CSS; r.appendChild(s);
    const w = this._el("div", "w", r); this._w = w;
    const top = this._el("div", "top", w);
    this._ic = this._el("div", "ic", top); this._ic.textContent = "\u2601";
    const tx = this._el("div", "", top);
    this._msg = this._el("div", "msg", tx); this._msg.textContent = "Checking the sky\u2026";
    this._sub = this._el("div", "sub", tx); this._sub.textContent = "Next hours, every 15 minutes";
    this._bars = this._el("div", "bars", w);
    this._ticks = this._el("div", "ticks", w);
    const leg = this._el("div", "leg", w);
    for (const [n, col] of [["Rain", "#4F9DFF"], ["Snow", "#E8F0FF"], ["Ice", "#B18CFF"]]) {
      const sp = this._el("span", "", leg); const i = this._el("i", "", sp); i.style.background = col;
      sp.appendChild(document.createTextNode(n));
    }
  }
  async _load() {
    const h = this._h; if (!h) return;
    const lat = Number(this._c.latitude ?? h.config.latitude), lon = Number(this._c.longitude ?? h.config.longitude);
    if (!isFinite(lat) || !isFinite(lon)) return;
    const steps = Math.max(4, Math.min(24, Math.round((Number(this._c.hours) || 3) * 4)));
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}` +
      `&minutely_15=precipitation,rain,snowfall,weather_code&forecast_minutely_15=${steps}&timezone=GMT`;
    try {
      const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer" });
      if (!r.ok) throw new Error(r.status);
      const j = await r.json();
      const m = j && j.minutely_15; if (!m || !Array.isArray(m.time)) throw new Error("no data");
      const n = Math.min(steps, m.time.length);
      const pts = [];
      for (let i = 0; i < n; i++) {
        const p = Math.max(0, Number(m.precipitation?.[i]) || 0), sn = Math.max(0, Number(m.snowfall?.[i]) || 0);
        const code = Number(m.weather_code?.[i]) || 0;
        const kind = ICE.has(code) ? "ice" : (sn > 0 || SNOW.has(code)) ? "snow" : p > 0 ? "rain" : "";
        pts.push({ t: new Date(String(m.time[i]) + "Z"), p: Math.max(p, sn / 7), kind });
      }
      this._draw(pts);
    } catch (e) {
      this._msg.textContent = "Rain forecast unavailable right now";
      this._sub.textContent = "Will try again in a few minutes";
    }
  }
  _draw(pts) {
    const fmt = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const max = Math.max(0.5, ...pts.map((x) => x.p));
    this._bars.textContent = "";
    for (const x of pts) {
      const b = this._el("div", "b" + (x.kind ? " " + x.kind : ""), this._bars);
      b.style.height = (x.kind ? Math.max(10, (x.p / max) * 100) : 4) + "%";
      b.title = fmt(x.t) + (x.kind ? " \u00b7 " + x.kind : "");
    }
    this._ticks.textContent = "";
    const marks = [0, Math.floor(pts.length / 2), pts.length - 1];
    for (const i of marks) { const s = this._el("span", "", this._ticks); s.textContent = i === 0 ? "Now" : fmt(pts[i].t); }

    const word = { rain: "Rain", snow: "Snow", ice: "Freezing rain / ice" };
    const icon = { rain: "\u{1F327}", snow: "\u2744", ice: "\u{1F9CA}" };
    const now = pts[0], firstWet = pts.find((x) => x.kind);
    const hrs = Math.round(pts.length / 4);
    this._w.classList.toggle("dry", !firstWet);
    if (!firstWet) {
      this._ic.textContent = "\u2600"; this._msg.textContent = "No rain, snow or ice expected";
      this._sub.textContent = `Next ${hrs} hour${hrs > 1 ? "s" : ""}`;
    } else if (now.kind) {
      const stop = pts.find((x) => !x.kind);
      this._ic.textContent = icon[now.kind];
      this._msg.textContent = `${word[now.kind]} now`;
      this._sub.textContent = stop ? `Stopping around ${fmt(stop.t)}` : `Continuing for the next ${hrs} hours`;
    } else {
      const mins = Math.max(15, Math.round((firstWet.t - Date.now()) / 60000 / 5) * 5);
      this._ic.textContent = icon[firstWet.kind];
      this._msg.textContent = `${word[firstWet.kind]} starting in about ${mins} min`;
      this._sub.textContent = `Around ${fmt(firstWet.t)}`;
    }
  }
}
if (!customElements.get("precip-card")) {
  customElements.define("precip-card", PrecipCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "precip-card", name: "Rain/snow/ice next hours", description: "15-minute precipitation (Open-Meteo)" });
}
