/*
 * shabbos-clock-card  —  Gittel302/Home-assistant
 * A big round analog clock in black, with the day's zmanim.
 * - Portrait (iPad): clock on top, zmanim below.
 * - Wide (PC / iPad landscape): clock left, zmanim right.
 * No outside code, no network calls. All text is set with textContent (no HTML injection).
 *
 * Use:
 *   type: custom:shabbos-clock-card
 *   (optional) zmanim: [{entity: sensor.x, name: "Label"}, ...]
 */
const J = "sensor.jewish_calendar_";
const DEFAULT_ZMANIM = [
  { entity: J + "halachic_dawn_alot_hashachar", name: "Alos HaShachar" },
  { entity: J + "earliest_time_for_talit_and_tefillin", name: "Talis & Tefillin" },
  { entity: J + "halachic_sunrise_netz_hachama", name: "Netz" },
  { entity: J + "latest_time_for_shma_mg_a", name: "Shma \u00b7 MGA 72" },
  { entity: J + "latest_time_for_shma_gr_a", name: "Shma \u00b7 GRA" },
  { entity: J + "latest_time_for_tefilla_mg_a", name: "Tefillah \u00b7 MGA 72" },
  { entity: J + "latest_time_for_tefilla_gr_a", name: "Tefillah \u00b7 GRA" },
  { entity: J + "halachic_midday_chatzot_hayom", name: "Chatzos" },
  { entity: J + "mincha_gedola", name: "Mincha Gedolah" },
  { entity: J + "mincha_ketana", name: "Mincha Ketanah" },
  { entity: J + "plag_hamincha", name: "Plag HaMincha" },
  { entity: J + "sunset_shkia", name: "Shkiah" },
  { entity: J + "nightfall_t_set_hakochavim", name: "Tzeis" },
  { entity: "sensor.tzeis_rabbeinu_tam_72", name: "Rabbeinu Tam 72" },
];

const CSS = `
:host { display:block; }
.wrap {
  container-type: inline-size;
  background: radial-gradient(120% 90% at 50% 0%, #15171c 0%, #07080a 60%, #000 100%);
  border-radius: 28px; padding: clamp(16px, 3cqi, 40px);
  color: #e9e6df; font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  box-shadow: 0 0 0 1px rgba(255,255,255,.05) inset;
}
.grid { display:grid; grid-template-columns: 1fr; gap: clamp(16px, 3cqi, 36px); align-items:center; }
@container (min-width: 900px) { .grid { grid-template-columns: minmax(0,1.1fr) minmax(0,1fr); } }
.head { text-align:center; margin-bottom: clamp(8px, 2cqi, 20px); }
.greet { font-size: clamp(22px, 4.2cqi, 40px); font-weight:600; letter-spacing:.02em; color:#f3d9a4; }
.sub { font-size: clamp(14px, 2.2cqi, 20px); opacity:.7; margin-top:4px; }
.clockbox { display:flex; justify-content:center; }
svg.clock { width: min(100%, 78vh, 620px); height:auto; aspect-ratio:1; display:block; }
.digital { text-align:center; font-size: clamp(28px, 6cqi, 64px); font-weight:300; letter-spacing:.04em;
  font-variant-numeric: tabular-nums; margin-top: 6px; }
.times { display:grid; gap: 10px; grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); }
.z { background: rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.06); border-radius: 16px;
  padding: 12px 14px; display:flex; flex-direction:column; gap:2px; transition: all .3s; }
.z .n { font-size: 13px; opacity:.65; letter-spacing:.02em; }
.z .t { font-size: clamp(20px, 2.6cqi, 26px); font-weight:500; font-variant-numeric: tabular-nums; }
.z.past { opacity:.38; }
.z.next { background: rgba(243,217,164,.12); border-color: rgba(243,217,164,.55);
  box-shadow: 0 0 24px rgba(243,217,164,.15); }
.z.next .n { color:#f3d9a4; opacity:1; }
.z .in { font-size: 12px; color:#f3d9a4; }
.big { display:flex; gap:10px; margin-bottom: 12px; }
.big .z { flex:1; }
.big .t { font-size: clamp(24px, 3.4cqi, 34px); }
`;

