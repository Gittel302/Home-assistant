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
const DEFAULT_SHOWN = ["halachic_sunrise_netz_hachama", "latest_time_for_shma_mg_a", "halachic_midday_chatzot_hayom",
  "sunset_shkia", "nightfall_t_set_hakochavim", "tzeis_rabbeinu_tam_72"];
const keyOf = (e) => e.replace(/^sensor\.(jewish_calendar_)?/, "");
const DEFAULT_ZMANIM = [
  { entity: J + "halachic_dawn_alot_hashachar", name: "Alos HaShachar", he: "עלות השחר" },
  { entity: J + "earliest_time_for_talit_and_tefillin", name: "Talis & Tefillin", he: "טלית ותפילין" },
  { entity: J + "halachic_sunrise_netz_hachama", name: "Netz", he: "הנץ החמה" },
  { entity: J + "latest_time_for_shma_mg_a", name: "Shma \u00b7 MGA 72", he: "סוף זמן ק״ש · מג״א" },
  { entity: J + "latest_time_for_shma_gr_a", name: "Shma \u00b7 GRA", he: "סוף זמן ק״ש · גר״א" },
  { entity: J + "latest_time_for_tefilla_mg_a", name: "Tefillah \u00b7 MGA 72", he: "סוף זמן תפילה · מג״א" },
  { entity: J + "latest_time_for_tefilla_gr_a", name: "Tefillah \u00b7 GRA", he: "סוף זמן תפילה · גר״א" },
  { entity: J + "halachic_midday_chatzot_hayom", name: "Chatzos", he: "חצות" },
  { entity: J + "mincha_gedola", name: "Mincha Gedolah", he: "מנחה גדולה" },
  { entity: J + "mincha_ketana", name: "Mincha Ketanah", he: "מנחה קטנה" },
  { entity: J + "plag_hamincha", name: "Plag HaMincha", he: "פלג המנחה" },
  { entity: J + "sunset_shkia", name: "Shkiah", he: "שקיעה" },
  { entity: J + "nightfall_t_set_hakochavim", name: "Tzeis", he: "צאת הכוכבים" },
  { entity: "sensor.tzeis_rabbeinu_tam_72", name: "Rabbeinu Tam 72", he: "רבינו תם" },
];

