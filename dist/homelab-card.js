// homelab-card: Proxmox, Uptime Kuma and power usage in one Lovelace card.
// All entity IDs come from the card config (see README.md).
const OK = { fg: '#5BE3A2', bg: 'rgba(61,214,140,.14)' };
const BAD = { fg: '#FF8A8A', bg: 'rgba(255,107,107,.14)' };
const WARN = { fg: '#F5C451', bg: 'rgba(245,181,68,.14)' };
const OFF = { fg: '#B9C3D0', bg: 'rgba(185,195,208,.12)' };

// Fensterbreite entscheidet ueber das Layout: Smartphone, Tablet oder die grosse Ansicht
const PHONE = matchMedia('(max-width:600px)');
const TABLET = matchMedia('(max-width:1200px)');
const TABS = [['start', 'Übersicht', 'mdi:view-grid-outline'], ['topologie', 'Topologie', 'mdi:sitemap-outline'], ['webseiten', 'Webseiten', 'mdi:web'], ['speicher', 'Speicher', 'mdi:database-outline']];

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const de = (v, d = 0) => v.toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d });
const eur = (v) => de(v, 2) + ' €';

const CSS = `
:host{display:block}
.page{background:#0F1216;color:#E6EAF0;font-family:Inter,system-ui,sans-serif;font-size:14px;line-height:1.45;border-radius:var(--ha-card-border-radius,12px)}
.wrap{max-width:1360px;margin:0 auto;padding:32px 24px 48px;display:flex;flex-direction:column;gap:24px}
.mono{font-family:'JetBrains Mono',ui-monospace,monospace}
.muted{color:#9AA4B2}.s12{font-size:12px}.s13{font-size:13px}
a{color:#8CC0FF;text-decoration:none}a:hover{color:#C2DEFF;text-decoration:underline}
header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px}
h1{margin:0;font-size:32px;font-weight:700;letter-spacing:-.02em}
h2{margin:0;font-size:20px;font-weight:700}h3{margin:0;font-size:16px;font-weight:600}p{margin:0}
.chip{padding:6px 10px;border:1px solid #2A313B;border-radius:8px;background:#171B21}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.col{display:flex;flex-direction:column}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px}
.kpi{background:#171B21;border:1px solid #2A313B;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:4px}
.kpi b{font-size:28px;font-weight:700}
.alerts{background:#241A1C;border:1px solid #5A2E33;border-radius:14px;padding:14px 18px;display:flex;flex-wrap:wrap;align-items:center;gap:10px 20px}
.topo{background:#14181D;border:1px solid #2A313B;border-radius:18px;padding:20px;display:flex;flex-direction:column;gap:18px}
.icon{width:44px;height:44px;border-radius:12px;background:#1F2A3A;display:flex;align-items:center;justify-content:center;color:#8CC0FF;flex:none}
.icon.sm{width:36px;height:36px;border-radius:10px;background:#252B35;color:#B9C3D0}
.pill{padding:2px 10px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap}
.bars{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px;flex:1 1 560px;max-width:760px}
.bar{display:flex;flex-direction:column;gap:6px}
.track{height:6px;border-radius:3px;background:#2A313B;overflow:hidden}.track div{height:100%;border-radius:3px}
.divider{display:flex;align-items:center;gap:10px;color:#9AA4B2;font-size:12px;text-transform:uppercase;letter-spacing:.08em}
.divider span.line{flex:1;height:1px;background:#2A313B}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:16px}
article{background:#1A1F26;border:1px solid #2A313B;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px}
.head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.inner{padding:12px;background:#151920;border-radius:10px;display:flex;flex-direction:column;gap:6px}
.vmbars{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:12px;background:#151920;border-radius:10px}
.vmbars .track{height:5px}
.tree{margin-left:6px;padding-left:14px;border-left:1px solid #333B47;display:flex;flex-direction:column;gap:8px}
.ct{background:#20262F;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}
.dot{width:8px;height:8px;border-radius:50%;flex:none}
.web{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;padding-left:18px;font-size:13px}
.grow{flex:1}
footer{display:flex;flex-wrap:wrap;gap:8px 20px;color:#9AA4B2;font-size:12px}
summary{list-style:none;cursor:pointer}summary::-webkit-details-marker{display:none}
.chev{transition:transform .15s;color:#9AA4B2;--mdc-icon-size:18px}details[open] .chev{transform:rotate(180deg)}
.kids{margin:4px 0 0 4px;padding-left:14px;border-left:1px solid #333B47;display:flex;flex-direction:column;gap:4px}
ha-icon{--mdc-icon-size:22px}.icon.sm ha-icon{--mdc-icon-size:20px}.web ha-icon{--mdc-icon-size:16px;color:#9AA4B2}

/* Tablet und Smartphone */
:host{scroll-margin-top:var(--header-height,56px)}
.m{line-height:1.4}
.m button{font:inherit;color:inherit;cursor:pointer;text-align:left}
.m button:focus-visible,.m a:focus-visible,.m summary:focus-visible{outline:2px solid #8CC0FF;outline-offset:2px}
.m header{flex-wrap:nowrap;align-items:center}
.m .fill{flex:1;min-width:0;overflow-wrap:anywhere}
.m .strong{font-weight:600}.m .ip{color:#E6EAF0}
.m ha-icon{flex:none}
.m .kpis{gap:10px;grid-template-columns:repeat(auto-fit,minmax(140px,1fr))}
.m .kpi{padding:12px 14px;gap:2px;min-width:0}.m .kpi b{font-size:24px;line-height:1.4;white-space:nowrap}
.m .alert{min-height:48px;padding:6px 12px;background:#241A1C;border:1px solid #5A2E33;border-radius:12px;display:flex;align-items:center;gap:8px}
.m .alert ha-icon,.m .alert .s12{color:#C9A3A6;--mdc-icon-size:18px}
.m .node{min-height:56px;box-sizing:border-box;padding:8px 12px;border-radius:12px;border:1px solid #2A313B;background:#171B21;display:flex;align-items:center;gap:10px;min-width:0}
.m .node[aria-pressed=true]{background:#1F2F45;border-color:#4C9AFF}
.m .branch{margin-left:10px;padding-left:12px;border-left:1px solid #3A4452;display:flex;flex-direction:column;gap:8px}
.m .hostbars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}
.m .bar .row{font-size:13px}
.m .ct{gap:4px;min-width:0}.m summary{min-height:24px;justify-content:center}
.m .ct .row{flex-wrap:nowrap}.m .ct .row span{overflow-wrap:anywhere}
.m .web{flex-wrap:nowrap;gap:8px}.m .web .grow{display:none}
.m .web>a,.m .web>span:not(.pill):not(.grow){flex:1;min-width:0;overflow-wrap:anywhere}
.m .web>a{min-height:44px;display:flex;align-items:center;margin:-6px 0}
.m .hostweb .web{padding-left:0}
.m .track.big{height:8px;border-radius:4px}
.tablet{padding:20px;display:flex;flex-direction:column;gap:14px}
.tablet h1{font-size:26px}
.tablet .alertgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px}
.tablet .split{display:flex;flex-wrap:wrap;gap:16px}
.tablet .split>nav{flex:1 1 340px;min-width:0;display:flex;flex-direction:column;gap:8px}
.tablet .nodes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:8px}
.tablet .detail{flex:999 1 500px;min-width:0;box-sizing:border-box;background:#14181D;border:1px solid #2A313B;border-radius:16px;padding:18px;display:flex;flex-direction:column;gap:14px}
.tablet .vmbars,.tablet .hostbars{gap:16px;padding:14px;background:#1A1F26;border-radius:12px}
.tablet .items{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:start;gap:10px}
.phone{font-size:15px;min-height:calc(100dvh - var(--header-height,56px));display:flex;flex-direction:column}
.phone header{padding:20px 16px 12px}.phone h1{font-size:24px}
.phone main{flex:1;padding:4px 16px 20px;display:flex;flex-direction:column;gap:12px}
.phone .kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.phone .kpi:last-child{grid-column:1/-1}
.phone .box{background:#171B21;border:1px solid #2A313B;border-radius:14px;padding:14px;display:flex;flex-direction:column;gap:12px}
.phone .list{background:#171B21;border:1px solid #2A313B;border-radius:14px;overflow:hidden}
.phone .alertlist{background:#241A1C;border-color:#5A2E33}
.phone .alertlist h2{padding:12px 14px 4px;font-size:14px;font-weight:600;color:#FFB4B4}
.phone .alert{width:100%;box-sizing:border-box;font-size:14px;padding:6px 14px;background:none;border:0;border-top:1px solid #3A2529;border-radius:0;gap:10px}
.phone .branch{gap:10px}
.phone .toggle{width:100%;min-height:60px;padding:10px 12px;background:none;border:0;display:flex;align-items:center;gap:10px;scroll-margin-top:calc(var(--header-height,56px) + 8px)}
.phone .toggle[aria-expanded=true] .chev{transform:rotate(90deg)}
.phone .items{display:flex;flex-direction:column;gap:12px}
.phone .open{padding:2px 12px 12px;display:flex;flex-direction:column;gap:12px}
.phone .vmbars{grid-template-columns:repeat(3,minmax(0,1fr));padding:0;background:none}
.phone .vmbars>:last-child{grid-column:1/-1;flex-direction:row;justify-content:space-between}
.phone .vmbars>:last-child .s12{font-size:13px}
.phone .filter{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid #2A313B;background:#171B21;font-size:14px;font-weight:500}
.phone .filter[aria-pressed=true]{background:#1F2F45;border-color:#4C9AFF}
.phone .site{min-height:56px;box-sizing:border-box;padding:8px 14px;border-bottom:1px solid #232932;display:flex;align-items:center;gap:12px}
.phone .site:last-child{border-bottom:0}
.phone .site a,.phone .site>.fill{display:flex;flex-direction:column}
.phone>nav{position:sticky;bottom:0;z-index:1;display:flex;padding:4px 8px max(16px,env(safe-area-inset-bottom));background:#14181D;border-top:1px solid #2A313B}
.phone>nav button{flex:1;min-height:56px;padding:6px 0;background:none;border:0;color:#9AA4B2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:12px;font-weight:500}
.phone>nav button[aria-current=page]{color:#8CC0FF}
`;