function fmt(d) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

class ShabbosClockCard extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._zmanim = Array.isArray(this._config.zmanim) ? this._config.zmanim : DEFAULT_ZMANIM;
    if (!this.shadowRoot) this._build();
  }
  set hass(hass) {
    this._hass = hass;
    this._renderData();
  }
  getCardSize() { return 12; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }

  connectedCallback() {
    this._timer = setInterval(() => this._tick(), 1000);
    this._tick();
  }
  disconnectedCallback() { clearInterval(this._timer); }

  _el(tag, cls, parent) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  _svg(tag, attrs, parent) {
    const e = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }

  _build() {
    const root = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    root.appendChild(style);
    const wrap = this._el("div", "wrap", root);
    const head = this._el("div", "head", wrap);
    this._greet = this._el("div", "greet", head);
    this._sub = this._el("div", "sub", head);
    const grid = this._el("div", "grid", wrap);

    // ---- clock ----
    const left = this._el("div", "", grid);
    const box = this._el("div", "clockbox", left);
    const s = this._svg("svg", { viewBox: "0 0 400 400", class: "clock" }, box);
    const defs = this._svg("defs", {}, s);
    const g = this._svg("radialGradient", { id: "face", cx: "50%", cy: "40%", r: "65%" }, defs);
    this._svg("stop", { offset: "0%", "stop-color": "#1b1d22" }, g);
    this._svg("stop", { offset: "100%", "stop-color": "#060607" }, g);
    this._svg("circle", { cx: 200, cy: 200, r: 196, fill: "#0b0c0e", stroke: "rgba(243,217,164,.35)", "stroke-width": 2 }, s);
    this._svg("circle", { cx: 200, cy: 200, r: 186, fill: "url(#face)" }, s);
    this._zLayer = this._svg("g", {}, s);       // zmanim dots on the rim
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI, major = i % 5 === 0;
      const r1 = major ? 160 : 168, r2 = 176;
      this._svg("line", {
        x1: 200 + r1 * Math.sin(a), y1: 200 - r1 * Math.cos(a),
        x2: 200 + r2 * Math.sin(a), y2: 200 - r2 * Math.cos(a),
        stroke: major ? "#e9e6df" : "rgba(233,230,223,.3)", "stroke-width": major ? 3 : 1, "stroke-linecap": "round",
      }, s);
    }
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * 2 * Math.PI;
      const t = this._svg("text", {
        x: 200 + 138 * Math.sin(a), y: 200 - 138 * Math.cos(a) + 8,
        "text-anchor": "middle", fill: "#e9e6df", "font-size": 22, "font-weight": 300,
        "font-family": "Inter, system-ui, sans-serif",
      }, s);
      t.textContent = String(h);
    }
    this._hHand = this._svg("line", { x1: 200, y1: 212, x2: 200, y2: 105, stroke: "#e9e6df", "stroke-width": 8, "stroke-linecap": "round" }, s);
    this._mHand = this._svg("line", { x1: 200, y1: 218, x2: 200, y2: 62, stroke: "#e9e6df", "stroke-width": 5, "stroke-linecap": "round" }, s);
    this._sHand = this._svg("line", { x1: 200, y1: 228, x2: 200, y2: 50, stroke: "#f3d9a4", "stroke-width": 2, "stroke-linecap": "round" }, s);
    this._svg("circle", { cx: 200, cy: 200, r: 7, fill: "#f3d9a4" }, s);
    this._digital = this._el("div", "digital", left);

    // ---- zmanim ----
    const right = this._el("div", "", grid);
    this._bigRow = this._el("div", "big", right);
    this._candle = this._mkZ(this._bigRow, "Candle lighting");
    this._havdalah = this._mkZ(this._bigRow, "Havdalah");
    this._list = this._el("div", "times", right);
    this._items = [];
  }

  _mkZ(parent, name) {
    const z = this._el("div", "z", parent);
    const n = this._el("div", "n", z); n.textContent = name;
    const t = this._el("div", "t", z);
    const i = this._el("div", "in", z);
    return { z, n, t, i };
  }

  _time(entity) {
    const st = this._hass && this._hass.states[entity];
    if (!st || ["unknown", "unavailable", ""].includes(st.state)) return null;
    const d = new Date(st.state);
    return isNaN(d) ? null : d;
  }
  _str(entity) {
    const st = this._hass && this._hass.states[entity];
    return st && !["unknown", "unavailable"].includes(st.state) ? st.state : "";
  }

  _renderData() {
    if (!this._hass || !this._list) return;
    const holiday = this._str(J + "holiday");
    const yt = holiday !== "";
    this._greet.textContent = this._hass.states["binary_sensor.jewish_calendar_issur_melacha_in_effect"]?.state === "on"
      ? (yt ? "Gut Yom Tov" : "Gut Shabbos") : "Zmanim";
    const parts = [this._str(J + "date")];
    const parsha = this._str(J + "weekly_torah_portion");
    if (parsha) parts.push("Parshas " + parsha);
    if (holiday) parts.push(holiday);
    this._sub.textContent = parts.filter(Boolean).join("  \u00b7  ");

    const c = this._time(J + "upcoming_candle_lighting");
    const h = this._time(J + "upcoming_havdalah");
    this._candle.t.textContent = c ? c.toLocaleDateString([], { weekday: "short" }) + " " + fmt(c) : "—";
    this._havdalah.t.textContent = h ? h.toLocaleDateString([], { weekday: "short" }) + " " + fmt(h) : "—";

    // rebuild list only if the set of entries changed
    if (this._items.length !== this._zmanim.length) {
      this._list.textContent = "";
      this._items = this._zmanim.map((zz) => this._mkZ(this._list, zz.name || zz.entity));
    }
    this._zmanim.forEach((zz, i) => {
      const d = this._time(zz.entity);
      this._items[i].date = d;
      this._items[i].t.textContent = d ? fmt(d) : "—";
    });
    this._drawRim();
    this._tick();
  }

  _drawRim() {
    // small gold dots on the rim at each zman (12-hour position), so the dial "shows" the day
    this._zLayer.textContent = "";
    for (const it of this._items) {
      if (!it.date) continue;
      const mins = (it.date.getHours() % 12) * 60 + it.date.getMinutes();
      const a = (mins / 720) * 2 * Math.PI;
      this._svg("circle", { cx: 200 + 182 * Math.sin(a), cy: 200 - 182 * Math.cos(a), r: 3.2, fill: "rgba(243,217,164,.8)" }, this._zLayer);
    }
  }

  _tick() {
    if (!this._hHand) return;
    const now = new Date();
    const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = (now.getHours() % 12) + m / 60;
    this._hHand.setAttribute("transform", `rotate(${h * 30} 200 200)`);
    this._mHand.setAttribute("transform", `rotate(${m * 6} 200 200)`);
    this._sHand.setAttribute("transform", `rotate(${s * 6} 200 200)`);
    this._digital.textContent = fmt(now);

    // highlight next zman, dim past ones
    let next = null;
    for (const it of this._items || []) {
      it.z.classList.remove("next", "past");
      it.i.textContent = "";
      if (!it.date) continue;
      if (it.date < now) it.z.classList.add("past");
      else if (!next || it.date < next.date) next = it;
    }
    if (next) {
      next.z.classList.add("next");
      const left = Math.round((next.date - now) / 60000);
      next.i.textContent = left >= 60 ? `in ${Math.floor(left / 60)}h ${left % 60}m` : `in ${left} min`;
    }
  }
}

if (!customElements.get("shabbos-clock-card")) {
  customElements.define("shabbos-clock-card", ShabbosClockCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "shabbos-clock-card", name: "Shabbos clock", description: "Big round clock with zmanim" });
}
