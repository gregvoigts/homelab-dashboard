// homelab-card: Proxmox, Uptime Kuma and power usage in one Lovelace card.
// All entity IDs come from the card config (see README.md).
const OK = { fg: '#5BE3A2', bg: 'rgba(61,214,140,.14)' };
const BAD = { fg: '#FF8A8A', bg: 'rgba(255,107,107,.14)' };
const WARN = { fg: '#F5C451', bg: 'rgba(245,181,68,.14)' };
const OFF = { fg: '#B9C3D0', bg: 'rgba(185,195,208,.12)' };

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
@media (max-width:600px){.vmbars{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;

class HomelabCard extends HTMLElement {
  setConfig(config) {
    if (!config.node || !Array.isArray(config.guests)) throw new Error('homelab-card: config needs node and guests (see README)');
    this._config = config;
    this._ids = null;
    if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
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
    return { up: st === 'up', known: st in { up: 1, down: 1, pending: 1, maintenance: 1 }, label, style, href, host: href ? href.replace(/^https?:\/\//, '').replace(/\/.*$/, '') : m.name };
  }

  // Container-Status: Kuma meldet einen gestoppten Container als down
  _ct(s) { return s.up ? { label: 'läuft', ...OK } : s.known ? { label: s.label === 'Nicht erreichbar' ? 'gestoppt' : s.label, ...s.style } : { label: s.label, ...OFF }; }

  // ---------- Bausteine ----------
  _barHtml(b, sub = true) {
    return `<div class="bar"><div class="row s12" style="justify-content:space-between"><span class="muted">${esc(b.label)}</span><span>${esc(b.pct)}</span></div>
      <div class="track"><div style="width:${b.w};background:${b.color}"></div></div>${sub && b.sub ? `<span class="muted s12">${esc(b.sub)}</span>` : ''}</div>`;
  }
  _pill(label, s) { return `<span class="pill" style="background:${s.bg};color:${s.fg}">${esc(label)}</span>`; }
  _webHtml(w) {
    const link = w.href ? `<a href="${esc(w.href)}" target="_blank" rel="noreferrer">${esc(w.host)}</a>` : `<span>${esc(w.host)}</span>`;
    return `<div class="web"><ha-icon icon="mdi:web"></ha-icon>${link}<span class="grow"></span>${this._pill(w.label, w.style)}</div>`;
  }

  // Hauptdienst (aufklappbar): Domain + Ping vom Webmonitor, Status = Zusammenfassung der Container
  _groupHtml(it) {
    return `<details class="ct" data-key="${esc(it.key)}"${this._open.has(it.key) ? ' open' : ''}>
      <summary class="col" style="gap:6px"><div class="row" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${it.st.fg}"></span><span style="font-weight:600">${esc(it.name)}</span>
        <span class="grow"></span><span class="s12" style="color:${it.st.fg};min-width:64px;text-align:right">${esc(it.st.label)}</span><ha-icon class="chev" icon="mdi:chevron-down"></ha-icon></div>
        ${it.web ? this._webHtml(it.web) : ''}</summary>
      <div class="kids">${it.kids.map((k) => `<div class="row s13" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${k.st.fg}"></span>
        <span class="mono s12">${esc(k.name)}</span><span class="grow"></span><span class="s12" style="color:${k.st.fg}">${esc(k.st.label)}</span></div>`).join('')}</div></details>`;
  }

  _render() {
    const c = this._config;
    this._open ??= new Set();
    const price = c.price ?? 0.32;
    const alerts = [];
    let webUp = 0, webAll = 0, ctUp = 0, ctAll = 0, vmUp = 0, svc = 0, dockerHosts = 0;
    const countWeb = (w, who) => { webAll++; if (w.up) webUp++; else if (w.known) alerts.push([w.host, w.label + (who ? ' (' + who + ')' : '')]); };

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
    if (!nodeUp) alerts.push([nd.name, 'Node offline']);
    if ((this._n(nd.failed) ?? 0) > 0) alerts.push([nd.name, this._n(nd.failed) + ' fehlgeschlagene Aufgaben']);
    const nodeWeb = (nd.web ?? []).map((m) => this._mon(m));
    nodeWeb.forEach((w) => countWeb(w, nd.name));
    const uptimeDays = this._days(nd.start);

    // Speicher
    const pools = (c.pools ?? []).map((p) => {
      const bar = this._bar('', p.pct);
      let st;
      if (p.health) { const h = this._s(p.health)?.state ?? '–'; st = { label: '● ' + h.toUpperCase(), ...(h.toUpperCase() === 'ONLINE' ? OK : BAD) }; }
      else { const a = this._on(p.active); st = { label: a ? '● Aktiv' : '○ Inaktiv', ...(a ? OK : BAD) }; }
      if (st.fg === BAD.fg) alerts.push([p.name, st.label.slice(2)]);
      if (bar.p >= 80) alerts.push([p.name, 'zu ' + bar.p + ' % belegt']);
      const used = p.used ? this._withUnit(p.used) + ' von ' + this._withUnit(p.total) : '';
      return { ...p, bar, st, used };
    });

    // Gaeste
    const guests = c.guests.map((g) => {
      const up = this._on(g.status);
      if (up) vmUp++; else alerts.push([g.name, 'gestoppt']);
      if (g.docker) dockerHosts++;
      const bars = [this._bar('CPU', g.cpu), this._bar('RAM', g.ram), this._bar('Disk', g.disk)];
      if (bars[2].p >= 80) alerts.push([g.name, 'Speicher zu ' + bars[2].p + ' % belegt']);
      let n = 0;
      const ctCount = (name, s) => { ctAll++; if (s.up) ctUp++; else if (s.known) alerts.push([name, 'Container ' + this._ct(s).label]); };
      const items = g.items.map((it) => {
        if (it.kind === 'group') {
          const kids = it.children.map((ch) => { const s = this._mon(ch); ctCount(ch.name, s); return { name: ch.name, up: s.up, known: s.known, st: this._ct(s) }; });
          const k = kids.filter((x) => x.up).length;
          if (k === kids.length) n++;
          const web = it.web ? this._mon(it.web) : null;
          if (web) countWeb(web, it.name);
          const st = k === kids.length ? { label: 'läuft', ...OK } : !kids.some((x) => x.known) ? { label: 'Keine Daten', ...OFF }
            : k === 0 ? { label: 'gestoppt', ...BAD } : { label: k + ' von ' + kids.length + ' laufen', ...WARN };
          return { kind: 'group', name: it.name, key: g.name + '/' + it.name, st, web, kids };
        }
        const s = this._mon({ status: it.status });
        if (it.kind === 'container') ctCount(it.name, s);
        else svc++;
        if (s.up) n++;
        const web = it.web ? this._mon(it.web) : null;
        if (web) countWeb(web, it.name);
        return { kind: it.kind, name: it.name, st: this._ct(s), web };
      });
      const days = this._days(g.start);
      return {
        ...g, up, bars, items,
        start: up && days !== null ? (days === 0 ? 'heute' : days + ' Tag' + (days === 1 ? '' : 'e')) : '–',
        summary: g.docker ? 'Docker Engine · ' + n + ' von ' + items.length + ' aktiv' : 'Dienste direkt im ' + (g.lxc ? 'LXC' : 'Gast') + ', ohne Docker · ' + n + ' von ' + items.length + ' aktiv',
      };
    });

    const kwhMonth = this._energy?.month ?? null, kwhDay = this._energy?.day ?? null;
    const now = new Date().toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

    this.shadowRoot.innerHTML = `<style>${CSS}</style><div class="page"><div class="wrap">
<header>
  <div class="col" style="gap:4px"><h1>HomeLab</h1><p class="muted">Topologie, Erreichbarkeit, Auslastung und Stromkosten · Stand ${esc(now)}</p></div>
  <nav aria-label="Netzwerkpfad" class="row muted s13"><span class="chip">Internet</span><span aria-hidden="true">→</span>
    <span class="chip">${esc(nd.name)} <span class="mono" style="color:#E6EAF0">${esc(nd.ip)}</span></span></nav>
</header>
<section aria-label="Übersicht" class="kpis">
  <div class="kpi"><span class="muted s13">Webseiten erreichbar</span><b>${webUp} / ${webAll}</b><span class="s13" style="color:${webAll - webUp ? '#FF8A8A' : '#9AA4B2'}">${webAll - webUp} nicht erreichbar</span></div>
  <div class="kpi"><span class="muted s13">Docker-Container aktiv</span><b>${ctUp} / ${ctAll}</b><span class="muted s13">auf ${dockerHosts} Docker-VMs · ${svc} weitere Dienste</span></div>
  <div class="kpi"><span class="muted s13">VMs &amp; LXC aktiv</span><b>${vmUp} / ${guests.length}</b><span class="muted s13">${uptimeDays !== null ? 'Host online seit ' + uptimeDays + ' Tagen' : 'Host-Laufzeit unbekannt'}</span></div>
  <div class="kpi"><span class="muted s13">Leistung jetzt</span><b style="color:#F5C451">${watt !== null ? de(watt, 0) + ' W' : '–'}</b><span class="muted s13">gemessen an der Steckdose</span></div>
  <div class="kpi"><span class="muted s13">Stromkosten Monat</span><b>${kwhMonth !== null ? eur(kwhMonth * price) : '–'}</b><span class="muted s13">${kwhMonth !== null ? de(kwhMonth, 1) + ' kWh · ' : ''}${kwhDay !== null ? eur(kwhDay * price) + ' heute · ' : ''}${de(price, 2)} €/kWh</span></div>
</section>
${alerts.length ? `<section aria-label="Probleme" class="alerts"><span style="font-weight:600;color:#FFB4B4">Aufmerksamkeit nötig</span>
  ${alerts.map(([t, d]) => `<span>${esc(t)} <span style="color:#C9A3A6">· ${esc(d)}</span></span>`).join('')}</section>` : ''}
<section aria-label="Topologie" class="topo">
  <div class="row" style="justify-content:space-between;gap:18px;align-items:flex-start">
    <div class="row" style="gap:14px;flex-wrap:nowrap"><div class="icon"><ha-icon icon="mdi:server"></ha-icon></div>
      <div class="col"><div class="row" style="gap:10px"><h2>${esc(nd.name)}</h2>${this._pill(nodeUp ? '● Online' : '○ Offline', nodeUp ? OK : BAD)}</div>
        <span class="muted s13">Host · Proxmox VE ${esc(this._s(nd.version)?.state ?? '–')} · <span class="mono" style="color:#E6EAF0">${esc(nd.ip)}</span></span></div></div>
    <div class="bars">${hostBars.map((b) => this._barHtml(b)).join('')}
      <div class="col" style="gap:2px"><span class="muted s12">Strom gesamt</span><span style="font-weight:600;color:#F5C451">${watt !== null ? de(watt, 0) + ' W' : '–'}</span><span class="muted s12">${kwhDay !== null ? eur(kwhDay * price) + ' heute' : ''}</span></div></div>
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
    <div class="vmbars">${g.bars.map((b) => this._barHtml(b, false)).join('')}
      <div class="col" style="gap:2px"><span class="muted s12">Laufzeit</span><span class="s13" style="font-weight:600">${esc(g.start)}</span></div></div>
    ${g.items.length ? `<div class="col" style="gap:8px"><div class="row muted s12"><ha-icon icon="${g.docker ? 'mdi:docker' : 'mdi:cog-outline'}" style="--mdc-icon-size:16px"></ha-icon><span>${esc(g.summary)}</span></div>
      <div class="tree">${g.items.map((it) => it.kind === 'group' ? this._groupHtml(it) : `<div class="ct">
        <div class="row" style="gap:6px 10px"><span aria-hidden="true" class="dot" style="background:${it.st.fg}"></span><span style="font-weight:600">${esc(it.name)}</span>
          <span class="grow"></span><span class="s12" style="color:${it.st.fg};min-width:64px;text-align:right">${esc(it.st.label)}</span></div>
        ${it.web && (it.kind === 'container' || it.web.href) ? this._webHtml(it.web) : ''}
        ${!it.web ? '<span class="muted s12" style="padding-left:18px">kein Web-Endpunkt</span>' : ''}</div>`).join('')}</div></div>` : ''}
  </article>`).join('')}</div>
</section>
<footer><span><span style="color:#5BE3A2">●</span> Läuft / erreichbar</span><span><span style="color:#FF8A8A">●</span> Gestoppt / nicht erreichbar</span>
  <span><span style="color:#F5B544">▬</span> Auslastung ab 80 %</span><span>Leistung und Verbrauch an der Steckdose gemessen; Kosten aus dem Zählerstand seit Monats- bzw. Tagesbeginn.</span></footer>
</div></div>`;
    this.shadowRoot.querySelectorAll?.('details').forEach((d) => d.addEventListener('toggle', () => (d.open ? this._open.add(d.dataset.key) : this._open.delete(d.dataset.key))));
  }
}

customElements.define('homelab-card', HomelabCard);
window.customCards = window.customCards || [];
window.customCards.push({ type: 'homelab-card', name: 'HomeLab', description: 'Proxmox, Kuma und Strom im HomeLab-Design' });
