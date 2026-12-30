/*
 * zing-card  —  Gittel302/Home-assistant
 * Zing music page: New releases + live search (albums, songs, artists, playlists) with covers.
 * Data comes from script.zing_api, which Home Assistant runs server-side with two fixed,
 * read-only catalog queries (no Zing login, no token). Tapping a cover opens it on
 * zingmusic.app (or the Zing app) where it plays.
 *
 * Safety: all text from Zing is inserted with textContent (never innerHTML); only
 * https images from image.zingmusic.app are shown; links are built from numeric ids only.
 *
 *   type: custom:zing-card
 */
const ZING = "https://zingmusic.app";
const IMG_HOST = "image.zingmusic.app";
const PARSHA_YI = {shemot:"שמות",vaera:"וארא",bo:"בא",beshalach:"בשלח",yitro:"יתרו",mishpatim:"משפטים",terumah:"תרומה",tetzaveh:"תצוה",kitisa:"כי תשא",vayakhel:"ויקהל",pekudei:"פקודי",
vayikra:"ויקרא",tzav:"צו",shmini:"שמיני",tazria:"תזריע",metzora:"מצורע",achreimot:"אחרי מות",kedoshim:"קדושים",emor:"אמור",behar:"בהר",bechukotai:"בחקתי",bamidbar:"במדבר",nasso:"נשא",
behaalotcha:"בהעלותך",shlach:"שלח",korach:"קרח",chukat:"חקת",balak:"בלק",pinchas:"פינחס",matot:"מטות",masei:"מסעי",devarim:"דברים",vaetchanan:"ואתחנן",eikev:"עקב",reeh:"ראה",
shoftim:"שופטים",kiteitzei:"כי תצא",kitavo:"כי תבוא",nitzavim:"נצבים",vayeilech:"וילך",haazinu:"האזינו",bereshit:"בראשית",noach:"נח",lechlecha:"לך לך",vayera:"וירא",chayeisara:"חיי שרה",
toldot:"תולדות",vayetzei:"ויצא",vayishlach:"וישלח",vayeshev:"וישב",miketz:"מקץ",vayigash:"ויגש",vayechi:"ויחי"};

const CSS = `
:host{display:block}
.w{background:linear-gradient(160deg,#17131f,#0b0a0f);border-radius:24px;padding:18px;color:#eee;font-family:Inter,system-ui,sans-serif;
  box-shadow:0 0 0 1px rgba(255,255,255,.06) inset}
.t{display:flex;align-items:center;gap:10px;font-size:22px;font-weight:600;margin-bottom:12px}
.t .dot{width:12px;height:12px;border-radius:50%;background:#e44f8e;box-shadow:0 0 12px #e44f8e}
.t a{margin-inline-start:auto;font-size:14px;font-weight:500;color:#e44f8e;text-decoration:none}
form{display:flex;gap:8px}
input{flex:1;min-width:0;font-size:17px;padding:12px 14px;border-radius:14px;border:1px solid rgba(255,255,255,.12);
  background:rgba(255,255,255,.05);color:#fff;outline:none}
input:focus{border-color:#e44f8e}
button{font:inherit;cursor:pointer;border:none;border-radius:14px;color:#fff}
.go{background:#e44f8e;padding:0 18px;font-size:16px;font-weight:600}
.chips{display:flex;gap:8px;margin-top:12px;overflow-x:auto;scrollbar-width:none}
.chips::-webkit-scrollbar{display:none}
.chip{flex:none;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.08);padding:8px 13px;font-size:14px;white-space:nowrap}
.chip.on,.chip:hover{background:rgba(228,79,142,.25);border-color:rgba(228,79,142,.6)}
h3{font-size:16px;font-weight:600;margin:18px 0 10px;display:flex;align-items:baseline;gap:8px}
h3 small{opacity:.55;font-weight:400;font-size:12px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:12px}
.row{display:flex;gap:12px;overflow-x:auto;padding-bottom:4px;scrollbar-width:thin}
.row .it{flex:0 0 118px}
a.it{color:#eee;text-decoration:none;min-width:0}
.cov{aspect-ratio:1/1;width:100%;border-radius:12px;background:#221c2b center/cover no-repeat;display:block;position:relative;overflow:hidden}
.cov.round{border-radius:50%}
.cov .pl{position:absolute;inset-inline-end:6px;bottom:6px;width:30px;height:30px;border-radius:50%;background:#e44f8e;
  display:flex;align-items:center;justify-content:center;font-size:13px;opacity:0;transition:opacity .15s}
a.it:hover .pl,a.it:focus .pl{opacity:1}
.n{font-size:13px;font-weight:600;margin-top:6px;line-height:1.25;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.s{font-size:12px;opacity:.6;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.songs{display:flex;flex-direction:column;gap:4px}
a.song{display:flex;align-items:center;gap:10px;padding:6px;border-radius:12px;color:#eee;text-decoration:none}
a.song:hover{background:rgba(255,255,255,.05)}
a.song .cov{width:44px;flex:none;border-radius:8px}
a.song div{min-width:0}
.msg{opacity:.65;font-size:14px;padding:14px 2px}
.spin{display:inline-block;width:14px;height:14px;border:2px solid rgba(255,255,255,.2);border-top-color:#e44f8e;border-radius:50%;animation:r .8s linear infinite;vertical-align:-2px;margin-inline-end:6px}
@keyframes r{to{transform:rotate(360deg)}}
`;

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const safeImg = (u) => { try { const x = new URL(u); return x.protocol === "https:" && x.hostname === IMG_HOST ? x.href : ""; } catch { return ""; } };
const nm = (o) => (o && (o.enName || o.name || o.heName)) || "";
const he = (o) => (o && o.heName && o.heName !== o.enName ? o.heName : "");
const artistsOf = (o) => ((o && (o.artists || o.trackArtists)) || []).map((a) => nm(a.artist || a)).filter(Boolean).join(", ");