const PARSHA_HE = {bereshit:"בראשית",bereishit:"בראשית",noach:"נח",lechlecha:"לך לך",vayera:"וירא",chayeisara:"חיי שרה",chayeisarah:"חיי שרה",toldot:"תולדות",vayetzei:"ויצא",vayishlach:"וישלח",vayeshev:"וישב",miketz:"מקץ",vayigash:"ויגש",vayechi:"ויחי",
shemot:"שמות",vaera:"וארא",bo:"בא",beshalach:"בשלח",yitro:"יתרו",mishpatim:"משפטים",terumah:"תרומה",tetzaveh:"תצוה",kitisa:"כי תשא",vayakhel:"ויקהל",pekudei:"פקודי",
vayikra:"ויקרא",tzav:"צו",shmini:"שמיני",shemini:"שמיני",tazria:"תזריע",metzora:"מצורע",achreimot:"אחרי מות",acharemot:"אחרי מות",kedoshim:"קדושים",emor:"אמור",behar:"בהר",bechukotai:"בחקתי",
bamidbar:"במדבר",nasso:"נשא",naso:"נשא",behaalotcha:"בהעלותך",shlach:"שלח",shelach:"שלח",korach:"קרח",chukat:"חקת",balak:"בלק",pinchas:"פינחס",matot:"מטות",masei:"מסעי",
devarim:"דברים",vaetchanan:"ואתחנן",eikev:"עקב",reeh:"ראה",shoftim:"שופטים",kiteitzei:"כי תצא",kitetzei:"כי תצא",kitavo:"כי תבוא",nitzavim:"נצבים",vayeilech:"וילך",vayelech:"וילך",haazinu:"האזינו",vezothaberakha:"וזאת הברכה",vezothaberachah:"וזאת הברכה"};
function parshaHe(en) {
  if (!en) return "";
  const k = (x) => x.toLowerCase().replace(/[^a-z]/g, "");
  if (PARSHA_HE[k(en)]) return PARSHA_HE[k(en)];
  const parts = en.split(/[-–]/).map((x) => PARSHA_HE[k(x)]);
  return parts.every(Boolean) ? parts.join("־") : en;
}
function gematria(n) {
  const ones = ["", "א", "ב", "ג", "ד", "ה", "ו", "ז", "ח", "ט"];
  const tens = ["", "י", "כ", "ל", "מ", "נ", "ס", "ע", "פ", "צ"];
  const hund = ["", "ק", "ר", "ש", "ת", "תק", "תר", "תש", "תת", "תתק"];
  let str = hund[Math.floor(n / 100) % 10];
  const r = n % 100;
  if (r === 15) str += "טו"; else if (r === 16) str += "טז";
  else str += tens[Math.floor(r / 10)] + ones[r % 10];
  return str.length > 1 ? str.slice(0, -1) + "״" + str.slice(-1) : str + "׳";
}
function hebrewDate(d) {
  try {
    const parts = new Intl.DateTimeFormat("en-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric" }).formatToParts(d);
    const get = (t) => (parts.find((p) => p.type === t) || {}).value;
    const day = parseInt(get("day"), 10), year = parseInt(get("year"), 10);
    const monthEn = (get("month") || "").toLowerCase().replace(/[^a-z0-9 ]/g, "");
    const M = { tishri: "תשרי", heshvan: "חשון", kislev: "כסלו", tevet: "טבת", shevat: "שבט", adar: "אדר",
      "adar i": "אדר א׳", "adar ii": "אדר ב׳", nisan: "ניסן", iyar: "אייר", sivan: "סיון", tamuz: "תמוז", av: "אב", elul: "אלול" };
    const m = M[monthEn] || M[monthEn.replace(/ i+$/, "")] || "";
    if (!day || !year || !m) return "";
    return gematria(day) + " " + m + " " + gematria(year % 1000);
  } catch (e) { return ""; }
}

