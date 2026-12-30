/*
 * zing-card  —  Gittel302/Home-assistant
 * Search box + quick buttons that open Zing's OWN search page (https://zingmusic.app/search?q=...)
 * in a new tab, where you sign in and press play yourself. Nothing is scraped or automated.
 * The AI assistant can fill a search for you via script.zing_search -> input_text.zing_query;
 * the card then shows a big button to open it.
 *
 *   type: custom:zing-card
 */
const ZING = "https://zingmusic.app";
const PARSHA_YI = {shemot:"שמות",vaera:"וארא",bo:"בא",beshalach:"בשלח",yitro:"יתרו",mishpatim:"משפטים",terumah:"תרומה",tetzaveh:"תצוה",kitisa:"כי תשא",vayakhel:"ויקהל",pekudei:"פקודי",
vayikra:"ויקרא",tzav:"צו",shmini:"שמיני",tazria:"תזריע",metzora:"מצורע",achreimot:"אחרי מות",kedoshim:"קדושים",emor:"אמור",behar:"בהר",bechukotai:"בחקתי",bamidbar:"במדבר",nasso:"נשא",
behaalotcha:"בהעלותך",shlach:"שלח",korach:"קרח",chukat:"חקת",balak:"בלק",pinchas:"פינחס",matot:"מטות",masei:"מסעי",devarim:"דברים",vaetchanan:"ואתחנן",eikev:"עקב",reeh:"ראה",
shoftim:"שופטים",kiteitzei:"כי תצא",kitavo:"כי תבוא",nitzavim:"נצבים",vayeilech:"וילך",haazinu:"האזינו",bereshit:"בראשית",noach:"נח",lechlecha:"לך לך",vayera:"וירא",chayeisara:"חיי שרה",
toldot:"תולדות",vayetzei:"ויצא",vayishlach:"וישלח",vayeshev:"וישב",miketz:"מקץ",vayigash:"ויגש",vayechi:"ויחי"};

const CSS = `
:host{display:block}
.w{background:linear-gradient(160deg,#17131f,#0b0a0f);border-radius:24px;padding:20px;color:#eee;font-family:Inter,system-ui,sans-serif;
  box-shadow:0 0 0 1px rgba(255,255,255,.06) inset}
.t{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:600;margin-bottom:14px}
.t .dot{width:12px;height:12px;border-radius:50%;background:#e44f8e;box-shadow:0 0 12px #e44f8e}
form{display:flex;gap:8px}
input{flex:1;min-width:0;font-size:18px;padding:14px 16px;border-radius:14px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.05);color:#fff;outline:none}
input:focus{border-color:#e44f8e}
button{font:inherit;cursor:pointer;border:none;border-radius:14px;color:#fff}
.go{background:#e44f8e;padding:0 20px;font-size:17px;font-weight:600}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.chip{background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);padding:10px 14px;font-size:15px}
.chip:hover{background:rgba(228,79,142,.18)}
.ai{margin-top:16px;display:none;background:rgba(228,79,142,.12);border:1px solid rgba(228,79,142,.5);padding:14px 16px;
  font-size:17px;width:100%;text-align:start}
.ai.on{display:block}
a.ai{box-sizing:border-box}
.ai:not(.on){display:none !important}
.ai small{display:block;opacity:.7;font-size:13px;margin-bottom:2px}
a.lnk{text-decoration:none;color:#fff;display:inline-block;border-radius:14px;cursor:pointer}
.home{margin-top:14px;background:transparent;border:1px solid rgba(255,255,255,.15);padding:12px 16px;width:100%;font-size:15px}
`;

class ZingCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this._build(); }
  getCardSize() { return 4; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(h) { this._h = h; this._update(); }

  _url(q) { return q ? `${ZING}/search?q=${encodeURIComponent(q)}` : `${ZING}/home`; }
  _open(q) {
    // A real link click: the Home Assistant phone/tablet app hands these to Safari/Chrome,
    // where window.open() is often ignored.
    const a = document.createElement("a");
    a.href = this._url(q); a.target = "_blank"; a.rel = "noopener noreferrer";
    this.shadowRoot.appendChild(a); a.click(); a.remove();
  }
  _btn(parent, cls, text, onClick, q) {
    // q given -> render as a real link so the app/browser opens it natively
    if (q !== undefined) {
      const a = document.createElement("a"); a.className = cls + " lnk"; a.textContent = text;
      a.href = this._url(q); a.target = "_blank"; a.rel = "noopener noreferrer";
      parent.appendChild(a); return a;
    }
    const b = document.createElement("button"); b.className = cls; b.textContent = text;
    b.addEventListener("click", (e) => { e.preventDefault(); onClick(); }); parent.appendChild(b); return b;
  }
  _build() {
    const r = this.attachShadow({ mode: "open" });
    const s = document.createElement("style"); s.textContent = CSS; r.appendChild(s);
    const w = document.createElement("div"); w.className = "w"; r.appendChild(w);
    const t = document.createElement("div"); t.className = "t";
    const d = document.createElement("span"); d.className = "dot"; t.appendChild(d);
    t.appendChild(document.createTextNode("Zing")); w.appendChild(t);

    const f = document.createElement("form");
    this._in = document.createElement("input");
    this._in.type = "search"; this._in.placeholder = "Song, artist, niggun or shiur…"; this._in.enterKeyHint = "search";
    f.appendChild(this._in);
    this._btn(f, "go", "Search", () => this._open(this._in.value.trim()));
    f.addEventListener("submit", (e) => { e.preventDefault(); this._open(this._in.value.trim()); });
    w.appendChild(f);

    this._chips = document.createElement("div"); this._chips.className = "chips"; w.appendChild(this._chips);
    this._ai = this._btn(w, "ai", "", null, "");
    const hm = this._btn(w, "home", "Open Zing home", null, ""); hm.style.display = "block"; hm.style.textAlign = "center";
    this._lastChipKey = "";
  }
  _update() {
    if (!this._h || !this._chips) return;
    const st = (e) => { const x = this._h.states[e]; return x && !["unknown", "unavailable", ""].includes(x.state) ? x.state : ""; };
    const parshaEn = st("sensor.jewish_calendar_weekly_torah_portion");
    const parsha = parshaEn ? (PARSHA_YI[parshaEn.toLowerCase().replace(/[^a-z]/g, "")] || parshaEn) : "";
    const chips = [["Kids", "kids"], ["Shabbos", "shabbos"], ["L'chaim", "lchaim"], ["Niggunim", "niggun"], ["Shiurim", "shiur"]];
    if (parsha) chips.splice(1, 0, ["Parshas " + (parshaEn || parsha), "פרשת " + parsha]);
    const key = JSON.stringify(chips);
    if (key !== this._lastChipKey) {
      this._lastChipKey = key; this._chips.textContent = "";
      for (const [label, q] of chips) this._btn(this._chips, "chip", label, null, q);
    }
    const q = st("input_text.zing_query");
    this._aiQuery = q;
    this._ai.classList.toggle("on", !!q);
    if (q) {
      this._ai.href = this._url(q);
      this._ai.textContent = "";
      const sm = document.createElement("small"); sm.textContent = "Your assistant found:"; this._ai.appendChild(sm);
      this._ai.appendChild(document.createTextNode("▶  Open “" + q + "” in Zing"));
    }
  }
}
if (!customElements.get("zing-card")) {
  customElements.define("zing-card", ZingCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "zing-card", name: "Zing search", description: "Search Zing and open results" });
}