class ZingCard extends HTMLElement {
  setConfig(c) { this._c = c || {}; if (!this.shadowRoot) this._build(); }
  getCardSize() { return 8; }
  getGridOptions() { return { columns: "full", rows: "auto" }; }
  set hass(h) {
    const first = !this._h; this._h = h; this._updateChips();
    if (first) this._loadNew();
    const q = this._st("input_text.zing_query");
    if (q && q !== this._lastAi) { this._lastAi = q; this._in.value = q; this._search(q); }
    if (!q) this._lastAi = "";
  }
  _st(e) { const x = this._h && this._h.states[e]; return x && !["unknown", "unavailable", ""].includes(x.state) ? x.state : ""; }

  async _api(kind, term) {
    const r = await this._h.callWS({ type: "call_service", domain: "script", service: "zing_api",
      service_data: term ? { kind, term } : { kind }, return_response: true });
    const out = r && r.response;
    if (!out || out.status !== 200 || !out.data || out.data.errors) throw new Error("Zing didn't answer");
    return out.data.data;
  }

  _build() {
    const r = this.attachShadow({ mode: "open" });
    r.appendChild(el("style", null, CSS));
    const w = el("div", "w"); r.appendChild(w);
    const t = el("div", "t"); t.appendChild(el("span", "dot")); t.appendChild(document.createTextNode("Zing"));
    const home = el("a", null, "Open Zing ↗"); home.href = ZING + "/home"; home.target = "_blank"; home.rel = "noopener noreferrer";
    t.appendChild(home); w.appendChild(t);

    const f = el("form");
    this._in = el("input"); this._in.type = "search"; this._in.placeholder = "Song, artist, album, niggun or shiur…"; this._in.enterKeyHint = "search";
    f.appendChild(this._in);
    const go = el("button", "go", "Search"); go.type = "submit"; f.appendChild(go);
    f.addEventListener("submit", (e) => { e.preventDefault(); const q = this._in.value.trim(); q ? this._search(q) : this._showNew(); this._in.blur(); });
    this._in.addEventListener("input", () => { if (!this._in.value.trim()) this._showNew(); });
    w.appendChild(f);

    this._chips = el("div", "chips"); w.appendChild(this._chips);
    this._body = el("div"); w.appendChild(this._body);
    this._lastChipKey = "";
  }

  _updateChips() {
    const parshaEn = this._st("sensor.jewish_calendar_weekly_torah_portion");
    const parsha = parshaEn ? (PARSHA_YI[parshaEn.toLowerCase().replace(/[^a-z]/g, "")] || parshaEn) : "";
    const chips = [["New releases", ""], ["Kids", "kids"], ["Shabbos", "shabbos"], ["L'chaim", "lchaim"], ["Niggunim", "niggun"], ["Chasuna", "chasuna"], ["Shiurim", "shiur"]];
    if (parsha) chips.splice(2, 0, ["Parshas " + parshaEn, "פרשת " + parsha]);
    const key = JSON.stringify(chips); if (key === this._lastChipKey) return;
    this._lastChipKey = key; this._chips.textContent = "";
    for (const [label, q] of chips) {
      const b = el("button", "chip", label); b.type = "button"; b.dataset.q = q;
      b.addEventListener("click", () => { this._in.value = q; q ? this._search(q) : this._showNew(); });
      this._chips.appendChild(b);
    }
    this._markChip(this._active || "");
  }
  _markChip(q) { this._active = q; for (const b of this._chips.children) b.classList.toggle("on", b.dataset.q === q); }