const CSS = `
:host { display:block; }
.wrap {
  container-type: inline-size;
  background: radial-gradient(120% 90% at 50% 0%, #15171c 0%, #07080a 60%, #000 100%);
  border-radius: 22px; padding: 14px 16px;
  color: #e9e6df; font-family: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;
  box-shadow: 0 0 0 1px rgba(255,255,255,.05) inset;
  box-sizing: border-box; max-height: calc(100vh - 64px); overflow: hidden;
  display: flex; flex-direction: column;
}
.grid { flex: 1; min-height: 0; display:grid; grid-template-columns: 1fr; gap: 10px; align-items:center; }
@container (min-width: 700px) { .grid { grid-template-columns: minmax(0,1fr) minmax(0,1fr); gap: 18px; } }
.head { text-align:center; margin-bottom: 6px; }
.greet { font-size: 22px; font-weight:600; letter-spacing:.02em; color:#f3d9a4; line-height:1.2; }
.sub { font-size: 13px; opacity:.7; margin-top:2px; }
.clockbox { display:flex; justify-content:center; }
svg.clock { width: min(100%, 46vh, 520px); height:auto; aspect-ratio:1; display:block; }
@container (min-width: 700px) { svg.clock { width: min(100%, 68vh, 560px); } }
.digital { text-align:center; font-size: 24px; font-weight:300; letter-spacing:.04em;
  font-variant-numeric: tabular-nums; margin-top: 2px; }
.times { display:grid; gap: 6px; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); }
.z { background: rgba(255,255,255,.04); border:1px solid rgba(255,255,255,.06); border-radius: 10px;
  padding: 5px 9px; display:flex; flex-direction:column; gap:0; transition: all .3s; }
.he .z, .he .head { direction: rtl; }
.he .z .t { text-align: right; }
.z .n { font-size: 11px; opacity:.65; letter-spacing:.01em; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.z .t { direction: ltr; unicode-bidi: isolate; text-align: start; font-size: 15px; font-weight:500; font-variant-numeric: tabular-nums; }
.z.past { opacity:.38; }
.z.next { background: rgba(243,217,164,.12); border-color: rgba(243,217,164,.55);
  box-shadow: 0 0 16px rgba(243,217,164,.15); }
.z.next .n { color:#f3d9a4; opacity:1; }
.z .in { font-size: 10px; color:#f3d9a4; }
.z .in:empty { display:none; }
@media (orientation: portrait) {
  .grid { grid-template-columns: 1fr !important; align-content: start; }
  svg.clock { width: min(100%, 52vh, 640px) !important; }
  .digital { font-size: 30px; }
}
.big { display:flex; gap:6px; margin-bottom: 6px; }
.big .z { flex:1; }
.big .t { font-size: 18px; }
.gear { position:absolute; top:10px; inset-inline-end:12px; width:30px; height:30px; border-radius:50%; border:none;
  background:rgba(255,255,255,.06); color:#e9e6df; font-size:16px; cursor:pointer; line-height:30px; text-align:center; }
.wrap { position: relative; }
.pick { display:none; position:absolute; inset:48px 12px 12px 12px; z-index:5; background:#121318; border:1px solid rgba(243,217,164,.4);
  border-radius:14px; padding:12px; overflow:auto; box-shadow:0 10px 30px rgba(0,0,0,.6); }
.pick.on { display:block; }
.pick h4 { margin:0 0 8px; font-weight:600; color:#f3d9a4; font-size:14px; }
.pick label { display:flex; align-items:center; gap:10px; padding:7px 4px; font-size:14px; border-bottom:1px solid rgba(255,255,255,.05); cursor:pointer; }
.pick input { width:18px; height:18px; accent-color:#f3d9a4; }
.pick .done { margin-top:10px; width:100%; padding:9px; border:none; border-radius:10px; background:#f3d9a4; color:#111; font-weight:600; font-size:14px; cursor:pointer; }

`;

function fmt(d) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

class ShabbosClockCard extends HTMLElement {
  setConfig(config) {
    this._config = config || {};
    this._he = this._config.lang !== "en";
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
    if (this._config && this._config.tap_to_return && !this._tapBound) {
      this._tapBound = true;
      this.addEventListener("click", () => {
        history.pushState(null, "", this._config.tap_to_return);
        window.dispatchEvent(new CustomEvent("location-changed"));
      });
    }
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
    const wrap = this._el("div", "wrap" + (this._he ? " he" : ""), root);
    const gear = this._el("button", "gear", wrap); gear.textContent = "\u2699"; gear.title = "Choose zmanim";
    gear.addEventListener("click", (e) => { e.stopPropagation(); this._togglePick(); });
    this._pick = this._el("div", "pick", wrap);
    this._pick.addEventListener("click", (e) => e.stopPropagation());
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
    this._candle = this._mkZ(this._bigRow, this._he ? "הדלקת נרות" : "Candle lighting");
    this._havdalah = this._mkZ(this._bigRow, this._he ? "הבדלה" : "Havdalah");
    this._list = this._el("div", "times", right);
    this._items = [];
  }

