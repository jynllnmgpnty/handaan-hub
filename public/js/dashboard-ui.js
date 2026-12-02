/* ============================================================================
   Handaan Hub — Shared Dashboard UI Components (Host, Lender, Admin)
   Requires: /js/app.js (window.HH)
   ============================================================================ */
(function () {
  'use strict';

  const esc = (v) => HH.escapeHtml(v);
  const DEFAULT_IMG = '/images/equipment/default-equipment.svg';
  const ROLE_LABELS = { host: 'Event Host', lender: 'Equipment Lender', admin: 'Platform Administrator' };
  let titleMap = {};

  /* ---------------------------------------------------------------- Shell */
  function show(name) {
    if (!titleMap[name]) name = Object.keys(titleMap)[0];
    document.querySelectorAll('[data-page]').forEach((s) => s.classList.toggle('d-none', s.dataset.page !== name));
    document.querySelectorAll('.dash-nav [data-section]').forEach((l) => l.classList.toggle('active', l.dataset.section === name));

    const [title, sub] = titleMap[name] || ['', ''];
    const t = document.getElementById('pageTitle');
    const s = document.getElementById('pageSubtitle');
    if (t) t.textContent = title;
    if (s) s.textContent = sub;

    if (window.location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);

    const oc = document.getElementById('dashSidebar');
    if (oc && oc.classList.contains('show') && window.bootstrap) {
      bootstrap.Offcanvas.getOrCreateInstance(oc).hide();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    document.dispatchEvent(new CustomEvent('hh:section', { detail: name }));
  }

  function initSections(map, defaultName) {
    titleMap = map;
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-section]');
      if (!trigger) return;
      e.preventDefault();
      show(trigger.dataset.section);
    });
    window.addEventListener('hashchange', () => {
      const h = window.location.hash.slice(1);
      if (titleMap[h]) show(h);
    });
    const initial = window.location.hash.slice(1);
    show(titleMap[initial] ? initial : defaultName);
  }

  function paintShell(user) {
    const nameEl = document.getElementById('sidebarUserName');
    const avEl = document.getElementById('sidebarAvatar');
    const roleEl = document.getElementById('sidebarUserRole');
    if (nameEl) nameEl.textContent = user.full_name;
    if (avEl) avEl.innerHTML = HH.avatarHtml(user.full_name);
    if (roleEl) roleEl.textContent = ROLE_LABELS[user.role] || user.role;
    const logoutBtn = document.getElementById('sidebarLogoutBtn');
    if (logoutBtn && !logoutBtn.dataset.bound) {
      logoutBtn.dataset.bound = '1';
      logoutBtn.addEventListener('click', HH.logout);
    }

    // Show prominent service area notice for any existing user outside Tanauan City
    const mainContent = document.querySelector('.dash-content');
    const existingNotice = document.getElementById('hhAreaNoticeBanner');
    const isOutsideTanauan = user.role !== 'admin' && !/tanauan/i.test(user.barangay || '');
    if (isOutsideTanauan && mainContent) {
      const html = `
        <div class="d-flex align-items-start gap-3">
          <span class="stat-tile-icon tone-red"><i class="bi bi-geo-alt-fill"></i></span>
          <div>
            <div class="fw-bold text-white">Outside Service Area — Tanauan City Only</div>
            <div class="small">Your registered address (<strong>${esc(user.barangay || 'Not specified')}</strong>) is outside <strong>Tanauan City, Batangas</strong>. You cannot rent or lend equipment until you update your address to a Tanauan City barangay.</div>
          </div>
        </div>
        <button type="button" class="d-btn d-btn-danger" data-section="profile"><i class="bi bi-pencil"></i> Update Address</button>
      `;
      if (existingNotice) {
        existingNotice.innerHTML = html;
      } else {
        const banner = document.createElement('div');
        banner.id = 'hhAreaNoticeBanner';
        banner.className = 'd-area-alert';
        banner.innerHTML = html;
        mainContent.prepend(banner);
      }
    } else if (existingNotice) {
      existingNotice.remove();
    }
  }

  /* -------------------------------------------------------------- Helpers */
  function greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  }

  function firstName(name) {
    return String(name || '').trim().split(/\s+/)[0] || 'there';
  }

  function todayLabel() {
    return new Date().toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  function timeAgo(dateStr) {
    const t = new Date(dateStr).getTime();
    if (Number.isNaN(t)) return '';
    const s = Math.round((Date.now() - t) / 1000);
    if (s < 60) return 'just now';
    const m = Math.round(s / 60);
    if (m < 60) return `${m}m ago`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}h ago`;
    const d = Math.round(h / 24);
    if (d < 7) return `${d}d ago`;
    return HH.formatDate(dateStr);
  }

  function compactPeso(v) {
    const n = Number(v) || 0;
    if (n >= 1000000) return `₱${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `₱${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k`;
    return `₱${Math.round(n)}`;
  }

  function plural(n, word) {
    return `${n} ${word}${Number(n) === 1 ? '' : 's'}`;
  }

  function btn(label, variant, onclick, icon) {
    return `<button type="button" class="d-btn d-btn-${variant}" onclick="${onclick}">${icon ? `<i class="bi bi-${icon}"></i>` : ''}${esc(label)}</button>`;
  }

  function linkBtn(label, href, variant = 'ghost', icon = '') {
    return `<a class="d-btn d-btn-${variant}" href="${esc(href)}">${icon ? `<i class="bi bi-${icon}"></i>` : ''}${esc(label)}</a>`;
  }

  function empty(icon, title, text, cta = '') {
    return `
      <div class="d-empty">
        <div class="d-empty-icon"><i class="bi bi-${icon}"></i></div>
        <h6>${esc(title)}</h6>
        <p>${esc(text)}</p>
        ${cta}
      </div>`;
  }

  function skeleton(n = 3, height = 140) {
    return Array.from({ length: n }).map(() => `<div class="d-skel" style="min-height:${height}px"></div>`).join('');
  }

  function setHtml(id, html) {
    const el = document.getElementById(id);
    if (el) el.innerHTML = html;
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  function setBadge(id, count) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = count;
    el.classList.toggle('d-none', !count);
  }

  function chips(containerId, options, active, onChange) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = options.map((o) => `
      <button type="button" class="d-chip ${o.value === active ? 'active' : ''}" data-value="${esc(o.value)}">
        ${esc(o.label)}${o.count !== undefined ? `<span class="count">${o.count}</span>` : ''}
      </button>`).join('');
    el.querySelectorAll('.d-chip').forEach((b) => {
      b.addEventListener('click', () => {
        el.querySelectorAll('.d-chip').forEach((x) => x.classList.toggle('active', x === b));
        onChange(b.dataset.value);
      });
    });
  }

  function rolePill(role) {
    const map = { host: ['blue', 'Host'], lender: ['pink', 'Lender'], admin: ['violet', 'Admin'] };
    const [tone, label] = map[role] || ['gray', role];
    return `<span class="hh-pill hh-pill-${tone}">${esc(label)}</span>`;
  }

  function stars(rating) {
    const r = Math.round(Number(rating) || 0);
    return `<span class="rv-stars">${'★'.repeat(r)}<span class="off">${'★'.repeat(5 - r)}</span></span>`;
  }

  /* --------------------------------------------------------- Booking card */
  const STEPS = ['Requested', 'Approved', 'Confirmed', 'In Use', 'Completed'];
  const STAGE = {
    Pending: 0,
    Approved: 1,
    'Awaiting Payment': 1,
    Confirmed: 2,
    'Ready for Pickup': 3,
    'Out for Delivery': 3,
    'Active Rental': 3,
    Completed: 4,
  };

  function stepper(status) {
    if (status === 'Rejected' || status === 'Cancelled') {
      return `<div class="bk-halt"><i class="bi bi-x-octagon"></i> This booking was ${esc(status.toLowerCase())} and is no longer active.</div>`;
    }
    const idx = STAGE[status] ?? 0;
    const finished = status === 'Completed';
    const items = STEPS.map((label, i) => {
      const done = i < idx || finished;
      const current = !done && i === idx;
      const text = current && label !== status && i !== 0 ? status : label;
      const dot = done ? '<i class="bi bi-check-lg"></i>' : i + 1;
      const line = i < STEPS.length - 1 ? `<div class="bk-step-line ${i < idx || finished ? 'done' : ''}"></div>` : '';
      return `<div class="bk-step ${done ? 'done' : current ? 'current' : ''}"><span class="bk-step-dot">${dot}</span><span class="lbl">${esc(text)}</span></div>${line}`;
    });
    return `<div class="bk-steps">${items.join('')}</div>`;
  }

  function bookingCard(b, opts = {}) {
    const p = opts.perspective || 'host';
    const actions = opts.actions || [];
    let party;
    if (p === 'host') {
      party = `${HH.avatarHtml(b.lender_name, 'sm')}<span>Lender · <strong class="text-white">${esc(b.lender_name)}</strong></span>${b.lender_phone ? `<span>· <i class="bi bi-telephone"></i> ${esc(b.lender_phone)}</span>` : ''}`;
    } else if (p === 'lender') {
      party = `${HH.avatarHtml(b.host_name, 'sm')}<span>Host · <strong class="text-white">${esc(b.host_name)}</strong></span>${b.host_phone ? `<span>· <i class="bi bi-telephone"></i> ${esc(b.host_phone)}</span>` : ''}`;
    } else {
      party = `${HH.avatarHtml(b.host_name, 'sm')}<strong class="text-white">${esc(b.host_name)}</strong><i class="bi bi-arrow-right"></i>${HH.avatarHtml(b.lender_name, 'sm')}<strong class="text-white">${esc(b.lender_name)}</strong>`;
    }

    return `
      <article class="bk-card">
        <div class="bk-main">
          <img class="bk-thumb" src="${esc(b.equipment_image || DEFAULT_IMG)}" alt="" />
          <div class="min-w-0">
            <div class="bk-title-row">
              <h6 class="bk-title">${esc(b.equipment_name)}</h6>
              ${HH.statusBadge(b.booking_status)}
            </div>
            <div class="bk-party">${party}</div>
            <div class="bk-meta">
              <span><i class="bi bi-calendar3"></i>${HH.formatDate(b.start_date)} – ${HH.formatDate(b.end_date)}</span>
              <span><i class="bi bi-box-seam"></i>${plural(b.quantity, 'unit')} · ${plural(b.rental_duration, 'day')}</span>
              <span><i class="bi bi-balloon"></i>${esc(b.event_type)}</span>
              <span><i class="bi bi-geo-alt"></i>${esc(b.event_location)}</span>
            </div>
            ${opts.showNotes && b.additional_instructions ? `<div class="bk-note"><i class="bi bi-chat-left-text"></i><span>${esc(b.additional_instructions)}</span></div>` : ''}
          </div>
          <div class="bk-amount">
            <span class="bk-amount-label">Total</span>
            <span class="bk-amount-value">${HH.formatPeso(b.total_amount)}</span>
            ${HH.statusBadge(b.payment_status || 'Unpaid')}
          </div>
        </div>
        ${stepper(b.booking_status)}
        <div class="bk-foot">
          <span class="bk-ref">#${esc(String(b.id).slice(0, 8).toUpperCase())} · requested ${esc(timeAgo(b.created_at))}</span>
          <div class="bk-actions">${actions.join('')}</div>
        </div>
      </article>`;
  }

  /* ------------------------------------------------------- Equipment card */
  function equipmentCard(e, opts = {}) {
    const actions = opts.actions || [];
    const rating = e.review_count > 0 ? `★ ${Number(e.avg_rating).toFixed(1)}` : '—';
    return `
      <article class="eq-card">
        <div class="eq-media">
          <img src="${esc(e.image_url || DEFAULT_IMG)}" alt="" />
          <div class="eq-media-top">
            ${HH.statusBadge(e.listing_status)}
            <span class="eq-cat-tag">${esc(e.category_name)}</span>
          </div>
        </div>
        <div class="eq-body">
          <h6 class="eq-name">${esc(e.equipment_name)}</h6>
          <div class="eq-loc"><i class="bi bi-geo-alt me-1"></i>${esc(e.barangay)}</div>
          ${opts.showOwner ? `<div class="eq-owner">${HH.avatarHtml(e.lender_name, 'sm')}${esc(e.lender_name)}</div>` : ''}
          <div class="eq-stats">
            <div class="eq-stat"><label>Daily Rate</label><strong>${HH.formatPeso(e.rental_price)}</strong></div>
            <div class="eq-stat"><label>Units</label><strong>${e.available_quantity}</strong></div>
            <div class="eq-stat"><label>Rating</label><strong>${rating}</strong></div>
          </div>
        </div>
        ${actions.length ? `<div class="eq-foot">${actions.join('')}</div>` : ''}
      </article>`;
  }

  /* ------------------------------------------------------------ User card */
  function userCard(u, actionHtml = '') {
    return `
      <article class="usr-card">
        <div class="usr-head">
          ${HH.avatarHtml(u.full_name, 'lg')}
          <div class="min-w-0 flex-grow-1">
            <h6 class="usr-name text-truncate">${esc(u.full_name)}</h6>
            <div class="usr-email">${esc(u.email)}</div>
          </div>
          ${rolePill(u.role)}
        </div>
        <div class="usr-meta">
          <div><i class="bi bi-geo-alt"></i>${esc(u.barangay)}</div>
          <div><i class="bi bi-telephone"></i>${esc(u.phone || 'No phone on file')}</div>
          <div><i class="bi bi-calendar3"></i>Joined ${HH.formatDate(u.created_at)}</div>
        </div>
        <div class="usr-foot">
          ${HH.statusBadge(u.account_status)}
          ${actionHtml}
        </div>
      </article>`;
  }

  /* --------------------------------------------------------- Payment card */
  const METHOD = {
    GCash: ['blue', 'phone'],
    Maya: ['green', 'wallet2'],
    'Bank Transfer': ['indigo', 'bank'],
    Cash: ['amber', 'cash-stack'],
  };

  function paymentCard(p, opts = {}) {
    const actions = opts.actions || [];
    const [tone, icon] = METHOD[p.payment_method] || ['gray', 'credit-card'];
    let sub;
    if (opts.perspective === 'host') sub = `Paid to ${esc(p.lender_name)}`;
    else if (opts.perspective === 'lender') sub = `From ${esc(p.payer_name)}`;
    else sub = `${esc(p.payer_name)} → ${esc(p.lender_name)}`;

    return `
      <article class="pay-card">
        <div class="pay-icon tone-${tone}"><i class="bi bi-${icon}"></i></div>
        <div class="min-w-0">
          <h6 class="pay-title text-truncate">${esc(p.equipment_name)}</h6>
          <div class="pay-sub">${sub}</div>
          <div class="pay-meta">
            <span><i class="bi bi-wallet2"></i>${esc(p.payment_method)}</span>
            <span><i class="bi bi-hash"></i><code>${esc(p.reference_number || 'No reference')}</code></span>
            <span><i class="bi bi-clock"></i>${HH.formatDate(p.created_at)}</span>
            ${p.proof_of_payment_url ? `<a class="d-link" href="${esc(p.proof_of_payment_url)}" target="_blank" rel="noopener"><i class="bi bi-image"></i> View proof</a>` : ''}
          </div>
        </div>
        <div class="pay-right">
          <div class="pay-amount">${HH.formatPeso(p.amount)}</div>
          ${HH.statusBadge(p.payment_status)}
        </div>
        ${actions.length ? `<div class="pay-actions">${actions.join('')}</div>` : ''}
      </article>`;
  }

  /* ---------------------------------------------------------- Review card */
  function reviewCard(r, opts = {}) {
    return `
      <article class="rv-card">
        <div class="d-flex justify-content-between align-items-center gap-2">
          ${stars(r.rating)}
          <span class="ntf-time">${HH.formatDate(r.created_at)}</span>
        </div>
        <p class="rv-text">${esc(r.comment || 'No written comment provided.')}</p>
        <div class="rv-foot">
          ${HH.avatarHtml(r.host_name)}
          <div class="min-w-0">
            <div class="d-row-title text-truncate">${esc(r.host_name)}</div>
            <div class="d-row-sub text-truncate">${esc(r.equipment_name)}${opts.showLender ? ` · ${esc(r.lender_name)}` : ''}</div>
          </div>
        </div>
      </article>`;
  }

  /* -------------------------------------------------------- Notifications */
  function notifMeta(title) {
    const t = String(title || '').toLowerCase();
    if (t.includes('payment')) return ['green', 'cash-coin'];
    if (t.includes('review')) return ['amber', 'star'];
    if (t.includes('listing') || t.includes('equipment')) return ['violet', 'box-seam'];
    if (t.includes('welcome')) return ['pink', 'stars'];
    if (t.includes('rejected') || t.includes('cancelled')) return ['red', 'x-circle'];
    if (t.includes('booking')) return ['blue', 'calendar-check'];
    return ['gray', 'bell'];
  }

  function notifItem(n) {
    const [tone, icon] = notifMeta(n.title);
    return `
      <div class="ntf ${n.is_read ? '' : 'unread'}">
        <div class="ntf-icon tone-${tone}"><i class="bi bi-${icon}"></i></div>
        <div class="min-w-0 flex-grow-1">
          <div class="d-flex justify-content-between gap-2">
            <span class="ntf-title">${esc(n.title)}</span>
            <span class="ntf-time">${esc(timeAgo(n.created_at))}</span>
          </div>
          <p class="ntf-msg">${esc(n.message)}</p>
        </div>
        ${n.is_read ? '' : '<span class="ntf-dot"></span>'}
      </div>`;
  }

  function notifFeed(notifs, limit = 5) {
    if (!notifs.length) return empty('bell', 'No activity yet', 'Updates about your bookings and payments will appear here.');
    return notifs.slice(0, limit).map((n) => {
      const [tone, icon] = notifMeta(n.title);
      return `
        <div class="d-row">
          <div class="ntf-icon tone-${tone}"><i class="bi bi-${icon}"></i></div>
          <div class="min-w-0 flex-grow-1">
            <div class="d-row-title text-truncate">${esc(n.title)}</div>
            <div class="d-row-sub text-truncate">${esc(n.message)}</div>
          </div>
          <span class="ntf-time">${esc(timeAgo(n.created_at))}</span>
        </div>`;
    }).join('');
  }

  async function loadNotifications(listId, badgeIds = []) {
    const res = await HH.apiFetch('/api/notifications');
    const notifs = res.data || [];
    const unread = notifs.filter((n) => !n.is_read).length;
    badgeIds.forEach((id) => setBadge(id, unread));
    setHtml(
      listId,
      notifs.length
        ? notifs.map(notifItem).join('')
        : empty('bell', 'You are all caught up', 'Updates about bookings, payments, and listings will appear here.')
    );
    return notifs;
  }

  /* ---------------------------------------------------------------- Audit */
  const AUDIT_COLORS = {
    USER: '#60a5fa',
    PROFILE: '#60a5fa',
    EQUIPMENT: '#c4b5fd',
    BOOKING: '#f4729b',
    PAYMENT: '#34d399',
    REVIEW: '#fbbf24',
    REPORT: '#f87171',
    CATEGORY: '#22d3ee',
  };

  function humanize(action) {
    const s = String(action || '').toLowerCase().replace(/_/g, ' ');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function auditItem(a) {
    const prefix = String(a.action || '').split('_')[0];
    const color = AUDIT_COLORS[prefix] || '#9ca3af';
    return `
      <div class="tl-item" style="--tl-color:${color}">
        <div class="d-flex justify-content-between gap-2">
          <span class="tl-title">${esc(humanize(a.action))}</span>
          <span class="ntf-time">${esc(timeAgo(a.created_at))}</span>
        </div>
        <div class="tl-sub">${esc(a.actor_name || 'System')}${a.actor_role ? ` · ${esc(a.actor_role)}` : ''} · ${esc(a.entity_type)}</div>
      </div>`;
  }

  /* --------------------------------------------------------------- Charts */
  function monthlySeries(items, dateKey, valueFn, back = 4, ahead = 1) {
    const now = new Date();
    const buckets = [];
    for (let i = -back; i <= ahead; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      buckets.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-PH', { month: 'short' }),
        value: 0,
        current: i === 0,
      });
    }
    items.forEach((it) => {
      const d = new Date(it[dateKey]);
      if (Number.isNaN(d.getTime())) return;
      const bucket = buckets.find((b) => b.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (bucket) bucket.value += Number(valueFn(it)) || 0;
    });
    return buckets;
  }

  function barChart(containerId, buckets, opts = {}) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const max = Math.max(...buckets.map((b) => b.value), 1);
    const allZero = buckets.every((b) => !b.value);
    const fmt = (v) => (opts.money ? compactPeso(v) : v);
    el.innerHTML = `
      <div class="bc">
        ${buckets.map((b) => `
          <div class="bc-col" title="${esc(b.label)}: ${opts.money ? HH.formatPeso(b.value) : b.value}">
            <div class="bc-val">${b.value ? fmt(b.value) : ''}</div>
            <div class="bc-bar-wrap">
              <div class="bc-bar ${b.current ? 'current' : ''}" style="height:${b.value ? Math.max((b.value / max) * 100, 5) : 2}%"></div>
            </div>
            <div class="bc-lbl ${b.current ? 'current' : ''}">${esc(b.label)}</div>
          </div>`).join('')}
      </div>
      ${allZero ? '<div class="bc-empty">No activity recorded in this period yet.</div>' : ''}`;
  }

  function breakdown(containerId, rows) {
    const total = rows.reduce((s, r) => s + r.value, 0) || 1;
    setHtml(containerId, rows.map((r) => `
      <div class="bd-row">
        <div class="bd-head"><span>${esc(r.label)}</span><strong>${r.value} <span class="text-secondary fw-normal">(${Math.round((r.value / total) * 100)}%)</span></strong></div>
        <div class="bd-track"><div class="bd-fill" style="width:${(r.value / total) * 100}%;background:${r.color}"></div></div>
      </div>`).join(''));
  }

  const TANAUAN_BARANGAYS = [
    'Altura Bata', 'Altura Matanda', 'Altura South', 'Ambulong', 'Bagbag', 'Bagumbayan',
    'Balele', 'Bañadero', 'Banjo East', 'Banjo Laurel (Banjo West)', 'Bilog-bilog', 'Boot',
    'Cale', 'Darasa', 'Gonzales', 'Hidalgo', 'Janopol Occidental', 'Janopol Oriental',
    'Laurel', 'Luyos', 'Mabini', 'Malaking Pulo', 'Maria Paz', 'Maugat',
    'Montaña (Ik-ik)', 'Natatas', 'Pagaspas', 'Pantay Bata', 'Pantay Matanda',
    'Poblacion Barangay 1', 'Poblacion Barangay 2', 'Poblacion Barangay 3',
    'Poblacion Barangay 4', 'Poblacion Barangay 5', 'Poblacion Barangay 6',
    'Poblacion Barangay 7', 'Sala', 'Sambat', 'San Jose',
    'Santol (Doña Jacoba Garcia)', 'Santor', 'Sulpoc', 'Suplang', 'Talaga',
    'Tinurik', 'Trapiche', 'Ulango', 'Wawa',
  ];

  /* -------------------------------------------------------------- Profile */
  function initProfile(user, onSaved) {
    let current = { ...user };

    const brgyEl = document.getElementById('profBarangay');
    if (brgyEl && brgyEl.tagName === 'SELECT' && brgyEl.options.length <= 1) {
      TANAUAN_BARANGAYS.forEach((b) => {
        const opt = document.createElement('option');
        opt.value = `Brgy. ${b}, Tanauan City, Batangas`;
        opt.textContent = `Brgy. ${b}, Tanauan City, Batangas`;
        brgyEl.appendChild(opt);
      });
    }

    function paint(u) {
      setHtml('profAvatar', HH.avatarHtml(u.full_name, 'xl'));
      setText('profHeaderName', u.full_name);
      setHtml('profHeaderRole', `${rolePill(u.role)} <span class="hh-pill hh-pill-green"><span class="hh-pill-dot"></span>${esc(u.account_status || 'active')}</span>`);
      setText('profHeaderEmail', u.email);
      setText('profHeaderBarangay', u.barangay || '—');
      setText('profHeaderPhone', u.phone || 'No phone on file');
      setText('profHeaderSince', `Member since ${HH.formatDate(u.created_at)}`);
    }

    function fill(u) {
      const map = { profName: u.full_name, profEmail: u.email, profPhone: u.phone || '', profBarangay: u.barangay };
      Object.entries(map).forEach(([id, val]) => {
        const el = document.getElementById(id);
        if (!el) return;
        if (el.tagName === 'SELECT') {
          const match = Array.from(el.options).find((o) => o.value.toLowerCase() === String(val || '').toLowerCase());
          el.value = match ? match.value : '';
        } else {
          el.value = val || '';
        }
      });
      if (HH.syncSelects) HH.syncSelects();
    }

    paint(current);
    fill(current);

    const form = document.getElementById('profileForm');
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = form.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        try {
          const res = await HH.apiFetch('/api/users/profile', {
            method: 'PATCH',
            body: JSON.stringify({
              full_name: document.getElementById('profName').value.trim(),
              phone: document.getElementById('profPhone').value.trim(),
              barangay: document.getElementById('profBarangay').value.trim(),
            }),
          });
          current = { ...current, ...res.data };
          HH.setSession(current, HH.getToken());
          paint(current);
          paintShell(current);
          if (onSaved) onSaved(current);
          HH.showToast('Profile updated successfully.');
        } catch (err) {
          HH.showToast(err.message, 'danger');
        } finally {
          submitBtn.disabled = false;
        }
      });
    }

    const pwdForm = document.getElementById('pwdForm');
    if (pwdForm) {
      pwdForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const next = document.getElementById('pwdNew').value;
        if (next !== document.getElementById('pwdConfirm').value) {
          HH.showToast('New passwords do not match.', 'danger');
          return;
        }
        const submitBtn = pwdForm.querySelector('[type="submit"]');
        submitBtn.disabled = true;
        try {
          await HH.apiFetch('/api/users/profile', {
            method: 'PATCH',
            body: JSON.stringify({
              full_name: current.full_name,
              phone: current.phone || '',
              barangay: current.barangay,
              current_password: document.getElementById('pwdCurrent').value,
              new_password: next,
            }),
          });
          pwdForm.reset();
          HH.showToast('Password updated successfully.');
        } catch (err) {
          HH.showToast(err.message, 'danger');
        } finally {
          submitBtn.disabled = false;
        }
      });
    }
  }

  function bindMarkAllRead(buttonId, reload) {
    const b = document.getElementById(buttonId);
    if (!b) return;
    b.addEventListener('click', async () => {
      try {
        await HH.apiFetch('/api/notifications/read-all', { method: 'PATCH' });
        HH.showToast('All notifications marked as read.');
        await reload();
      } catch (err) {
        HH.showToast(err.message, 'danger');
      }
    });
  }

  window.HHUI = {
    show,
    initSections,
    paintShell,
    greeting,
    firstName,
    todayLabel,
    timeAgo,
    compactPeso,
    plural,
    btn,
    linkBtn,
    empty,
    skeleton,
    setHtml,
    setText,
    setBadge,
    chips,
    rolePill,
    stars,
    stepper,
    bookingCard,
    equipmentCard,
    userCard,
    paymentCard,
    reviewCard,
    notifItem,
    notifFeed,
    loadNotifications,
    auditItem,
    monthlySeries,
    barChart,
    breakdown,
    initProfile,
    bindMarkAllRead,
  };
  window.switchSection = show;
})();