  _loading(text) { this._body.textContent = ""; const m = el("div", "msg"); m.appendChild(el("span", "spin")); m.appendChild(document.createTextNode(text)); this._body.appendChild(m); }
  _error(q) {
    // Zing's site currently refuses Home Assistant's lookups (Cloudflare 403). Offer the same thing on Zing itself.
    this._body.textContent = "";
    this._body.appendChild(el("div", "msg", "Zing isn't letting Home Assistant load music yet. Open it on Zing instead:"));
    const a = el("a", "it", q ? "▶  Open “" + q + "” on Zing" : "▶  Open new releases on Zing");
    a.href = q ? `${ZING}/search?q=${encodeURIComponent(q)}` : `${ZING}/home`;
    a.target = "_blank"; a.rel = "noopener noreferrer";
    a.style.cssText = "display:block;margin-top:4px;padding:14px 16px;border-radius:14px;background:rgba(228,79,142,.15);border:1px solid rgba(228,79,142,.5);font-size:16px";
    this._body.appendChild(a);
  }

  async _loadNew() {
    this._loading("Loading new releases…");
    try { this._new = (await this._api("new")).albums || []; } catch { this._new = null; }
    if (!this._active && !this._in.value.trim()) this._showNew();
  }
  _showNew() {
    this._markChip(""); this._seq = (this._seq || 0) + 1;
    if (this._new === undefined) return this._loading("Loading new releases…");
    if (!this._new) return this._error();
    this._body.textContent = "";
    const h = el("h3", null, "New releases"); h.appendChild(el("small", null, "newest first")); this._body.appendChild(h);
    const g = el("div", "grid");
    for (const a of this._new) g.appendChild(this._tile(a, "album", safeImg(a.images && a.images.cdnMedium), artistsOf(a)));
    this._body.appendChild(g);
  }

  async _search(q) {
    this._markChip(q); const seq = (this._seq = (this._seq || 0) + 1);
    this._loading("Searching Zing for “" + q + "”…");
    let res; try { res = (await this._api("search", q)).search; } catch { if (seq === this._seq) this._error(q); return; }
    if (seq !== this._seq) return; // a newer search started
    const by = { albums: [], tracks: [], artists: [], playlists: [] };
    for (const hit of (res && res.hits) || []) {
      let s = hit.source; if (typeof s === "string") { try { s = JSON.parse(s); } catch { continue; } }
      if (s && by[hit.index]) by[hit.index].push(s);
    }
    this._body.textContent = "";
    if (!Object.values(by).some((x) => x.length)) { this._body.appendChild(el("div", "msg", "Nothing found for “" + q + "”.")); return; }
    const sec = (title, items, make, cls) => {
      if (!items.length) return; this._body.appendChild(el("h3", null, title));
      const box = el("div", cls); for (const x of items) box.appendChild(make(x)); this._body.appendChild(box);
    };
    sec("Albums", by.albums, (a) => this._tile(a, "album", safeImg(a.thumbnail), artistsOf(a) || (a.releasedAt || "").slice(0, 4)), "row");
    sec("Songs", by.tracks.slice(0, 8), (t) => this._song(t), "songs");
    sec("Artists", by.artists, (a) => this._tile(a, "artist", safeImg(a.thumbnail), "", true), "row");
    sec("Playlists", by.playlists, (p) => this._tile(p, "playlist", safeImg(p.cdnImage), ""), "row");
  }

  _link(kind, id, cls) {
    const a = el("a", cls); const n = Number(id);
    a.href = Number.isInteger(n) && n > 0 ? `${ZING}/${kind}/${n}` : ZING + "/home";
    a.target = "_blank"; a.rel = "noopener noreferrer"; return a;
  }
  _tile(o, kind, img, sub, round) {
    const a = this._link(kind, o.id, "it");
    const c = el("span", "cov" + (round ? " round" : "")); if (img) c.style.backgroundImage = `url("${img}")`;
    c.appendChild(el("span", "pl", "▶")); a.appendChild(c);
    a.appendChild(el("div", "n", nm(o)));
    const s = sub || he(o); if (s) a.appendChild(el("div", "s", s));
    a.title = [nm(o), he(o)].filter(Boolean).join(" · ");
    return a;
  }
  _song(t) {
    const a = this._link("track", t.id, "song");
    const img = safeImg(t.album && (t.album.thumbnail || (t.album.images && t.album.images.cdnSmall)));
    const c = el("span", "cov"); if (img) c.style.backgroundImage = `url("${img}")`; a.appendChild(c);
    const d = el("div"); d.appendChild(el("div", "n", nm(t)));
    d.appendChild(el("div", "s", [artistsOf(t), nm(t.album)].filter(Boolean).join(" · "))); a.appendChild(d);
    return a;
  }
}
if (!customElements.get("zing-card")) {
  customElements.define("zing-card", ZingCard);
  window.customCards = window.customCards || [];
  window.customCards.push({ type: "zing-card", name: "Zing", description: "New releases and search from Zing" });
}