  _shown() {
    try { const v = JSON.parse(localStorage.getItem("gittel_zmanim_shown") || "null"); if (Array.isArray(v)) return v; } catch (e) {}
    return this._config.show || DEFAULT_SHOWN;
  }
  _togglePick() {
    const on = !this._pick.classList.contains("on");
    if (on) {
      this._pick.textContent = "";
      const h = this._el("h4", "", this._pick); h.textContent = this._he ? "אילו זמנים להציג" : "Which zmanim to show";
      const shown = new Set(this._shown());
      for (const zz of this._zmanim) {
        const k = keyOf(zz.entity);
        const lab = this._el("label", "", this._pick);
        const cb = this._el("input", "", lab); cb.type = "checkbox"; cb.checked = shown.has(k);
        cb.addEventListener("change", () => {
          if (cb.checked) shown.add(k); else shown.delete(k);
          try { localStorage.setItem("gittel_zmanim_shown", JSON.stringify([...shown])); } catch (e) {}
          this._items = []; this._renderData();
        });
        const t = this._el("span", "", lab); t.textContent = (this._he && zz.he) || zz.name;
      }
      const d = this._el("button", "done", this._pick); d.textContent = this._he ? "סיום" : "Done";
      d.addEventListener("click", () => this._pick.classList.remove("on"));
    }
    this._pick.classList.toggle("on", on);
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
    const onShabbos = this._hass.states["binary_sensor.jewish_calendar_issur_melacha_in_effect"]?.state === "on";
    const parsha = this._str(J + "weekly_torah_portion");
    if (this._he) {
      this._greet.textContent = onShabbos ? (yt ? "גוט יום טוב" : "גוט שבת") : "זמני היום";
      // Hebrew date turns over at shkiah
      const now = new Date(), shkia = this._time(J + "sunset_shkia");
      const d = new Date(now); if (shkia && now > shkia) d.setDate(d.getDate() + 1);
      const parts = [hebrewDate(d) || this._str(J + "date")];
      if (parsha) parts.push("פרשת " + parshaHe(parsha));
      if (holiday) parts.push(holiday);
      this._sub.textContent = parts.filter(Boolean).join("  \u00b7  ");
    } else {
      this._greet.textContent = onShabbos ? (yt ? "Gut Yom Tov" : "Gut Shabbos") : "Zmanim";
      const parts = [this._str(J + "date")];
      if (parsha) parts.push("Parshas " + parsha);
      if (holiday) parts.push(holiday);
      this._sub.textContent = parts.filter(Boolean).join("  \u00b7  ");
    }

    const c = this._time(J + "upcoming_candle_lighting");
    const h = this._time(J + "upcoming_havdalah");
    const day = (x) => x.toLocaleDateString(this._he ? "he" : [], { weekday: this._he ? "long" : "short" });
    const lbl = (o, base, x) => { o.n.textContent = x ? base + "  \u00b7  " + day(x) : base; o.t.textContent = x ? fmt(x) : "\u2014"; };
    lbl(this._candle, this._he ? "הדלקת נרות" : "Candle lighting", c);
    lbl(this._havdalah, this._he ? "הבדלה" : "Havdalah", h);

    // rebuild list only if the set of entries changed
    const shown = new Set(this._shown());
    const list = this._zmanim.filter((zz) => shown.has(keyOf(zz.entity)));
    if (this._items.length !== list.length || this._listKey !== list.map((z) => z.entity).join()) {
      this._listKey = list.map((z) => z.entity).join();
      this._list.textContent = "";
      this._items = list.map((zz) => this._mkZ(this._list, (this._he && zz.he) || zz.name || zz.entity));
    }
    list.forEach((zz, i) => {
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
      next.i.textContent = left >= 60 ? (this._he ? `בעוד ${Math.floor(left / 60)}:${String(left % 60).padStart(2,"0")}` : `in ${Math.floor(left / 60)}h ${left % 60}m`) : (this._he ? `בעוד ${left} דק׳` : `in ${left} min`);
    }
  }
}

if (!customElements.get("shabbos-clock-card")) {
  customElements.define("shabbos-clock-card", ShabbosClockCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "shabbos-clock-card", name: "Shabbos clock", description: "Big round clock with zmanim" });
}