class HomelabCard extends HTMLElement {
  // Bedienzustand der kleinen Layouts; ueberlebt das Neuzeichnen. _sel: 'node', 'p<Index>' oder 'g<Index>'
  _sel = 'g0';
  _tab = 'start';
  _filter = 'alle';
  _onResize = () => { if (this._hass && this._layout() !== this._drawn) this._render(); };

  connectedCallback() {
    [PHONE, TABLET].forEach((q) => q.addEventListener('change', this._onResize));
    this._onResize();
  }

  disconnectedCallback() { [PHONE, TABLET].forEach((q) => q.removeEventListener('change', this._onResize)); }

  _layout() { return PHONE.matches ? 'phone' : TABLET.matches ? 'tablet' : 'desktop'; }

  setConfig(config) {
    if (!config.node || !Array.isArray(config.guests)) throw new Error('homelab-card: config needs node and guests (see README)');
    this._config = config;
    this._ids = null;
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' }).addEventListener('click', (e) => {
        const act = e.target.closest('[data-act]')?.dataset.act;
        if (act) this._act(act);
      });
    }
  }

  set hass(hass) {
    this._hass = hass;
    // Nur neu zeichnen, wenn sich eine benutzte Entity geaendert hat
    this._ids ??= JSON.stringify(this._config).match(/"((?:binary_)?sensor\.[a-z0-9_]+)"/g).map((s) => s.slice(1, -1));
    const key = this._ids.map((id) => hass.states[id]?.state).join('|');
    if (key !== this._key) { this._key = key; this._render(); }
    if (this._config.node.energy && !this._eLoading && Date.now() - (this._energy?.at ?? 0) > 3e5) this._loadEnergy();
  }

  // Tatsaechlicher Verbrauch (Zaehlerdifferenz) aus den Langzeitstatistiken, wie im Energie-Dashboard
  async _loadEnergy() {
    this._eLoading = true;
    const id = this._config.node.energy;
    const f = this._s(id)?.attributes.unit_of_measurement === 'Wh' ? 1000 : 1;
    const q = (period) => this._hass.callWS({ type: 'recorder/statistic_during_period', statistic_id: id, calendar: { period }, types: ['change'] })
      .then((r) => (Number.isFinite(r?.change) ? r.change / f : null), () => null);
    const [month, day] = await Promise.all([q('month'), q('day')]);
    this._energy = { month, day, at: Date.now() };
    this._eLoading = false;
    this._render();
  }

  getCardSize() { return 30; }

  // ---------- Zustand lesen ----------
  _s(id) { return id ? this._hass.states[id] : undefined; }
  _n(id) { const v = parseFloat(this._s(id)?.state); return Number.isFinite(v) ? v : null; }
  _on(id) { return this._s(id)?.state === 'on'; }
  _withUnit(id) { const s = this._s(id); const v = this._n(id); return v === null ? '–' : de(v, v < 10 ? 1 : 0) + ' ' + (s.attributes.unit_of_measurement ?? ''); }
  _days(id) { const t = Date.parse(this._s(id)?.state); return Number.isFinite(t) ? Math.floor((Date.now() - t) / 864e5) : null; }

  _bar(label, id, sub = '') {
    const p = this._n(id);
    const r = p === null ? null : Math.round(p);
    return { label, sub, pct: r === null ? '–' : r + ' %', w: (r ?? 0) + '%', color: r >= 80 ? '#F5B544' : '#4C9AFF', p: r };
  }

  // Kuma-Status: up | down | pending | maintenance (unavailable/unknown = keine Daten)
  _mon(m) {
    const st = this._s(m.status)?.state;
    const rt = this._n(m.rt);
    const url = this._s(m.url)?.state;
    const href = /^https?:\/\//.test(url ?? '') ? url : null;
    const label = { up: 'Erreichbar' + (rt !== null ? ' · ' + de(rt) + ' ms' : ''), down: 'Nicht erreichbar', pending: 'Ausstehend', maintenance: 'Wartung' }[st] ?? 'Keine Daten';
    const style = { up: OK, down: BAD, pending: WARN, maintenance: OFF }[st] ?? OFF;
    const short = st === 'up' ? (rt !== null ? de(rt) + ' ms' : 'Online') : st === 'down' ? 'Offline' : label;
    return { short, up: st === 'up', known: st in { up: 1, down: 1, pending: 1, maintenance: 1 }, label, style, href, host: href ? href.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : m.name };
  }

  // Container-Status: Kuma meldet einen gestoppten Container als down
  _ct(s) { return s.up ? { label: 'läuft', ...OK } : s.known ? { label: s.label === 'Nicht erreichbar' ? 'gestoppt' : s.label, ...s.style } : { label: s.label, ...OFF }; }

  // ---------- Bausteine ----------
  _barHtml(b, sub = true) {
    return `<div class="bar"><div class="row s12" style="justify-content:space-between"><span class="muted">${esc(b.label)}</span><span>${esc(b.pct)}</span></div>
      <div class="track"><div style="width:${b.w};background:${b.color}"></div></div>${sub && b.sub ? `<span class="muted s12">${esc(b.sub)}</span>` : ''}</div>`;
  }
  _pill(label, s) { return `<span class="pill" style="background:${s.bg};color:${s.fg}">${esc(label)}</span>`; }
  _webHtml(w, label = w.label) {
    const link = w.href ? `<a href="${esc(w.href)}" target="_blank" rel="noreferrer">${esc(w.host)}</a>` : `<span>${esc(w.host)}</span>`;
    return `<div class="web"><ha-icon icon="mdi:web"></ha-icon>${link}<span class="grow"></span>${this._pill(label, w.style)}</div>`;
  }

  // Hauptdienst (aufklappbar): Domain + Ping vom Webmonitor, Status = Zusammenfassung der Container
  _groupHtml(it, short) {
    return `<details class="ct" data-key="${esc(it.key)}"${this._open.has(it.key) ? ' open' : ''}>
      <summary class="col" style="gap:6px"><div class="row" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${it.st.fg}"></span><span style="font-weight:600">${esc(it.name)}</span>
        <span class="grow"></span><span class="s12" style="color:${it.st.fg};min-width:64px;text-align:right">${esc(it.st.label)}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></div>
        ${it.web ? this._webHtml(it.web, short ? it.web.short : undefined) : ''}</summary>
      <div class="kids">${it.kids.map((k) => `<div class="row s13" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${k.st.fg}"></span>
        <span class="mono s12">${esc(k.name)}</span><span class="grow"></span><span class="s12" style="color:${k.st.fg}">${esc(k.st.label)}</span></div>`).join('')}</div></details>`;
  }

  _itemHtml(it, short) {
    return it.kind === 'group' ? this._groupHtml(it, short) : `<div class="ct">
        <div class="row" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${it.st.fg}"></span><span style="font-weight:600">${esc(it.name)}</span>
          <span class="grow"></span><span class="s12" style="color:${it.st.fg};min-width:64px;text-align:right">${esc(it.st.label)}</span></div>
        ${it.web && (it.kind === 'container' || it.web.href) ? this._webHtml(it.web, short ? it.web.short : undefined) : ''}
        ${!it.web ? '<span class="muted s12" style="padding-left:18px">kein Web-Endpunkt</span>' : ''}</div>`;
  }

  _guestBars(g) {
    return `<div class="vmbars">${g.bars.map((b) => this._barHtml(b, false)).join('')}
      <div class="col" style="gap:2px"><span class="muted s12">Laufzeit</span><span class="s13" style="font-weight:600">${esc(g.start)}</span></div></div>`;
  }

  // ---------- Tablet und Smartphone ----------
  _act(act) {
    const [kind, val] = act.split(':');
    const phone = this._layout() === 'phone';
    if (kind === 'tab') this._tab = val;
    else if (kind === 'filter') this._filter = val;
    else if (kind === 'sel') this._sel = phone && this._sel === val ? '' : val;
    else {
      const [, , sel, web] = this._alerts[val];
      this._sel = sel;
      this._tab = web ? 'webseiten' : sel[0] === 'p' ? 'speicher' : 'topologie';
      if (web) this._filter = 'offline';
    }
    this._render();
    if (phone && (kind === 'tab' || kind === 'alert')) (kind === 'alert' && this.shadowRoot.querySelector(`[data-act="sel:${this._sel}"]`) || this).scrollIntoView();
  }

  _kpisHtml(v) {
    return `<section aria-label="Kennzahlen" class="kpis">${v.kpis.map(([label, value, sub, color, subColor]) =>
      `<div class="kpi"><span class="muted s13">${esc(label)}</span><b${color ? ` style="color:${color}"` : ''}>${esc(value)}</b><span class="s12" style="color:${subColor ?? '#9AA4B2'}">${esc(sub)}</span></div>`).join('')}</section>`;
  }
  // Node-Meldungen haben auf dem Smartphone kein Ziel (Host steht schon in der Uebersicht)
  _alertHtml([title, detail, sel, web], i, phone) {
    const text = `<span class="col fill"><span style="font-weight:500">${esc(title)}</span><span class="s12">${esc(detail)}</span></span>`;
    return phone && sel === 'node' && !web ? `<div class="alert">${text}</div>` : `<button type="button" class="alert" data-act="alert:${i}">${text}<ha-icon icon="mdi:chevron-right"></ha-icon></button>`;
  }
  _guestIcon(g) { return `<ha-icon icon="${g.lxc ? 'mdi:package-variant' : 'mdi:monitor'}" style="color:${g.lxc ? '#C9B6FF' : '#B9C3D0'}"></ha-icon>`; }
  _guestId(g) { return `${g.lxc ? 'LXC' : 'VM'} ${esc(g.vmid)} · <span class="mono ip">${esc(g.ip)}</span>`; }
  _guestPill(g) { return this._pill(g.up ? '● Läuft' : '○ Gestoppt', g.up ? OK : OFF); }
  _guestBody(g) {
    return `${this._guestBars(g)}${g.items.length ? `<span class="muted s12">${esc(g.summary)}</span><div class="items">${g.items.map((it) => this._itemHtml(it, true)).join('')}</div>` : ''}`;
  }
  _poolIcon(p) { return `<ha-icon icon="${p.health ? 'mdi:database' : 'mdi:harddisk'}" style="color:#B9C3D0"></ha-icon>`; }
  _poolBody(p) {
    return `<div class="col" style="gap:6px"><div class="row s13" style="justify-content:space-between"><span class="muted">${esc(p.used || 'Belegt')}</span><span class="strong">${esc(p.bar.pct)}</span></div>
      <div class="track big"><div style="width:${p.bar.w};background:${p.bar.color}"></div></div></div>`;
  }
  _hostBody(v) {
    return `<div class="hostbars">${v.hostBars}</div>${v.nodeWeb.length ? `<div class="col hostweb">${v.nodeWeb.map((w) => this._webHtml(w, w.short)).join('')}</div>` : ''}`;
  }

  _tabletHtml(v) {
    const node = (sel, inner) => `<button type="button" class="node" data-act="sel:${sel}" aria-pressed="${sel === cur}">${inner}</button>`;
    const pool = v.pools.find((p) => p.sel === this._sel), guest = v.guests.find((g) => g.sel === this._sel);
    const cur = (pool ?? guest)?.sel ?? 'node';
    const head = (icon, name, sub, pill) => `<div class="row" style="gap:12px;flex-wrap:nowrap">${icon}<div class="fill"><h2>${esc(name)}</h2><span class="muted s13">${sub}</span></div>${pill}</div>`;
    return `<div class="page m tablet">
<header><h1>HomeLab</h1><span class="muted s13">Stand ${esc(v.now)}</span></header>
${this._kpisHtml(v)}
${v.alerts.length ? `<section aria-label="Aufmerksamkeit nötig" class="alertgrid">${v.alerts.map((a, i) => this._alertHtml(a, i, false)).join('')}</section>` : ''}
<div class="split">
  <nav aria-label="Topologie">
    ${node('node', `<ha-icon icon="mdi:server" style="color:#8CC0FF"></ha-icon><span class="col fill"><span class="strong">${esc(v.nd.name)}</span><span class="muted s12">Host · <span class="mono ip">${esc(v.nd.ip)}</span></span></span><span class="strong" style="color:#F5C451">${esc(v.watt)}</span>`)}
    <div class="branch">
      ${v.pools.length ? `<span class="muted s12">Speicher</span><div class="nodes">${v.pools.map((p) => node(p.sel, `${this._poolIcon(p)}<span class="col fill"><span class="strong">${esc(p.name)}</span><span class="muted s12">${esc(p.used || p.kind)}</span></span><span class="s13 strong">${esc(p.bar.pct)}</span>`)).join('')}</div>` : ''}
      <span class="muted s12">VMs &amp; LXC-Container</span>
      <div class="nodes">${v.guests.map((g) => node(g.sel, `${this._guestIcon(g)}<span class="col fill"><span class="strong">${esc(g.name)}</span><span class="muted s12">${this._guestId(g)}</span></span>${this._guestPill(g)}`)).join('')}</div>
    </div>
  </nav>
  <section aria-label="Details" class="detail">${guest ? head(this._guestIcon(guest), guest.name, this._guestId(guest), this._guestPill(guest)) + this._guestBody(guest)
    : pool ? head(this._poolIcon(pool), pool.name, esc(pool.kind), this._pill(pool.st.label, pool.st)) + this._poolBody(pool)
    : head('<ha-icon icon="mdi:server" style="color:#8CC0FF"></ha-icon>', v.nd.name, v.hostInfo, v.nodePill) + this._hostBody(v)}</section>
</div></div>`;
  }

  _phoneHtml(v) {
    const off = v.webs.filter((w) => !w.up), on = v.webs.filter((w) => w.up);
    const views = {
      start: () => `${v.alerts.length ? `<section aria-label="Aufmerksamkeit nötig" class="list alertlist"><h2>Aufmerksamkeit nötig</h2>${v.alerts.map((a, i) => this._alertHtml(a, i, true)).join('')}</section>` : ''}
        ${this._kpisHtml(v)}
        <section aria-label="Host" class="box"><div class="row" style="gap:12px;flex-wrap:nowrap"><ha-icon icon="mdi:server" style="color:#8CC0FF"></ha-icon>
          <div class="fill"><h3>${esc(v.nd.name)}</h3><span class="muted s12">${v.hostInfo}</span></div></div>${this._hostBody(v)}</section>`,
      topologie: () => `<div class="node"><ha-icon icon="mdi:server" style="color:#8CC0FF"></ha-icon><span class="col fill"><span class="strong">${esc(v.nd.name)}</span><span class="muted s12">Host · <span class="mono ip">${esc(v.nd.ip)}</span></span></span><span class="strong" style="color:#F5C451">${esc(v.watt)}</span></div>
        <div class="branch">${v.guests.map((g) => `<div class="list"><button type="button" class="toggle" data-act="sel:${g.sel}" aria-expanded="${g.sel === this._sel}">${this._guestIcon(g)}
          <span class="col fill"><span class="strong">${esc(g.name)}</span><span class="muted s12">${this._guestId(g)}</span></span>${this._guestPill(g)}<ha-icon class="chev" icon="mdi:chevron-right"></ha-icon></button>
          ${g.sel === this._sel ? `<div class="open">${this._guestBody(g)}</div>` : ''}</div>`).join('')}</div>`,
      webseiten: () => `<div role="group" aria-label="Filter" class="row">${[['alle', 'Alle', v.webs], ['offline', 'Offline', off], ['online', 'Online', on]].map(([id, label, l]) =>
          `<button type="button" class="filter" data-act="filter:${id}" aria-pressed="${id === this._filter}">${label} ${l.length}</button>`).join('')}</div>
        <div class="list">${(this._filter === 'offline' ? off : this._filter === 'online' ? on : [...off, ...on]).map((w) => {
          const text = `<span style="font-size:14px;font-weight:500">${esc(w.host)}</span><span class="muted s12">${esc(w.path)}</span>`;
          return `<div class="site"><span aria-hidden="true" class="dot" style="background:${w.style.fg}"></span>${w.href ? `<a class="fill" href="${esc(w.href)}" target="_blank" rel="noreferrer">${text}</a>` : `<span class="fill">${text}</span>`}<span class="s13" style="color:${w.style.fg};white-space:nowrap">${esc(w.short)}</span></div>`;
        }).join('')}</div>`,
      speicher: () => v.pools.map((p) => `<section aria-label="${esc(p.name)}" class="box"><div class="row" style="gap:12px;flex-wrap:nowrap;align-items:flex-start">${this._poolIcon(p)}
        <div class="fill"><h3>${esc(p.name)}</h3><span class="muted s12">${esc(p.kind)}</span></div>${this._pill(p.st.label, p.st)}</div>${this._poolBody(p)}</section>`).join(''),
    };
    return `<div class="page m phone">
<header><div><h1>${this._tab === 'start' ? 'HomeLab' : TABS.find(([id]) => id === this._tab)[1]}</h1><span class="muted s13">Stand ${esc(v.now)}</span></div>${v.nodePill}</header>
<main>${views[this._tab]()}</main>
<nav aria-label="Bereiche">${TABS.map(([id, label, icon]) => `<button type="button" data-act="tab:${id}"${id === this._tab ? ' aria-current="page"' : ''}><ha-icon icon="${icon}"></ha-icon>${label}</button>`).join('')}</nav></div>`;
  }

  _render() {
    const c = this._config;
    this._open ??= new Set();
    const price = c.price ?? 0.32;
    const alerts = []; // [Titel, Detail, Ziel (_sel), Webmonitor?]
    const webs = [];
    let webUp = 0, webAll = 0, ctUp = 0, ctAll = 0, vmUp = 0, svc = 0, dockerHosts = 0;
    const countWeb = (w, who, sel, path) => { webAll++; webs.push({ ...w, path }); if (w.up) webUp++; else if (w.known) alerts.push([w.host, w.label + (who ? ' (' + who + ')' : ''), sel, true]); };

    // Node
    const nd = c.node;
    const nodeUp = this._on(nd.status);
    const watt = this._n(nd.power);
    const load = this._n(nd.load);
    const ramUsed = this._n(nd.ram_used), ramFree = this._n(nd.ram_free);
    const ramUnit = this._s(nd.ram_used)?.attributes.unit_of_measurement ?? '';
    const hostBars = [
      this._bar('CPU', nd.cpu, load !== null ? 'Load ' + de(load, 2) : ''),
      this._bar('RAM', nd.ram, ramUsed !== null && ramFree !== null ? de(ramUsed, 1) + ' von ' + de(ramUsed + ramFree, 1) + ' ' + ramUnit : ''),
      this._bar('Root-Disk', nd.disk, 'IO-Delay ' + (this._n(nd.io) !== null ? de(this._n(nd.io), 1) + ' %' : '–')),
    ];
    if (!nodeUp) alerts.push([nd.name, 'Node offline', 'node']);
    if ((this._n(nd.failed) ?? 0) > 0) alerts.push([nd.name, this._n(nd.failed) + ' fehlgeschlagene Aufgaben', 'node']);
    const nodeWeb = (nd.web ?? []).map((m) => this._mon(m));
    nodeWeb.forEach((w) => countWeb(w, nd.name, 'node', nd.name));
    const uptimeDays = this._days(nd.start);

    // Speicher
    const pools = (c.pools ?? []).map((p, i) => {
      const sel = 'p' + i;
      const bar = this._bar('', p.pct);
      let st;
      if (p.health) { const h = this._s(p.health)?.state ?? '–'; st = { label: '● ' + h.toUpperCase(), ...(h.toUpperCase() === 'ONLINE' ? OK : BAD) }; }
      else { const a = this._on(p.active); st = { label: a ? '● Aktiv' : '○ Inaktiv', ...(a ? OK : BAD) }; }
      if (st.fg === BAD.fg) alerts.push([p.name, st.label.slice(2), sel]);
      if (bar.p >= 80) alerts.push([p.name, 'zu ' + bar.p + ' % belegt', sel]);
      const used = p.used ? this._withUnit(p.used) + ' von ' + this._withUnit(p.total) : '';
      return { ...p, sel, bar, st, used };
    });

    // Gaeste
    const guests = c.guests.map((g, i) => {
      const sel = 'g' + i;
      const up = this._on(g.status);
      if (up) vmUp++; else alerts.push([g.name, 'gestoppt', sel]);
      if (g.docker) dockerHosts++;
      const bars = [this._bar('CPU', g.cpu), this._bar('RAM', g.ram), this._bar('Disk', g.disk)];
      if (bars[2].p >= 80) alerts.push([g.name, 'Speicher zu ' + bars[2].p + ' % belegt', sel]);
      let n = 0;
      const ctCount = (name, s) => { ctAll++; if (s.up) ctUp++; else if (s.known) alerts.push([name, 'Container ' + this._ct(s).label, sel]); };
      const items = g.items.map((it) => {
        if (it.kind === 'group') {
          const kids = it.children.map((ch) => { const s = this._mon(ch); ctCount(ch.name, s); return { name: ch.name, up: s.up, known: s.known, st: this._ct(s) }; });
          const k = kids.filter((x) => x.up).length;
          if (k === kids.length) n++;
          const web = it.web ? this._mon(it.web) : null;
          if (web) countWeb(web, it.name, sel, g.name + ' › ' + it.name);
          const st = k === kids.length ? { label: 'läuft', ...OK } : !kids.some((x) => x.known) ? { label: 'Keine Daten', ...OFF }
            : k === 0 ? { label: 'gestoppt', ...BAD } : { label: k + ' von ' + kids.length + ' laufen', ...WARN };
          return { kind: 'group', name: it.name, key: g.name + '/' + it.name, st, web, kids };
        }
        const s = this._mon({ status: it.status });
        if (it.kind === 'container') ctCount(it.name, s);
        else svc++;
        if (s.up) n++;
        const web = it.web ? this._mon(it.web) : null;
        if (web) countWeb(web, it.name, sel, g.name + ' › ' + it.name);
        return { kind: it.kind, name: it.name, st: this._ct(s), web };
      });
      const days = this._days(g.start);
      return {
        ...g, sel, up, bars, items,
        start: up && days !== null ? (days === 0 ? 'heute' : days + ' Tag' + (days === 1 ? '' : 'e')) : '–',
        summary: g.docker ? 'Docker Engine · ' + n + ' von ' + items.length + ' aktiv' : 'Dienste direkt im ' + (g.lxc ? 'LXC' : 'Gast') + ', ohne Docker · ' + n + ' von ' + items.length + ' aktiv',
      };
    });

    const kwhMonth = this._energy?.month ?? null, kwhDay = this._energy?.day ?? null;
    const now = new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    const wattText = watt !== null ? de(watt, 0) + ' W' : '–';
    const hostBarsHtml = `${hostBars.map((b) => this._barHtml(b)).join('')}
      <div class="col" style="gap:2px"><span class="muted s12">Strom gesamt</span><span style="font-weight:600;color:#F5C451">${wattText}</span><span class="muted s12">${kwhDay !== null ? eur(kwhDay * price) + ' heute' : ''}</span></div>`;
    const nodePill = this._pill(nodeUp ? '● Online' : '○ Offline', nodeUp ? OK : BAD);

    const layout = this._drawn = this._layout();
    this._alerts = alerts;
    const v = {
      nd, now, alerts, webs, pools, guests, nodeWeb, nodePill, watt: wattText, hostBars: hostBarsHtml,
      hostInfo: `Proxmox VE ${esc(this._s(nd.version)?.state ?? '–')} · <span class="mono ip">${esc(nd.ip)}</span>`,
      kpis: [
        ['Webseiten', webUp + ' / ' + webAll, webAll - webUp + ' nicht erreichbar', null, webAll - webUp ? '#FF8A8A' : null],
        ['Docker-Container', ctUp + ' / ' + ctAll, 'auf ' + dockerHosts + ' Docker-VMs · ' + svc + ' weitere Dienste'],
        ['VMs & LXC', vmUp + ' / ' + guests.length, uptimeDays !== null ? 'Host online seit ' + uptimeDays + ' Tagen' : 'Host-Laufzeit unbekannt'],
        ['Leistung jetzt', wattText, kwhDay !== null ? eur(kwhDay * price) + ' heute' : 'gemessen an der Steckdose', '#F5C451'],
        ['Kosten Monat', kwhMonth !== null ? eur(kwhMonth * price) : '–', (kwhMonth !== null ? de(kwhMonth, 1) + ' kWh · ' : '') + de(price, 2) + ' €/kWh'],
      ],
    };
    const focused = this.shadowRoot.activeElement?.dataset.act;

    this.shadowRoot.innerHTML = `<style>${CSS}</style>` + (layout === 'phone' ? this._phoneHtml(v) : layout === 'tablet' ? this._tabletHtml(v) : `<div class="page"><div class="wrap">
<header>
  <div class="col" style="gap:4px"><h1>HomeLab</h1><p class="muted">Topologie, Erreichbarkeit, Auslastung und Stromkosten · Stand ${esc(now)}</p></div>
  <nav aria-label="Netzwerkpfad" class="row muted s13"><span class="chip">Internet</span><span aria-hidden="true">→</span>
    <span class="chip">${esc(nd.name)} <span class="mono" style="color:#E6EAF0">${esc(nd.ip)}</span></span></nav>
</header>
<section aria-label="Übersicht" class="kpis">
  <div class="kpi"><span class="muted s13">Webseiten erreichbar</span><b>${webUp} / ${webAll}</b><span class="s13" style="color:${webAll - webUp ? '#FF8A8A' : '#9AA4B2'}">${webAll - webUp} nicht erreichbar</span></div>
  <div class="kpi"><span class="muted s13">Docker-Container aktiv</span><b>${ctUp} / ${ctAll}</b><span class="muted s13">auf ${dockerHosts} Docker-VMs · ${svc} weitere Dienste</span></div>
  <div class="kpi"><span class="muted s13">VMs &amp; LXC aktiv</span><b>${vmUp} / ${guests.length}</b><span class="muted s13">${uptimeDays !== null ? 'Host online seit ' + uptimeDays + ' Tagen' : 'Host-Laufzeit unbekannt'}</span></div>
  <div class="kpi"><span class="muted s13">Leistung jetzt</span><b style="color:#F5C451">${wattText}</b><span class="muted s13">gemessen an der Steckdose</span></div>
  <div class="kpi"><span class="muted s13">Stromkosten Monat</span><b>${kwhMonth !== null ? eur(kwhMonth * price) : '–'}</b><span class="muted s13">${kwhMonth !== null ? de(kwhMonth, 1) + ' kWh · ' : ''}${kwhDay !== null ? eur(kwhDay * price) + ' heute · ' : ''}${de(price, 2)} €/kWh</span></div>
</section>
${alerts.length ? `<section aria-label="Probleme" class="alerts"><span style="font-weight:600;color:#FFB4B4">Aufmerksamkeit nötig</span>
  ${alerts.map(([t, d]) => `<span>${esc(t)} <span style="color:#C9A3A6">· ${esc(d)}</span></span>`).join('')}</section>` : ''}
<section aria-label="Topologie" class="topo">
  <div class="row" style="justify-content:space-between;gap:18px;align-items:flex-start">
    <div class="row" style="gap:14px;flex-wrap:nowrap"><div class="icon"><ha-icon icon="mdi:server"></ha-icon></div>
      <div class="col"><div class="row" style="gap:10px"><h2>${esc(nd.name)}</h2>${nodePill}</div>
        <span class="muted s13">Host · Proxmox VE ${esc(this._s(nd.version)?.state ?? '–')} · <span class="mono" style="color:#E6EAF0">${esc(nd.ip)}</span></span></div></div>
    <div class="bars">${hostBarsHtml}</div>
  </div>
  ${nodeWeb.map((w) => this._webHtml(w)).join('')}
  <div class="divider"><span>Speicher</span><span class="line"></span></div>
  <div class="grid2">${pools.map((p) => `<article>
    <div class="head"><div class="row" style="gap:12px;flex-wrap:nowrap"><div class="icon sm"><ha-icon icon="${p.health ? 'mdi:database' : 'mdi:harddisk'}"></ha-icon></div>
      <div class="col"><h3>${esc(p.name)}</h3><span class="muted s12">${esc(p.kind)}</span></div></div>${this._pill(p.st.label, p.st)}</div>
    <div class="inner"><div class="row s12" style="justify-content:space-between"><span class="muted">Belegt${p.used ? ' · ' + esc(p.used) : ''}</span><span>${esc(p.bar.pct)}</span></div>
      <div class="track"><div style="width:${p.bar.w};background:${p.bar.color}"></div></div></div></article>`).join('')}</div>
  <div class="divider"><span>VMs &amp; LXC-Container</span><span class="line"></span></div>
  <div class="grid2">${guests.map((g) => `<article>
    <div class="head"><div class="row" style="gap:12px;flex-wrap:nowrap"><div class="icon sm"><ha-icon icon="${g.lxc ? 'mdi:package-variant' : 'mdi:monitor'}"></ha-icon></div>
      <div class="col"><h3>${esc(g.name)}</h3><span class="muted s12">${g.lxc ? 'LXC' : 'VM'} ${esc(g.vmid)} · <span class="mono" style="color:#E6EAF0">${esc(g.ip)}</span></span></div></div>
      ${this._pill(g.up ? '● Läuft' : '○ Gestoppt', g.up ? OK : OFF)}</div>
    ${this._guestBars(g)}
    ${g.items.length ? `<div class="col" style="gap:8px"><div class="row muted s12"><ha-icon icon="${g.docker ? 'mdi:docker' : 'mdi:cog-outline'}" style="--mdc-icon-size:16px"></ha-icon><span>${esc(g.summary)}</span></div>
      <div class="tree">${g.items.map((it) => this._itemHtml(it)).join('')}</div></div>` : ''}
  </article>`).join('')}</div>
</section>
<footer><span><span style="color:#5BE3A2">●</span> Läuft / erreichbar</span><span><span style="color:#FF8A8A">●</span> Gestoppt / nicht erreichbar</span>
  <span><span style="color:#F5B544">▬</span> Auslastung ab 80 %</span><span>Leistung und Verbrauch an der Steckdose gemessen; Kosten aus dem Zählerstand seit Monats- bzw. Tagesbeginn.</span></footer>
</div></div>`);
    if (focused) this.shadowRoot.querySelector(`[data-act="${focused}"]`)?.focus({ preventScroll: true });
    this.shadowRoot.querySelectorAll?.('details').forEach((d) => d.addEventListener('toggle', () => (d.open ? this._open.add(d.dataset.key) : this._open.delete(d.dataset.key))));
  }
}

customElements.define('homelab-card', HomelabCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'homelab-card', name: 'HomeLab', description: 'Proxmox, Kuma und Strom im HomeLab-Design' });
