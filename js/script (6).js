/* =========================================================
   AuctionHub – script.js
   Frontend-only: all data (users, auctions, bids) lives in
   JavaScript arrays/objects and is saved to localStorage.
   ========================================================= */
(() => {
  'use strict';

  /* ---------------------------------------------------------
     1. Helpers
  --------------------------------------------------------- */
  const KEY = 'auctionhub.v1';
  const HOUR = 3600e3, DAY = 24 * HOUR;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rand = n => Math.floor(Math.random() * n);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
  const fmtDate = ts => new Date(ts).toLocaleString('en-IN',
    { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  const fmtLeft = ms => {
    const s = Math.max(0, Math.floor(ms / 1000));
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600),
          m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (d > 0) return `${d}d ${h}h ${m}m`;
    if (h > 0) return `${h}h ${m}m ${sec}s`;
    return `${m}m ${sec}s`;
  };

  /* ---------------------------------------------------------
     2. Data store (arrays/objects) + seed data
  --------------------------------------------------------- */
  const STATUS_ICON = { Active: '🟢', Upcoming: '🟡', Closed: '🔴', Sold: '✅', Cancelled: '❌' };
  const BID_ICON = { Placed: '📝', Winning: '🏆', Outbid: '📉', Won: '✅', Lost: '❌' };

  function seedState() {
    const now = Date.now();
    const users = [
      { id: 1, name: 'Demo User', email: 'demo@auctionhub.com', password: 'demo123', joined: now - 40 * DAY },
      { id: 2, name: 'Priya Nair', email: 'priya@example.com', password: 'x', joined: now - 35 * DAY, bot: true },
      { id: 3, name: 'Arjun Mehta', email: 'arjun@example.com', password: 'x', joined: now - 28 * DAY, bot: true },
      { id: 4, name: 'Kavya Iyer', email: 'kavya@example.com', password: 'x', joined: now - 20 * DAY, bot: true },
      { id: 5, name: 'Rahul Sharma', email: 'rahul@example.com', password: 'x', joined: now - 12 * DAY, bot: true }
    ];
    const categories = [
      { id: 1, name: 'Art & Collectibles', icon: '🖼️' },
      { id: 2, name: 'Electronics', icon: '📱' },
      { id: 3, name: 'Antiques', icon: '🏺' },
      { id: 4, name: 'Vehicles', icon: '🚗' },
      { id: 5, name: 'Jewelry', icon: '💎' },
      { id: 6, name: 'Real Estate', icon: '🏠' }
    ];
    // t=title c=category e=emoji p=start price i=increment s=start (hrs from now) en=end (hrs from now)
    // sel=seller last=forced top bidder n=bid count x=cancelled paid=already paid
    const defs = [
      { t: 'Vintage Film Camera (1960s)', c: 3, e: '📷', p: 4500, i: 250, s: -48, en: 5, sel: 2, d: 'Fully working rangefinder camera with leather case, 50mm f/1.8 lens and original strap. Light wear, glass is clean.' },
      { t: 'Abstract Canvas – "Monsoon Dreams"', c: 1, e: '🖼️', p: 12000, i: 500, s: -30, en: 26, sel: 3, d: 'Hand-painted acrylic on canvas, 90×60 cm. Signed by the artist and comes framed with a certificate of authenticity.' },
      { t: 'Gaming Laptop 15" RTX', c: 2, e: '💻', p: 38000, i: 1000, s: -20, en: 50, sel: 4, d: '16GB RAM, 1TB SSD, RTX graphics and a 144Hz display. 8 months old, with box and charger. Warranty remaining.' },
      { t: '1998 Royal Enfield Bullet 350', c: 4, e: '🏍️', p: 85000, i: 2500, s: -70, en: 90, sel: 5, d: 'Well-maintained single-owner bike, 32,000 km, fresh service and all papers clear. Test ride possible for serious bidders.' },
      { t: 'Diamond Solitaire Ring (18K)', c: 5, e: '💎', p: 55000, i: 2000, s: -10, en: 2.5, sel: 2, d: '0.5 ct VS clarity solitaire set in 18K white gold, size 12. Comes with a purity certificate.' },
      { t: 'Antique Brass Telescope', c: 3, e: '🔭', p: 7000, i: 300, s: -5, en: 72, sel: 3, d: 'Hand-polished brass telescope on a wooden tripod, early 1900s. Optics are clear and focusing is smooth.' },
      { t: 'Smartwatch Pro (Sealed)', c: 2, e: '⌚', p: 9000, i: 400, s: 6, en: 72, sel: 4, d: 'Brand-new sealed pack with GPS, AMOLED display and 7-day battery. Invoice included.' },
      { t: '2 BHK Apartment – Chennai (OMR)', c: 6, e: '🏠', p: 2500000, i: 50000, s: 20, en: 140, sel: 5, d: '1,050 sq.ft. semi-furnished apartment on the 4th floor with covered parking and clear title. Registration support provided.' },
      { t: 'Signed Cricket Bat', c: 1, e: '🏏', p: 15000, i: 500, s: -100, en: -4, sel: 2, last: 1, n: 5, d: 'English willow bat signed by a winning squad. Includes an authenticity letter.' },
      { t: 'Sterling Silver Tea Set', c: 3, e: '🫖', p: 6000, i: 200, s: -90, en: -10, sel: 1, last: 3, n: 4, paid: true, d: 'Five-piece 925 silver tea set with tray, hallmark visible on every piece. A lovely gift.' },
      { t: 'Retro Gramophone', c: 3, e: '📻', p: 3000, i: 150, s: -120, en: -30, sel: 4, n: 0, d: 'Wind-up gramophone with horn in working condition. Includes 10 vintage records.' },
      { t: 'Mountain Bike 21-Speed', c: 4, e: '🚲', p: 14000, i: 500, s: -8, en: 40, sel: 1, d: 'Aluminium frame, front suspension and disc brakes. Barely used, ideal for trails.' },
      { t: 'Damaged Phone Lot (Parts)', c: 2, e: '📱', p: 2000, i: 100, s: -24, en: 20, sel: 5, x: true, n: 0, d: 'Lot of five phones sold for spare parts. Listing withdrawn by the seller.' }
    ];

    const st = { users, categories, auctions: [], bids: [], autobids: [], watch: [], session: null,
                 seq: { auction: defs.length + 1, bid: 1, user: 6, cat: 7 } };

    defs.forEach((d, idx) => {
      const a = {
        id: idx + 1, title: d.t, categoryId: d.c, emoji: d.e, description: d.d, image: '',
        startPrice: d.p, increment: d.i, startTime: now + d.s * HOUR, endTime: now + d.en * HOUR,
        sellerId: d.sel, status: 'Upcoming', winnerId: null, finalPrice: null,
        paid: !!d.paid, shipped: false, delivered: false, created: now + Math.min(d.s, 0) * HOUR - 2 * HOUR
      };
      st.auctions.push(a);
      if (d.x) { a.status = 'Cancelled'; return; }
      if (d.s >= 0) return;                       // upcoming → no bids yet
      const pool = users.filter(u => u.id !== d.sel).map(u => u.id);
      const count = d.n ?? (3 + rand(4));
      const end = Math.min(now, a.endTime);
      let price = a.startPrice, prev = null;
      for (let k = 0; k < count; k++) {
        const exclude = [prev];
        if (d.last && k === count - 2) exclude.push(d.last);
        let who = (d.last && k === count - 1) ? d.last : null;
        if (!who) { const opts = pool.filter(id => !exclude.includes(id)); who = opts[rand(opts.length)]; }
        const amount = k === 0 ? a.startPrice : price + a.increment * (1 + rand(2));
        st.bids.push({ id: st.seq.bid++, auctionId: a.id, userId: who, amount,
                       time: a.startTime + (end - a.startTime) * ((k + 1) / (count + 1)) * 0.95, auto: false });
        price = amount; prev = who;
      }
    });
    return st;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) { const s = JSON.parse(raw); if (s && s.auctions && s.users) return s; }
    } catch (e) { /* ignore corrupted storage */ }
    return seedState();
  }
  let state = load();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('Storage is full – try a smaller image.', 'error'); }
  }

  /* ---------------------------------------------------------
     3. Data helpers
  --------------------------------------------------------- */
  const me = () => state.users.find(u => u.id === state.session) || null;
  const getUser = id => state.users.find(u => u.id === id);
  const userName = id => (getUser(id) || { name: 'Unknown' }).name;
  const whoLabel = id => id === state.session ? 'You' : userName(id);
  const getAuction = id => state.auctions.find(a => a.id === id);
  const getCat = id => state.categories.find(c => c.id === id) || { name: 'Uncategorised', icon: '📦' };
  const bidsFor = id => state.bids.filter(b => b.auctionId === id);
  const topBid = id => bidsFor(id).reduce((m, b) => (!m || b.amount > m.amount) ? b : m, null);
  const currentPrice = a => { const t = topBid(a.id); return t ? t.amount : a.startPrice; };
  const minNext = a => { const t = topBid(a.id); return t ? t.amount + a.increment : a.startPrice; };
  const isWatching = aid => state.watch.includes(`${state.session}:${aid}`);

  function computeStatus(a) {
    if (a.status === 'Cancelled') return 'Cancelled';
    const now = Date.now();
    if (now < a.startTime) return 'Upcoming';
    if (now < a.endTime) return 'Active';
    return bidsFor(a.id).length ? 'Sold' : 'Closed';
  }
  function refreshStatuses() {
    const changed = [];
    state.auctions.forEach(a => {
      const next = computeStatus(a);
      if (next !== a.status) { a.status = next; changed.push(a); }
      if (a.status === 'Sold' && !a.winnerId) {          // declare winner
        const t = topBid(a.id);
        a.winnerId = t.userId; a.finalPrice = t.amount;
      }
    });
    if (changed.length) save();
    return changed;
  }

  /* ---------------------------------------------------------
     4. Bidding engine (manual bids + auto-bid)
  --------------------------------------------------------- */
  function placeBid(aid, uid, amount, auto = false) {
    const a = getAuction(aid);
    if (!a) return { ok: false, msg: 'Auction not found.' };
    if (a.status !== 'Active') return { ok: false, msg: 'This auction is not open for bidding.' };
    if (a.sellerId === uid) return { ok: false, msg: 'You cannot bid on your own item.' };
    const top = topBid(aid);
    if (top && top.userId === uid) return { ok: false, msg: 'You are already the highest bidder.' };
    if (!(amount >= minNext(a))) return { ok: false, msg: `Minimum bid is ${money(minNext(a))}.` };
    state.bids.push({ id: state.seq.bid++, auctionId: aid, userId: uid, amount: Math.round(amount), time: Date.now(), auto });
    runAutoBids(aid);
    save();
    return { ok: true };
  }

  // Auto-bidders keep outbidding each other (one increment at a time) until a max is reached
  function runAutoBids(aid) {
    const a = getAuction(aid);
    for (let i = 0; i < 300; i++) {
      const top = topBid(aid), need = minNext(a);
      const cands = state.autobids
        .filter(x => x.auctionId === aid && x.userId !== a.sellerId && (!top || x.userId !== top.userId) && x.max >= need)
        .sort((p, q) => q.max - p.max);
      if (!cands.length) break;
      state.bids.push({ id: state.seq.bid++, auctionId: aid, userId: cands[0].userId, amount: need, time: Date.now(), auto: true });
    }
  }

  function setAutoBid(aid, uid, max) {
    const a = getAuction(aid), top = topBid(aid);
    if (!a || a.status !== 'Active') return { ok: false, msg: 'Auto-bid is only available on active auctions.' };
    if (a.sellerId === uid) return { ok: false, msg: 'You cannot bid on your own item.' };
    const lead = top && top.userId === uid;
    if (lead && max <= top.amount) return { ok: false, msg: 'Max must be higher than your current bid.' };
    if (!lead && max < minNext(a)) return { ok: false, msg: `Max must be at least ${money(minNext(a))}.` };
    const ex = state.autobids.find(x => x.auctionId === aid && x.userId === uid);
    if (ex) ex.max = max; else state.autobids.push({ auctionId: aid, userId: uid, max });
    runAutoBids(aid);
    save();
    return { ok: true };
  }

  function bidStatus(b) {
    const a = getAuction(b.auctionId);
    const mine = bidsFor(a.id).filter(x => x.userId === b.userId);
    const best = mine.reduce((m, x) => x.amount > m.amount ? x : m);
    if (best.id !== b.id) return 'Placed';
    const top = topBid(a.id), lead = top && top.userId === b.userId;
    if (a.status === 'Active' || a.status === 'Upcoming') return lead ? 'Winning' : 'Outbid';
    if (a.status === 'Sold') return lead ? 'Won' : 'Lost';
    return 'Lost';
  }

  /* ---------------------------------------------------------
     5. UI building blocks (toast, modal, badges, media…)
  --------------------------------------------------------- */
  function toast(msg, type = 'success') {
    const el = document.createElement('div');
    el.className = 'toast ' + type;
    el.textContent = msg;
    $('#toasts').appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, 3800);
  }

  let modalOk = null;
  function openModal({ title, body, ok = 'Confirm', onOk }) {
    $('#modalTitle').textContent = title;
    $('#modalBody').innerHTML = body;
    $('#modalOk').textContent = ok;
    modalOk = onOk;
    $('#modal').hidden = false;
    const f = $('#modalBody input, #modalBody select');
    (f || $('#modalOk')).focus();
  }
  const closeModal = () => { $('#modal').hidden = true; modalOk = null; };

  const statusBadge = s => `<span class="badge st-${s.toLowerCase()}">${STATUS_ICON[s]} ${s}</span>`;
  const bidBadge = s => `<span class="badge bs-${s.toLowerCase()}">${BID_ICON[s]} ${s}</span>`;

  function media(a) {
    if (a.image && /^(https?:|data:image\/)/i.test(a.image))
      return `<img src="${esc(a.image)}" alt="${esc(a.title)}" loading="lazy" onerror="this.outerHTML='<div class=&quot;ph ph-${a.id % 5}&quot;><span>${esc(a.emoji)}</span></div>'">`;
    return `<div class="ph ph-${a.id % 5}"><span>${esc(a.emoji)}</span></div>`;
  }
  const countdown = (a, cls = '') =>
    `<strong class="countdown ${cls}" data-start="${a.startTime}" data-end="${a.endTime}" ${a.status === 'Cancelled' ? 'data-off="Cancelled"' : ''}></strong>`;

  function table(headers, rows, opts = {}) {
    if (!rows.length) return `<div class="empty"><span class="big">${opts.icon || '📭'}</span>${opts.empty || 'Nothing to show yet.'}</div>`;
    return `<div class="table-wrap"><table><thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>` +
      `<tbody>${rows.map(r => `<tr>${r.map((c, i) => `<td class="${opts.num && opts.num.includes(i) ? 'num' : ''}">${c}</td>`).join('')}</tr>`).join('')}</tbody>` +
      (opts.foot ? `<tfoot><tr>${opts.foot.map((c, i) => `<td class="${opts.num && opts.num.includes(i) ? 'num' : ''}">${c}</td>`).join('')}</tr></tfoot>` : '') +
      `</table></div>`;
  }

  function requireLogin(msg = 'Please log in to continue.') {
    if (me()) return true;
    pending = location.hash;
    toast(msg, 'info');
    location.hash = '#/login';
    return false;
  }

  /* ---------------------------------------------------------
     6. Router
  --------------------------------------------------------- */
  let current = { name: 'dashboard', arg: null };
  let pending = null;
  const PROTECTED = ['create', 'bids', 'my'];

  function route() {
    const raw = location.hash.replace(/^#\/?/, '') || 'dashboard';
    const [name, arg] = raw.split('/');
    const known = ['dashboard', 'create', 'auctions', 'auction', 'bids', 'settlement', 'categories', 'my', 'reports', 'login'];
    const cur = known.includes(name) ? name : 'dashboard';
    if (PROTECTED.includes(cur) && !me()) { requireLogin(); return; }

    current = { name: cur, arg };
    const pageId = 'page-' + (cur === 'auction' ? 'detail' : cur);
    $$('.page').forEach(p => p.classList.toggle('active', p.id === pageId));
    $$('.sidebar nav a').forEach(a => a.classList.toggle('active',
      a.dataset.nav === (cur === 'auction' ? 'auctions' : cur)));
    document.body.classList.remove('sidebar-open');
    window.scrollTo(0, 0);
    RENDER[cur](arg);
    updateCountdowns();
  }
  function renderCurrent() {
    if (['create', 'login'].includes(current.name)) return;
    RENDER[current.name](current.arg);
    updateCountdowns();
  }

  /* ---------------------------------------------------------
     7. Pages
  --------------------------------------------------------- */

  /* ----- Dashboard ----- */
  function renderDashboard() {
    const A = state.auctions;
    const active = A.filter(a => a.status === 'Active');
    const sold = A.filter(a => a.status === 'Sold');
    const revenue = sold.reduce((s, a) => s + (a.finalPrice || 0), 0);
    const tiles = [
      ['🟢', active.length, 'Active auctions'],
      ['🟡', A.filter(a => a.status === 'Upcoming').length, 'Upcoming'],
      ['💰', state.bids.length, 'Total bids placed'],
      ['✅', sold.length, 'Items sold'],
      ['💵', money(revenue), 'Revenue (sold items)'],
      ['👥', state.users.length, 'Registered users']
    ];
    $('#statsGrid').innerHTML = tiles.map(t =>
      `<div class="stat"><div class="s-ico">${t[0]}</div><div class="s-val">${t[1]}</div><div class="s-lbl">${t[2]}</div></div>`).join('');

    const counts = state.categories.map(c => ({
      c, n: state.bids.filter(b => (getAuction(b.auctionId) || {}).categoryId === c.id).length
    })).sort((x, y) => y.n - x.n);
    const maxN = Math.max(1, ...counts.map(x => x.n));
    $('#catChart').innerHTML = counts.length ? counts.map(x =>
      `<div class="bar-row"><span>${esc(x.c.icon)} ${esc(x.c.name)}</span>
       <div class="bar-track"><div class="bar-fill" style="width:${x.n / maxN * 100}%"></div></div><b>${x.n}</b></div>`).join('')
      : '<p class="muted">No categories yet.</p>';

    const soon = active.slice().sort((a, b) => a.endTime - b.endTime).slice(0, 5);
    $('#endingSoon').innerHTML = soon.length ? soon.map(a =>
      `<li><div class="mini-thumb">${media(a)}</div>
       <div class="mini-info"><a href="#/auction/${a.id}">${esc(a.title)}</a><small>${money(currentPrice(a))}</small></div>
       ${countdown(a)}</li>`).join('') : '<li class="muted">No active auctions right now.</li>';

    const recent = state.bids.slice().sort((a, b) => b.time - a.time).slice(0, 8);
    $('#recentBids').innerHTML = table(['Bidder', 'Item', 'Amount', 'When', 'Type'],
      recent.map(b => {
        const a = getAuction(b.auctionId);
        return [esc(whoLabel(b.userId)), `<a href="#/auction/${a.id}">${esc(a.title)}</a>`, money(b.amount), fmtDate(b.time),
                b.auto ? '<span class="badge auto">🤖 Auto</span>' : 'Manual'];
      }), { num: [2], empty: 'No bids yet.' });
  }

  /* ----- Auction card ----- */
  function auctionCard(a) {
    const n = bidsFor(a.id).length;
    const on = isWatching(a.id);
    return `<article class="a-card">
      <a class="a-media" href="#/auction/${a.id}">${media(a)}${statusBadge(a.status)}</a>
      <button class="watch-btn ${on ? 'on' : ''}" data-action="watch" data-id="${a.id}" aria-label="Toggle watchlist" title="${on ? 'Remove from watchlist' : 'Add to watchlist'}">${on ? '♥' : '♡'}</button>
      <div class="a-body">
        <span class="a-cat">${esc(getCat(a.categoryId).icon)} ${esc(getCat(a.categoryId).name)}</span>
        <h3><a href="#/auction/${a.id}">${esc(a.title)}</a></h3>
        <div class="a-row">
          <div><small>${n ? 'Current bid' : 'Starting price'}</small><strong>${money(currentPrice(a))}</strong></div>
          <div class="a-time"><small>Time left</small>${countdown(a)}</div>
        </div>
        <div class="a-foot">${n} bid${n === 1 ? '' : 's'} · by ${esc(userName(a.sellerId))}</div>
      </div></article>`;
  }

  /* ----- Auction listing (search / filter / sort) ----- */
  function renderListing() {
    const q = $('#fSearch').value.trim().toLowerCase();
    const cat = +$('#fCategory').value || 0, st = $('#fStatus').value;
    const min = +$('#fMin').value || 0, max = +$('#fMax').value || Infinity;
    const soon = $('#fEnding').checked, sort = $('#fSort').value, now = Date.now();

    let list = state.auctions.filter(a => {
      const p = currentPrice(a);
      if (q && !(a.title + ' ' + a.description).toLowerCase().includes(q)) return false;
      if (cat && a.categoryId !== cat) return false;
      if (st === 'all' ? a.status === 'Cancelled' : a.status !== st) return false;
      if (p < min || p > max) return false;
      if (soon && !(a.status === 'Active' && a.endTime - now < DAY)) return false;
      return true;
    });
    const sorters = {
      ending: (a, b) => (b.status === 'Active') - (a.status === 'Active') || a.endTime - b.endTime,
      newest: (a, b) => b.created - a.created,
      low: (a, b) => currentPrice(a) - currentPrice(b),
      high: (a, b) => currentPrice(b) - currentPrice(a),
      popular: (a, b) => bidsFor(b.id).length - bidsFor(a.id).length
    };
    list.sort(sorters[sort]);
    $('#resultCount').textContent = `${list.length} auction${list.length === 1 ? '' : 's'} found`;
    $('#auctionGrid').innerHTML = list.length ? list.map(auctionCard).join('')
      : `<div class="empty" style="grid-column:1/-1"><span class="big">🔍</span>No auctions match your filters.</div>`;
  }

  /* ----- Auction detail ----- */
  function renderDetail(id) {
    const box = $('#detailView');
    const a = getAuction(+id);
    if (!a) {
      box.innerHTML = `<div class="empty"><span class="big">🤷</span><h2>Auction not found</h2><a class="btn primary" href="#/auctions">Browse auctions</a></div>`;
      return;
    }
    const keep = document.activeElement && ['bidAmount', 'autoMax'].includes(document.activeElement.id)
      ? { id: document.activeElement.id, val: document.activeElement.value } : null;

    const u = me(), cat = getCat(a.categoryId), top = topBid(a.id);
    const hist = bidsFor(a.id).sort((x, y) => y.amount - x.amount || y.time - x.time);
    const isSeller = !!u && u.id === a.sellerId;
    const min = minNext(a), n = hist.length;
    const myAuto = u && state.autobids.find(x => x.auctionId === a.id && x.userId === u.id);
    const iLead = u && top && top.userId === u.id;
    const canBid = a.status === 'Active' && !isSeller;

    let panel = '';
    if (canBid && u) {
      panel = `
      <form id="bidForm" class="bid-form" data-id="${a.id}" novalidate>
        <label for="bidAmount">Your bid · minimum <b>${money(min)}</b></label>
        <div class="bid-row"><span class="pre">₹</span>
          <input type="number" id="bidAmount" min="${min}" step="${a.increment}" value="${min}" ${iLead ? 'disabled' : ''}>
          <button class="btn primary" type="submit" ${iLead ? 'disabled' : ''}>🔨 Place Bid</button></div>
        <div class="quick">${[0, 1, 2, 5].map(k =>
          `<button type="button" class="chip" data-action="quick" data-val="${min + a.increment * k}">${k ? '+' + money(a.increment * k) : 'Minimum'}</button>`).join('')}</div>
        <p class="calc" id="calcOut"></p>
      </form>
      ${iLead ? '<div class="notice win">🏆 You are the highest bidder. Sit tight!</div>' : ''}
      <div class="auto-box">
        <h3>🤖 Auto-bid</h3>
        ${myAuto ? `<p class="muted tiny">Active up to <b>${money(myAuto.max)}</b>. We bid one increment at a time for you.
            <button class="btn small danger" data-action="rmauto" data-id="${a.id}">Remove</button></p>` : '<p class="muted tiny">Set a maximum and we will outbid others one increment at a time.</p>'}
        <form id="autoForm" class="bid-row" data-id="${a.id}" novalidate>
          <span class="pre">₹</span><input type="number" id="autoMax" min="${min}" placeholder="Maximum amount" value="${myAuto ? myAuto.max : ''}">
          <button class="btn ghost" type="submit">Set</button></form>
      </div>`;
    } else if (canBid && !u) {
      panel = `<div class="notice">🔐 <a href="#/login">Log in</a> to place a bid.</div>`;
    } else if (isSeller && ['Active', 'Upcoming'].includes(a.status)) {
      panel = `<div class="notice">This is your listing.</div>` +
        (n === 0 ? `<p><button class="btn danger" data-action="cancel" data-id="${a.id}">Cancel auction</button></p>` : '<p class="muted tiny">Auctions with bids cannot be cancelled.</p>');
    } else if (a.status === 'Upcoming') {
      panel = `<div class="notice">⏳ Bidding opens ${fmtDate(a.startTime)}. Add it to your watchlist to follow it.</div>`;
    } else if (a.status === 'Sold') {
      panel = `<div class="notice win">🏆 Sold to <b>${esc(whoLabel(a.winnerId))}</b> for ${money(a.finalPrice)}. <a href="#/settlement">View settlement →</a></div>`;
    } else if (a.status === 'Closed') {
      panel = `<div class="notice">This auction ended without any bids.</div>`;
    } else {
      panel = `<div class="notice">This auction was cancelled by the seller.</div>`;
    }

    box.innerHTML = `
      <a class="back" href="#/auctions">← Back to auctions</a>
      <div class="detail-grid">
        <div class="card detail-media">${media(a)}</div>
        <div class="card detail-info">
          <div class="d-top">${statusBadge(a.status)}<span class="a-cat">${esc(cat.icon)} ${esc(cat.name)}</span>
            <button class="watch-btn" style="position:static;margin-left:auto;background:var(--primary-soft)" data-action="watch" data-id="${a.id}" title="Watchlist">${isWatching(a.id) ? '♥' : '♡'}</button></div>
          <h1>${esc(a.title)}</h1>
          <p class="muted">Listed by <b>${esc(whoLabel(a.sellerId))}</b> · ${fmtDate(a.created)}</p>
          <div class="price-box">
            <div><small>${a.status === 'Sold' ? 'Winning bid' : n ? 'Current bid' : 'Starting price'}</small>
              <strong id="dCurrent">${money(currentPrice(a))}</strong><span>${n} bid${n === 1 ? '' : 's'}</span></div>
            <div><small>Time left</small>${countdown(a, 'big')}</div>
          </div>
          ${panel}
        </div>
      </div>
      <div class="detail-bottom">
        <div class="card"><h2>Description</h2><p>${esc(a.description)}</p>
          <dl class="kv">
            <dt>Starting price</dt><dd>${money(a.startPrice)}</dd>
            <dt>Bid increment</dt><dd>${money(a.increment)}</dd>
            <dt>Starts</dt><dd>${fmtDate(a.startTime)}</dd>
            <dt>Ends</dt><dd>${fmtDate(a.endTime)}</dd>
            <dt>Seller</dt><dd>${esc(whoLabel(a.sellerId))}</dd>
          </dl></div>
        <div class="card"><h2>Bid history (${n})</h2>
          ${n ? `<ul class="history">${hist.map((b, i) => {
            const label = i === 0 ? (a.status === 'Sold' ? 'Won' : 'Winning') : 'Placed';
            return `<li><span class="avatar">${esc(userName(b.userId)[0])}</span>
              <div class="h-main"><b>${esc(whoLabel(b.userId))} ${b.auto ? '<span class="badge auto">🤖 Auto</span>' : ''}</b><small>${fmtDate(b.time)}</small></div>
              <span class="h-amt">${money(b.amount)}</span>${bidBadge(label)}</li>`;
          }).join('')}</ul>` : '<p class="muted">No bids yet – be the first!</p>'}
        </div>
      </div>`;

    updateCalc();
    if (keep) { const el = $('#' + keep.id); if (el) { el.value = keep.val; el.focus(); updateCalc(); } }
  }

  // Bid increment calculator
  function updateCalc() {
    const inp = $('#bidAmount'), out = $('#calcOut');
    if (!inp || !out) return;
    const a = getAuction(+$('#bidForm').dataset.id), min = minNext(a), v = +inp.value;
    if (!inp.value) { out.textContent = ''; return; }
    if (v < min) { out.textContent = `⚠️ Minimum bid is ${money(min)} (short by ${money(min - v)}).`; out.className = 'calc bad'; return; }
    const steps = (v - min) / a.increment;
    out.className = 'calc';
    out.textContent = `✅ ${money(v - min)} above the minimum (${steps % 1 ? steps.toFixed(1) : steps} extra increment${steps === 1 ? '' : 's'} of ${money(a.increment)}).`;
  }

  /* ----- Create auction (multi-step form) ----- */
  let cStep = 1, cImage = '';
  function initCreate() {
    cStep = 1; cImage = '';
    $('#createForm').reset();
    $('#cStartAtWrap').hidden = true;
    $$('#createForm .field').forEach(f => f.classList.remove('error'));
    $$('#createForm .err').forEach(e => e.textContent = '');
    updatePreview();
    showStep();
  }
  function showStep() {
    $$('.step').forEach(s => s.classList.toggle('active', +s.dataset.step === cStep));
    $$('#stepper li').forEach((li, i) => {
      li.classList.toggle('active', i + 1 === cStep);
      li.classList.toggle('done', i + 1 < cStep);
    });
    $('#prevStep').hidden = cStep === 1;
    $('#nextStep').hidden = cStep === 4;
    $('#submitAuction').hidden = cStep !== 4;
    if (cStep === 4) buildReview();
  }
  function fieldErr(id, msg) {
    const el = $('#' + id), f = el.closest('.field');
    f.classList.toggle('error', !!msg);
    const e = $('.err', f); if (e) e.textContent = msg || '';
    return !msg;
  }
  function validateStep(n) {
    let ok = true;
    const chk = (id, msg) => { if (!fieldErr(id, msg)) ok = false; };
    if (n === 1) {
      chk('cTitle', $('#cTitle').value.trim().length < 3 ? 'Enter a title (min 3 characters).' : '');
      chk('cCategory', $('#cCategory').value ? '' : 'Choose a category.');
      chk('cDesc', $('#cDesc').value.trim().length < 10 ? 'Describe the item (min 10 characters).' : '');
    }
    if (n === 2) {
      chk('cStartPrice', +$('#cStartPrice').value >= 1 ? '' : 'Enter a starting price of at least ₹1.');
      chk('cIncrement', +$('#cIncrement').value >= 1 ? '' : 'Enter an increment of at least ₹1.');
      const hrs = +$('#cDuration').value * +$('#cUnit').value;
      chk('cDuration', hrs >= 1 && hrs <= 30 * 24 ? '' : 'Duration must be between 1 hour and 30 days.');
      if ($('#cStartMode').value === 'later') {
        const t = new Date($('#cStartAt').value).getTime();
        chk('cStartAt', t > Date.now() ? '' : 'Choose a future date and time.');
      }
    }
    if (n === 3) {
      const url = $('#cImageUrl').value.trim();
      chk('cImageUrl', !url || /^https?:\/\//i.test(url) ? '' : 'URL must start with http:// or https://');
    }
    return ok;
  }
  function updatePreview() {
    const url = $('#cImageUrl').value.trim();
    const src = cImage || (/^https?:\/\//i.test(url) ? url : '');
    $('#imgPreview').innerHTML = src ? `<img src="${esc(src)}" alt="Preview">` : `<span>${esc($('#cEmoji').value)}</span>`;
  }
  function buildReview() {
    const cat = state.categories.find(c => c.id === +$('#cCategory').value);
    const hrs = +$('#cDuration').value * +$('#cUnit').value;
    const rows = [
      ['Title', $('#cTitle').value.trim()], ['Category', cat ? cat.name : '-'],
      ['Starting price', money($('#cStartPrice').value)], ['Bid increment', money($('#cIncrement').value)],
      ['Starts', $('#cStartMode').value === 'now' ? 'Immediately' : fmtDate(new Date($('#cStartAt').value).getTime())],
      ['Duration', hrs >= 24 && hrs % 24 === 0 ? `${hrs / 24} day(s)` : `${hrs} hour(s)`],
      ['Image', cImage || $('#cImageUrl').value.trim() ? 'Photo added' : `Icon ${$('#cEmoji').value}`]
    ];
    $('#reviewBox').innerHTML = rows.map(r => `<div class="review-row"><span>${r[0]}</span><span>${esc(r[1])}</span></div>`).join('') +
      `<div class="review-row"><span>Description</span><span>${esc($('#cDesc').value.trim().slice(0, 140))}</span></div>`;
  }
  function submitCreate(e) {
    e.preventDefault();
    if (!requireLogin()) return;
    for (let s = 1; s <= 3; s++) if (!validateStep(s)) { cStep = s; showStep(); return; }
    const startTime = $('#cStartMode').value === 'now' ? Date.now() : new Date($('#cStartAt').value).getTime();
    const url = $('#cImageUrl').value.trim();
    const a = {
      id: state.seq.auction++, title: $('#cTitle').value.trim(), categoryId: +$('#cCategory').value,
      description: $('#cDesc').value.trim(), emoji: $('#cEmoji').value, image: cImage || url,
      startPrice: Math.round(+$('#cStartPrice').value), increment: Math.round(+$('#cIncrement').value),
      startTime, endTime: startTime + +$('#cDuration').value * +$('#cUnit').value * HOUR,
      sellerId: state.session, status: 'Upcoming', winnerId: null, finalPrice: null,
      paid: false, shipped: false, delivered: false, created: Date.now()
    };
    a.status = computeStatus(a);
    state.auctions.push(a);
    save();
    toast('🎉 Auction published!');
    location.hash = '#/auction/' + a.id;
  }
  function readImage(file) {
    return new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onload = () => {
        const img = new Image();
        img.onload = () => {
          const k = Math.min(1, 700 / Math.max(img.width, img.height));
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          res(c.toDataURL('image/jpeg', 0.8));
        };
        img.onerror = rej; img.src = fr.result;
      };
      fr.onerror = rej; fr.readAsDataURL(file);
    });
  }

  /* ----- Bid management ----- */
  function renderBids() {
    const u = me();
    const mine = state.bids.filter(b => b.userId === u.id).sort((a, b) => b.time - a.time);
    const rows = mine.map(b => {
      const a = getAuction(b.auctionId);
      return [`<a href="#/auction/${a.id}">${esc(a.title)}</a>`, money(b.amount), money(currentPrice(a)),
              bidBadge(bidStatus(b)), b.auto ? '<span class="badge auto">🤖 Auto</span>' : 'Manual', fmtDate(b.time),
              `<a class="btn small ghost" href="#/auction/${a.id}">${a.status === 'Active' ? 'Bid again' : 'View'}</a>`];
    });
    const autos = state.autobids.filter(x => x.userId === u.id);
    $('#bidsView').innerHTML =
      `<h2 class="table-title">My bid history (${mine.length})</h2>` +
      table(['Item', 'My bid', 'Current bid', 'Status', 'Type', 'Placed', ''], rows,
        { num: [1, 2], icon: '💰', empty: 'You have not placed any bids yet. <a href="#/auctions">Browse auctions</a>' }) +
      `<h2 class="table-title">Auto-bid settings (${autos.length})</h2>` +
      table(['Item', 'My maximum', 'Current bid', 'Auction', ''], autos.map(x => {
        const a = getAuction(x.auctionId);
        return [`<a href="#/auction/${a.id}">${esc(a.title)}</a>`, money(x.max), money(currentPrice(a)), statusBadge(a.status),
                `<button class="btn small danger" data-action="rmauto" data-id="${a.id}">Remove</button>`];
      }), { num: [1, 2], icon: '🤖', empty: 'No auto-bids set. Open an active auction to add one.' });
  }

  /* ----- Winning & settlement ----- */
  const stage = a => a.status === 'Closed' ? 'No bids' : !a.paid ? 'Awaiting payment'
    : !a.shipped ? 'Ready to ship' : !a.delivered ? 'In transit' : 'Delivered';

  function renderSettlement() {
    const u = me();
    const list = state.auctions.filter(a => a.status === 'Sold' || a.status === 'Closed').sort((x, y) => y.endTime - x.endTime);
    const sold = list.filter(a => a.status === 'Sold');
    const tiles = [
      ['🏆', sold.length, 'Winners declared'],
      ['💵', money(sold.reduce((s, a) => s + a.finalPrice, 0)), 'Total sales value'],
      ['✅', sold.filter(a => a.paid).length, 'Payments received'],
      ['⏳', sold.filter(a => !a.paid).length, 'Payments pending'],
      ['📦', sold.filter(a => a.delivered).length, 'Delivered']
    ];
    const rows = list.map(a => {
      let act = '<span class="muted tiny">—</span>';
      if (a.status === 'Closed') {
        if (u && u.id === a.sellerId) act = `<button class="btn small primary" data-action="relist" data-id="${a.id}">Relist</button>`;
      } else if (u && u.id === a.winnerId && !a.paid) act = `<button class="btn small primary" data-action="pay" data-id="${a.id}">Pay now</button>`;
      else if (u && u.id === a.sellerId && a.paid && !a.shipped) act = `<button class="btn small primary" data-action="ship" data-id="${a.id}">Mark shipped</button>`;
      else if (u && u.id === a.winnerId && a.shipped && !a.delivered) act = `<button class="btn small primary" data-action="deliver" data-id="${a.id}">Confirm delivery</button>`;
      return [`<a href="#/auction/${a.id}">${esc(a.title)}</a>`, esc(whoLabel(a.sellerId)),
        a.winnerId ? '🏆 ' + esc(whoLabel(a.winnerId)) : '—', a.finalPrice ? money(a.finalPrice) : '—',
        a.status === 'Sold' ? (a.paid ? '<span class="badge st-active">✅ Paid</span>' : '<span class="badge st-upcoming">⏳ Pending</span>') : '—',
        stage(a), act];
    });
    $('#settlementView').innerHTML =
      `<div class="stats-grid">${tiles.map(t => `<div class="stat"><div class="s-ico">${t[0]}</div><div class="s-val">${t[1]}</div><div class="s-lbl">${t[2]}</div></div>`).join('')}</div>` +
      table(['Item', 'Seller', 'Winner', 'Final price', 'Payment', 'Delivery', 'Action'], rows,
        { num: [3], icon: '🏁', empty: 'No auctions have ended yet.' }) +
      (u ? '' : '<p class="muted"><a href="#/login">Log in</a> to pay for or ship your items.</p>');
  }

  /* ----- Category management ----- */
  function renderCategories() {
    const rows = state.categories.map(c => {
      const all = state.auctions.filter(a => a.categoryId === c.id);
      return [`<span style="font-size:1.3rem">${esc(c.icon)}</span> <b>${esc(c.name)}</b>`, all.length,
        all.filter(a => a.status === 'Active').length,
        `<div class="actions"><button class="btn small ghost" data-action="catRename" data-id="${c.id}">Rename</button>
         <button class="btn small danger" data-action="catDelete" data-id="${c.id}">Delete</button></div>`];
    });
    $('#categoryList').innerHTML = table(['Category', 'Auctions', 'Active', 'Actions'], rows,
      { num: [1, 2], icon: '📁', empty: 'No categories yet. Add one above.' });
  }
  function populateCategories() {
    const opts = state.categories.map(c => `<option value="${c.id}">${esc(c.icon)} ${esc(c.name)}</option>`).join('');
    const f = $('#fCategory').value, c = $('#cCategory').value;
    $('#fCategory').innerHTML = '<option value="0">All categories</option>' + opts;
    $('#cCategory').innerHTML = '<option value="">Select a category…</option>' + opts;
    $('#fCategory').value = f || '0'; $('#cCategory').value = c;
  }

  /* ----- My dashboard ----- */
  let myTab = 'bids';
  function renderMy() {
    const u = me();
    $$('#myTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.tab === myTab));
    const v = $('#myView');
    if (myTab === 'bids') {
      const ids = [...new Set(state.bids.filter(b => b.userId === u.id).map(b => b.auctionId))];
      const rows = ids.map(id => {
        const a = getAuction(id), mine = bidsFor(id).filter(b => b.userId === u.id);
        const best = mine.reduce((m, b) => b.amount > m.amount ? b : m);
        return [`<a href="#/auction/${id}">${esc(a.title)}</a>`, money(best.amount), money(currentPrice(a)), bidBadge(bidStatus(best)), countdown(a)];
      });
      v.innerHTML = table(['Item', 'My highest bid', 'Current bid', 'Status', 'Time left'], rows,
        { num: [1, 2], icon: '💰', empty: 'You have not bid on anything yet.' });
    } else if (myTab === 'won') {
      const won = state.auctions.filter(a => a.winnerId === u.id);
      v.innerHTML = won.length ? `<div class="auction-grid">${won.map(auctionCard).join('')}</div>`
        : '<div class="empty"><span class="big">🏆</span>No won items yet – keep bidding!</div>';
    } else if (myTab === 'watch') {
      const w = state.auctions.filter(a => isWatching(a.id));
      v.innerHTML = w.length ? `<div class="auction-grid">${w.map(auctionCard).join('')}</div>`
        : '<div class="empty"><span class="big">♡</span>Your watchlist is empty. Tap the heart on any auction.</div>';
    } else {
      const sell = state.auctions.filter(a => a.sellerId === u.id).sort((x, y) => y.created - x.created);
      v.innerHTML = table(['Item', 'Status', 'Bids', 'Current / final', 'Ends', 'Payment'],
        sell.map(a => [`<a href="#/auction/${a.id}">${esc(a.title)}</a>`, statusBadge(a.status), bidsFor(a.id).length,
          money(a.finalPrice || currentPrice(a)), fmtDate(a.endTime), a.status === 'Sold' ? (a.paid ? '✅ Paid' : '⏳ Pending') : '—']),
        { num: [2, 3], icon: '🏷️', empty: 'You have not listed anything. <a href="#/create">Create an auction</a>' });
    }
  }

  /* ----- Reports ----- */
  let reportType = 'auctions';
  function reportData(type) {
    if (type === 'auctions') {
      const rows = state.auctions.map(a => [a.id, a.title, getCat(a.categoryId).name, userName(a.sellerId), a.startPrice,
        a.finalPrice || currentPrice(a), bidsFor(a.id).length, a.status, new Date(a.endTime).toLocaleString('en-IN')]);
      return { headers: ['ID', 'Title', 'Category', 'Seller', 'Start price', 'Current / final', 'Bids', 'Status', 'Ends'], rows, money: [4, 5],
        stats: [['Total auctions', rows.length], ['Active', state.auctions.filter(a => a.status === 'Active').length],
                ['Sold', state.auctions.filter(a => a.status === 'Sold').length], ['Closed (no bids)', state.auctions.filter(a => a.status === 'Closed').length]] };
    }
    if (type === 'bids') {
      const rows = state.bids.slice().sort((a, b) => b.time - a.time).map(b => [b.id, (getAuction(b.auctionId) || {}).title, userName(b.userId),
        b.amount, new Date(b.time).toLocaleString('en-IN'), b.auto ? 'Auto' : 'Manual']);
      return { headers: ['Bid #', 'Auction', 'Bidder', 'Amount', 'Time', 'Type'], rows, money: [3],
        stats: [['Total bids', rows.length], ['Auto-bids', state.bids.filter(b => b.auto).length],
                ['Highest bid', money(Math.max(0, ...state.bids.map(b => b.amount)))], ['Unique bidders', new Set(state.bids.map(b => b.userId)).size]] };
    }
    const rows = state.categories.map(c => {
      const s = state.auctions.filter(a => a.categoryId === c.id && a.status === 'Sold');
      const rev = s.reduce((t, a) => t + a.finalPrice, 0);
      return [c.name, s.length, rev, s.length ? Math.round(rev / s.length) : 0, s.filter(a => a.paid).reduce((t, a) => t + a.finalPrice, 0)];
    });
    const total = rows.reduce((t, r) => t + r[2], 0), paid = rows.reduce((t, r) => t + r[4], 0);
    return { headers: ['Category', 'Items sold', 'Revenue', 'Average price', 'Collected (paid)'], rows, money: [2, 3, 4],
      stats: [['Total revenue', money(total)], ['Collected', money(paid)], ['Pending', money(total - paid)], ['Items sold', rows.reduce((t, r) => t + r[1], 0)]] };
  }
  function renderReports() {
    $$('#reportTabs .tab').forEach(t => t.classList.toggle('active', t.dataset.report === reportType));
    const d = reportData(reportType);
    $('#reportView').innerHTML =
      `<div class="stats-grid">${d.stats.map(s => `<div class="stat"><div class="s-val">${s[1]}</div><div class="s-lbl">${s[0]}</div></div>`).join('')}</div>` +
      table(d.headers, d.rows.map(r => r.map((c, i) => d.money.includes(i) ? money(c) : esc(c))),
        { num: d.money, empty: 'No data available.' });
  }
  function exportCsv() {
    const d = reportData(reportType);
    const cell = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [d.headers, ...d.rows].map(r => r.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `auctionhub-${reportType}-report.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 500);
    toast('CSV downloaded.');
  }

  /* ----- Login / register ----- */
  function renderAuth() {
    $('#loginErr').textContent = ''; $('#registerErr').textContent = '';
  }
  function loginAs(u) {
    state.session = u.id; save();
    renderUserArea();
    toast(`Welcome, ${u.name}! 👋`);
    const go = pending && !pending.includes('login') ? pending : '#/dashboard';
    pending = null;
    location.hash = go;
  }
  function renderUserArea() {
    const u = me();
    $('#userArea').innerHTML = u
      ? `<div class="user-chip"><span class="avatar">${esc(u.name[0].toUpperCase())}</span><span class="uname">${esc(u.name)}</span>
         <button class="btn small ghost" data-action="logout">Logout</button></div>`
      : `<a class="btn small primary" href="#/login">Login / Register</a>`;
  }

  const RENDER = {
    dashboard: renderDashboard, auctions: renderListing, auction: renderDetail, create: initCreate,
    bids: renderBids, settlement: renderSettlement, categories: renderCategories, my: renderMy,
    reports: renderReports, login: renderAuth
  };

  /* ---------------------------------------------------------
     8. Countdown timers + status changes
  --------------------------------------------------------- */
  function updateCountdowns() {
    const now = Date.now();
    $$('.countdown').forEach(el => {
      if (el.dataset.off) { el.textContent = el.dataset.off; return; }
      const s = +el.dataset.start, e = +el.dataset.end;
      let txt, urgent = false;
      if (now < s) txt = 'Starts in ' + fmtLeft(s - now);
      else if (now < e) { txt = fmtLeft(e - now); urgent = e - now < HOUR; }
      else txt = 'Ended';
      el.textContent = txt;
      el.classList.toggle('urgent', urgent);
      el.classList.toggle('ended', now >= e);
    });
  }
  function tick() {
    const changed = refreshStatuses();
    if (changed.length) {
      changed.forEach(a => {
        if (a.status === 'Sold' && a.winnerId === state.session) toast(`🏆 You won “${a.title}” for ${money(a.finalPrice)}!`, 'success');
        else if (a.status === 'Sold' && a.sellerId === state.session) toast(`✅ Your item “${a.title}” sold for ${money(a.finalPrice)}.`, 'info');
        else if (a.status === 'Active' && isWatching(a.id)) toast(`🟢 “${a.title}” is now open for bidding.`, 'info');
      });
      renderCurrent();
    }
    updateCountdowns();
  }

  /* ---------------------------------------------------------
     9. Live bid simulation (bonus – "real-time" updates)
  --------------------------------------------------------- */
  function simulateBid() {
    const now = Date.now();
    const active = state.auctions.filter(a => a.status === 'Active' && a.endTime - now > 5000);
    if (!active.length) return;
    const a = active[rand(active.length)], top = topBid(a.id);
    const pool = state.users.filter(u => u.bot && u.id !== a.sellerId && (!top || u.id !== top.userId));
    if (!pool.length) return;
    const bot = pool[rand(pool.length)];
    const wasMine = top && top.userId === state.session;
    const r = placeBid(a.id, bot.id, minNext(a) + a.increment * rand(2));
    if (!r.ok) return;
    const nt = topBid(a.id);
    if (nt.userId === state.session) toast(`🤖 Your auto-bid defended “${a.title}” at ${money(nt.amount)}.`, 'info');
    else if (wasMine) toast(`📉 You were outbid on “${a.title}” – now ${money(nt.amount)}.`, 'warn');
    else if (isWatching(a.id)) toast(`👀 New bid on watched item “${a.title}”: ${money(nt.amount)}.`, 'info');
    if (current.name === 'auction' ? +current.arg === a.id : !['create', 'login', 'auctions'].includes(current.name)) renderCurrent();
    else if (current.name === 'auctions') renderListing();
  }

  /* ---------------------------------------------------------
     10. Event wiring
  --------------------------------------------------------- */
  const ACTIONS = {
    watch(id) {
      if (!requireLogin('Log in to use your watchlist.')) return;
      const k = `${state.session}:${id}`, i = state.watch.indexOf(k);
      if (i >= 0) { state.watch.splice(i, 1); toast('Removed from watchlist.', 'info'); }
      else { state.watch.push(k); toast('Added to watchlist ♥'); }
      save(); renderCurrent();
    },
    quick(id, el) { const i = $('#bidAmount'); if (i && !i.disabled) { i.value = el.dataset.val; updateCalc(); } },
    cancel(id) {
      openModal({ title: 'Cancel this auction?', body: '<p>This cannot be undone.</p>', ok: 'Yes, cancel', onOk() {
        const a = getAuction(id); if (!a || bidsFor(id).length) return;
        a.status = 'Cancelled'; save(); toast('Auction cancelled.', 'info'); renderCurrent();
      } });
    },
    rmauto(id) {
      state.autobids = state.autobids.filter(x => !(x.auctionId === id && x.userId === state.session));
      save(); toast('Auto-bid removed.', 'info'); renderCurrent();
    },
    pay(id) {
      const a = getAuction(id);
      openModal({ title: 'Complete payment', ok: `Pay ${money(a.finalPrice)}`,
        body: `<p>You are paying for <b>${esc(a.title)}</b>.</p>
               <div class="field"><label for="payMethod">Payment method (simulated)</label>
               <select id="payMethod"><option>UPI</option><option>Credit / Debit card</option><option>Net banking</option></select></div>`,
        onOk() { a.paid = true; a.paidAt = Date.now(); save(); toast('💳 Payment successful!'); renderCurrent(); } });
    },
    ship(id) { const a = getAuction(id); a.shipped = true; save(); toast('📦 Marked as shipped.'); renderCurrent(); },
    deliver(id) { const a = getAuction(id); a.delivered = true; save(); toast('🎉 Delivery confirmed. Thank you!'); renderCurrent(); },
    relist(id) {
      const a = getAuction(id), now = Date.now();
      state.auctions.push({ ...a, id: state.seq.auction++, status: 'Active', startTime: now, endTime: now + 3 * DAY,
        created: now, winnerId: null, finalPrice: null, paid: false, shipped: false, delivered: false });
      save(); toast('🔁 Item relisted for 3 days.'); renderCurrent();
    },
    catRename(id) {
      const c = state.categories.find(x => x.id === id);
      openModal({ title: 'Rename category', ok: 'Save', body: `<div class="field"><label for="renameInput">Category name</label><input id="renameInput" maxlength="30" value="${esc(c.name)}"></div>`,
        onOk() {
          const v = $('#renameInput').value.trim();
          if (!v) return false;
          if (state.categories.some(x => x.id !== id && x.name.toLowerCase() === v.toLowerCase())) { toast('That name already exists.', 'error'); return false; }
          c.name = v; save(); populateCategories(); renderCurrent(); toast('Category renamed.');
        } });
    },
    catDelete(id) {
      const used = state.auctions.filter(a => a.categoryId === id).length;
      if (used) { toast(`Cannot delete: ${used} auction(s) use this category.`, 'error'); return; }
      openModal({ title: 'Delete category?', body: '<p>This cannot be undone.</p>', ok: 'Delete', onOk() {
        state.categories = state.categories.filter(c => c.id !== id); save(); populateCategories(); renderCurrent(); toast('Category deleted.', 'info');
      } });
    },
    logout() { state.session = null; save(); renderUserArea(); toast('You have been logged out.', 'info'); location.hash = '#/login'; if (current.name === 'login') route(); },
    reset() {
      openModal({ title: 'Reset demo data?', body: '<p>All auctions, bids and accounts you created will be erased.</p>', ok: 'Reset', onOk() {
        localStorage.removeItem(KEY); location.hash = '#/dashboard'; location.reload();
      } });
    }
  };

  function bindEvents() {
    document.addEventListener('click', e => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      e.preventDefault();
      const fn = ACTIONS[el.dataset.action];
      if (fn) fn(+el.dataset.id, el);
    });

    // Sidebar (mobile hamburger)
    $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
    $('#overlay').addEventListener('click', () => document.body.classList.remove('sidebar-open'));

    // Modal
    $('#modalCancel').addEventListener('click', closeModal);
    $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
    $('#modalOk').addEventListener('click', () => { const fn = modalOk; if (fn && fn() === false) return; closeModal(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

    // Top search
    $('#topSearch').addEventListener('submit', e => {
      e.preventDefault();
      $('#fSearch').value = $('#topSearchInput').value;
      if (location.hash === '#/auctions') renderListing(); else location.hash = '#/auctions';
    });

    // Listing filters
    $('#filters').addEventListener('input', renderListing);
    $('#filters').addEventListener('change', renderListing);
    $('#fReset').addEventListener('click', () => {
      $$('#filters input[type=search], #filters input[type=number]').forEach(i => i.value = '');
      $('#fCategory').value = '0'; $('#fStatus').value = 'all'; $('#fSort').value = 'ending'; $('#fEnding').checked = false;
      $('#topSearchInput').value = ''; renderListing();
    });

    // Detail page: bid + auto-bid forms (delegated)
    document.addEventListener('submit', e => {
      const f = e.target;
      if (f.id === 'bidForm') {
        e.preventDefault();
        if (!requireLogin()) return;
        const id = +f.dataset.id, amt = +$('#bidAmount').value;
        const r = placeBid(id, state.session, amt);
        if (!r.ok) { toast(r.msg, 'error'); return; }
        toast(`✅ Bid of ${money(amt)} placed!`);
        renderCurrent();
      } else if (f.id === 'autoForm') {
        e.preventDefault();
        if (!requireLogin()) return;
        const id = +f.dataset.id, r = setAutoBid(id, state.session, +$('#autoMax').value);
        if (!r.ok) { toast(r.msg, 'error'); return; }
        toast('🤖 Auto-bid saved.'); renderCurrent();
      }
    });
    document.addEventListener('input', e => { if (e.target.id === 'bidAmount') updateCalc(); });

    // Create auction form
    $('#nextStep').addEventListener('click', () => { if (validateStep(cStep)) { cStep++; showStep(); } });
    $('#prevStep').addEventListener('click', () => { cStep--; showStep(); });
    $('#createForm').addEventListener('submit', submitCreate);
    $('#cStartMode').addEventListener('change', e => { $('#cStartAtWrap').hidden = e.target.value !== 'later'; });
    $('#cImageUrl').addEventListener('input', () => { cImage = ''; updatePreview(); });
    $('#cEmoji').addEventListener('change', updatePreview);
    $('#cImageFile').addEventListener('change', async e => {
      const file = e.target.files[0]; if (!file) return;
      if (!file.type.startsWith('image/')) { toast('Please choose an image file.', 'error'); return; }
      try { cImage = await readImage(file); updatePreview(); } catch (err) { toast('Could not read that image.', 'error'); }
    });
    $('#createForm').addEventListener('keydown', e => {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); if (cStep < 4) $('#nextStep').click(); }
    });

    // Categories
    $('#catForm').addEventListener('submit', e => {
      e.preventDefault();
      if (!requireLogin('Log in to manage categories.')) return;
      const name = $('#catName').value.trim(), icon = $('#catIcon').value.trim() || '📦';
      if (!name) { toast('Enter a category name.', 'error'); return; }
      if (state.categories.some(c => c.name.toLowerCase() === name.toLowerCase())) { toast('That category already exists.', 'error'); return; }
      state.categories.push({ id: state.seq.cat++, name, icon });
      save(); $('#catForm').reset(); populateCategories(); renderCategories(); toast('Category added.');
    });

    // Tabs
    $('#myTabs').addEventListener('click', e => { const t = e.target.closest('[data-tab]'); if (t) { myTab = t.dataset.tab; renderMy(); updateCountdowns(); } });
    $('#reportTabs').addEventListener('click', e => { const t = e.target.closest('[data-report]'); if (t) { reportType = t.dataset.report; renderReports(); } });
    $('#exportCsv').addEventListener('click', exportCsv);
    $('#printReport').addEventListener('click', () => window.print());

    // Auth
    $('#authTabs').addEventListener('click', e => {
      const t = e.target.closest('[data-auth]'); if (!t) return;
      $$('#authTabs .tab').forEach(x => x.classList.toggle('active', x === t));
      $('#loginForm').hidden = t.dataset.auth !== 'login';
      $('#registerForm').hidden = t.dataset.auth !== 'register';
    });
    $('#loginForm').addEventListener('submit', e => {
      e.preventDefault();
      const email = $('#lEmail').value.trim().toLowerCase(), pass = $('#lPass').value;
      const u = state.users.find(x => x.email.toLowerCase() === email && x.password === pass && !x.bot);
      if (!u) { $('#loginErr').textContent = 'Invalid email or password.'; return; }
      $('#loginForm').reset(); loginAs(u);
    });
    $('#demoLogin').addEventListener('click', () => loginAs(state.users[0]));
    $('#registerForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#rName').value.trim(), email = $('#rEmail').value.trim().toLowerCase(), p = $('#rPass').value;
      const err = $('#registerErr');
      if (name.length < 2) return void (err.textContent = 'Please enter your name.');
      if (!/^\S+@\S+\.\S+$/.test(email)) return void (err.textContent = 'Enter a valid email address.');
      if (p.length < 6) return void (err.textContent = 'Password must be at least 6 characters.');
      if (p !== $('#rPass2').value) return void (err.textContent = 'Passwords do not match.');
      if (state.users.some(u => u.email.toLowerCase() === email)) return void (err.textContent = 'An account with this email already exists.');
      const u = { id: state.seq.user++, name, email, password: p, joined: Date.now() };
      state.users.push(u); save(); $('#registerForm').reset(); loginAs(u);
    });

    window.addEventListener('hashchange', route);
  }

  /* ---------------------------------------------------------
     11. Init
  --------------------------------------------------------- */
  function init() {
    window.__auctionhub = true;
    refreshStatuses();
    populateCategories();
    renderUserArea();
    bindEvents();
    route();
    setInterval(tick, 1000);
    setInterval(() => {
      if ($('#liveToggle').checked && !document.hidden && $('#modal').hidden) simulateBid();
    }, 9000);
  }
  init();
})();