/* ---------- Idle clock (screensaver) ----------
 * After N minutes without a touch/click/key on a /home-main/ page, show the full-screen
 * clock view (/home-main/clock). N comes from input_number.clock_idle_minutes (0 = off).
 * Settings pages (/config ...) are never interrupted. */
(() => {
  if (window.__gittelIdleClock) return;
  window.__gittelIdleClock = true;
  const CLOCK = "/home-main/clock";
  let last = Date.now();
  const bump = () => { last = Date.now(); };
  ["pointerdown", "keydown", "wheel", "touchstart"].forEach((e) => window.addEventListener(e, bump, { capture: true, passive: true }));
  setInterval(() => {
    const ha = document.querySelector("home-assistant");
    const st = ha && ha.hass && ha.hass.states["input_number.clock_idle_minutes"];
    const mins = st ? parseFloat(st.state) : 0;
    const path = location.pathname;
    if (!mins || !path.startsWith("/home-main/") || path === CLOCK) return;
    if (Date.now() - last >= mins * 60000) {
      history.pushState(null, "", CLOCK);
      window.dispatchEvent(new CustomEvent("location-changed"));
      last = Date.now();
    }
  }, 15000);
})();

/* load companion cards that live in their own files */
import("/local/gittel/precip-card.js").catch(() => {});

/* ---------- hebrew-date-card: today's Hebrew date in Hebrew letters (turns over at shkiah) ---------- */
class HebrewDateCard extends HTMLElement {
  setConfig(c) {
    this._c = c || {};
    if (!this.shadowRoot) {
      const r = this.attachShadow({ mode: "open" });
      const st = document.createElement("style");
      st.textContent = `:host{display:block;height:100%}
        .w{height:100%;box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:flex-end;
          padding:10px 16px;border-radius:18px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.08);
          color:#EEF2FA;font-family:Inter,system-ui,sans-serif;direction:rtl;text-align:right}
        .d{font-size:18px;font-weight:600;color:#f3d9a4}.p{font-size:12.5px;opacity:.7;margin-top:2px}`;
      r.appendChild(st);
      const w = document.createElement("div"); w.className = "w"; r.appendChild(w);
      this._d = document.createElement("div"); this._d.className = "d"; w.appendChild(this._d);
      this._p = document.createElement("div"); this._p.className = "p"; w.appendChild(this._p);
    }
  }
  getCardSize() { return 1; }
  getGridOptions() { return { columns: 4, rows: 1 }; }
  set hass(h) {
    const st = (e) => { const x = h.states[e]; return x && !["unknown", "unavailable", ""].includes(x.state) ? x.state : ""; };
    const now = new Date(); const sk = st(J + "sunset_shkia");
    const d = new Date(now); if (sk && now > new Date(sk)) d.setDate(d.getDate() + 1);
    this._d.textContent = hebrewDate(d) || st(J + "date");
    const parsha = st(J + "weekly_torah_portion");
    this._p.textContent = parsha ? "פרשת " + parshaHe(parsha) : "";
  }
}
if (!customElements.get("hebrew-date-card")) customElements.define("hebrew-date-card", HebrewDateCard);

/* ---------- greeting-card: one wide bar. Left: greeting + date. Right: Hebrew date + parsha ---------- */
class GreetingCard extends HTMLElement {
  setConfig(c) {
    if (this.shadowRoot) return;
    const r = this.attachShadow({ mode: "open" });
    const st = document.createElement("style");
    st.textContent = `:host{display:block}
      .w{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-radius:18px;
        background:linear-gradient(90deg,rgba(124,156,255,.14),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.08);
        color:#EEF2FA;font-family:Inter,system-ui,sans-serif}
      .l .g{font-size:18px;font-weight:600}.l .d{font-size:13px;opacity:.7;margin-top:2px}
      .r{direction:rtl;text-align:right;white-space:nowrap}.r .h{font-size:18px;font-weight:600;color:#f3d9a4}.r .p{font-size:13px;opacity:.7;margin-top:2px}`;
    r.appendChild(st);
    const w = document.createElement("div"); w.className = "w"; r.appendChild(w);
    const l = document.createElement("div"); l.className = "l"; w.appendChild(l);
    this._g = document.createElement("div"); this._g.className = "g"; l.appendChild(this._g);
    this._d = document.createElement("div"); this._d.className = "d"; l.appendChild(this._d);
    const rr = document.createElement("div"); rr.className = "r"; w.appendChild(rr);
    this._h = document.createElement("div"); this._h.className = "h"; rr.appendChild(this._h);
    this._p = document.createElement("div"); this._p.className = "p"; rr.appendChild(this._p);
  }
  getCardSize() { return 1; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(h) {
    const st = (e) => { const x = h.states[e]; return x && !["unknown", "unavailable", ""].includes(x.state) ? x.state : ""; };
    const now = new Date(), hr = now.getHours();
    this._g.textContent = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
    this._d.textContent = now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" });
    const sk = st(J + "sunset_shkia"); const d = new Date(now); if (sk && now > new Date(sk)) d.setDate(d.getDate() + 1);
    this._h.textContent = hebrewDate(d) || st(J + "date");
    const parsha = st(J + "weekly_torah_portion");
    this._p.textContent = parsha ? "פרשת " + parshaHe(parsha) : "";
  }
}
if (!customElements.get("greeting-card")) customElements.define("greeting-card", GreetingCard);

/* ---------- Floating chat button (bottom-right) -> opens the Assist chat ---------- */
(() => {
  if (window.__gittelChatFab) return; window.__gittelChatFab = true;
  const deepFind = (root, test, depth = 0) => {
    if (!root || depth > 25) return null;
    const kids = root.shadowRoot ? [root.shadowRoot, ...root.children] : [...(root.children || [])];
    for (const k of kids) {
      if (k.nodeType === 1 && test(k)) return k;
      const f = deepFind(k, test, depth + 1); if (f) return f;
    }
    return null;
  };
  const openAssist = () => {
    // Ask Home Assistant itself to open the Assist chat (same as the built-in "assist" tap action)
    const ha = document.querySelector("home-assistant");
    const target = deepFind(ha, (el) => el.tagName === "HUI-CARD") || deepFind(ha, (el) => el.tagName === "HUI-ROOT");
    if (target) {
      target.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true,
        detail: { config: { tap_action: { action: "assist" } }, action: "tap" } }));
      return;
    }
    const btn = deepFind(ha, (el) => el.tagName === "HA-ICON-BUTTON" && /assist/i.test(el.label || el.getAttribute("label") || ""));
    if (btn) btn.click();
  };
  const make = () => {
    if (document.getElementById("gittel-chat-fab")) return;
    const b = document.createElement("button");
    b.id = "gittel-chat-fab"; b.title = "Chat with your home"; b.setAttribute("aria-label", "Open assistant chat");
    b.textContent = "\u{1F4AC}";
    Object.assign(b.style, { position: "fixed", right: "22px", bottom: "calc(22px + env(safe-area-inset-bottom))", zIndex: 5,
      width: "58px", height: "58px", borderRadius: "50%", border: "1px solid rgba(255,255,255,.15)", cursor: "pointer",
      background: "linear-gradient(135deg,#7C9CFF,#A78BFA)", color: "#fff", fontSize: "26px",
      boxShadow: "0 8px 24px rgba(0,0,0,.45)" });
    b.addEventListener("click", openAssist);
    document.body.appendChild(b);
  };
  const sync = () => {
    make();
    const b = document.getElementById("gittel-chat-fab");
    if (b) b.style.display = location.pathname.startsWith("/home-main/") && location.pathname !== "/home-main/clock" ? "block" : "none";
  };
  window.addEventListener("location-changed", sync); window.addEventListener("popstate", sync);
  setInterval(sync, 2000); sync();
})();
