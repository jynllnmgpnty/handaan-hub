(function () {
  const TOKEN_KEY = 'hh_token';
  const USER_KEY = 'hh_user';

  function getToken() {
    return localStorage.getItem(TOKEN_KEY);
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(user, token) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatPeso(amount) {
    const num = Number(amount) || 0;
    return '₱' + num.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr).slice(0, 10);
    return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function statusBadge(status) {
    const map = {
      Pending: 'amber',
      Approved: 'blue',
      'Awaiting Payment': 'amber',
      Confirmed: 'indigo',
      'Ready for Pickup': 'cyan',
      'Out for Delivery': 'cyan',
      'Active Rental': 'pink',
      Completed: 'green',
      Rejected: 'red',
      Cancelled: 'gray',
      Unpaid: 'gray',
      'Pending Verification': 'amber',
      Verified: 'green',
      Refunded: 'gray',
      approved: 'green',
      pending: 'amber',
      rejected: 'red',
      inactive: 'gray',
      active: 'green',
      suspended: 'red',
      open: 'amber',
      reviewed: 'blue',
      resolved: 'green',
      dismissed: 'gray',
    };
    const tone = map[status] || 'gray';
    const raw = String(status || '');
    const label = raw.charAt(0).toUpperCase() + raw.slice(1);
    return `<span class="hh-pill hh-pill-${tone}"><span class="hh-pill-dot"></span>${escapeHtml(label)}</span>`;
  }

  let activeFetches = 0;
  let loaderHolds = 0;
  let windowLoaded = false;
  let initialLoadCompleted = false;

  async function apiFetch(url, options = {}) {
    activeFetches += 1;
    try {
      const headers = new Headers(options.headers || {});
      const token = getToken();
      if (token && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }

      const res = await fetch(url, {
        ...options,
        headers,
        credentials: 'same-origin',
      });

      const data = await res.json().catch(() => ({
        success: false,
        message: 'Invalid server response.',
      }));

      if (!res.ok) {
        const err = new Error(data.message || `Request failed (${res.status})`);
        err.status = res.status;
        err.data = data;
        throw err;
      }

      return data;
    } finally {
      activeFetches = Math.max(0, activeFetches - 1);
      if (!initialLoadCompleted) tryHideInitialLoader();
    }
  }

  function ensureToastContainer() {
    let container = document.getElementById('hhToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'hhToastContainer';
      container.className = 'toast-container position-fixed bottom-0 end-0 p-3';
      container.style.zIndex = '1090';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'success') {
    const container = ensureToastContainer();
    const bgClass =
      type === 'danger' || type === 'error'
        ? 'text-bg-danger'
        : type === 'warning'
        ? 'text-bg-warning'
        : 'text-bg-success';

    const toastEl = document.createElement('div');
    toastEl.className = `toast align-items-center ${bgClass} border-0`;
    toastEl.setAttribute('role', 'alert');
    toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body fw-medium">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    `;
    container.appendChild(toastEl);
    const toast = new bootstrap.Toast(toastEl, { delay: 3800 });
    toast.show();
    toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
  }

  function confirmAction(title, message, confirmLabel = 'Confirm', confirmBtnClass = 'btn-danger') {
    return new Promise((resolve) => {
      let modalEl = document.getElementById('hhConfirmModal');
      if (!modalEl) {
        modalEl = document.createElement('div');
        modalEl.id = 'hhConfirmModal';
        modalEl.className = 'modal fade';
        modalEl.tabIndex = -1;
        modalEl.innerHTML = `
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content rounded-4 shadow">
              <div class="modal-header border-0 pb-1">
                <div class="d-flex align-items-center gap-2">
                  <span class="stat-tile-icon tone-red" style="width:34px;height:34px;font-size:0.95rem;"><i class="bi bi-exclamation-triangle"></i></span>
                  <h5 class="modal-title fw-bold mb-0" id="hhConfirmTitle"></h5>
                </div>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body text-secondary pt-2" id="hhConfirmMessage"></div>
              <div class="modal-footer border-0 pt-0 gap-2">
                <button type="button" class="d-btn d-btn-ghost d-btn-lg" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="d-btn d-btn-danger d-btn-lg" id="hhConfirmOkBtn"></button>
              </div>
            </div>
          </div>
        `;
        document.body.appendChild(modalEl);
      }

      document.getElementById('hhConfirmTitle').textContent = title;
      document.getElementById('hhConfirmMessage').textContent = message;
      const okBtn = document.getElementById('hhConfirmOkBtn');
      okBtn.textContent = confirmLabel;
      const mappedClass = confirmBtnClass === 'btn-success'
        ? 'd-btn d-btn-success d-btn-lg'
        : confirmBtnClass === 'btn-warning'
        ? 'd-btn d-btn-primary d-btn-lg'
        : 'd-btn d-btn-danger d-btn-lg';
      okBtn.className = mappedClass;

      const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
      let settled = false;

      const onConfirm = () => {
        settled = true;
        modal.hide();
        resolve(true);
      };

      const onHide = () => {
        okBtn.removeEventListener('click', onConfirm);
        modalEl.removeEventListener('hidden.bs.modal', onHide);
        if (!settled) resolve(false);
      };

      okBtn.addEventListener('click', onConfirm);
      modalEl.addEventListener('hidden.bs.modal', onHide);
      modal.show();
    });
  }

  function dashboardPathForRole(role) {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'lender') return '/lender/dashboard';
    return '/host/dashboard';
  }

  async function logout() {
    const confirmed = await confirmAction(
      'Log out of Handaan Hub?',
      'Are you sure you want to end your current session?',
      'Yes, Log Out',
      'btn-danger'
    );
    if (!confirmed) return;
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network error on logout
    }
    clearSession();
    window.location.href = '/login';
  }

  async function syncAuthNav() {
    const authNav = document.getElementById('authNavArea');
    if (!authNav) return;

    let user = getUser();
    if (getToken() && !user) {
      try {
        const res = await apiFetch('/api/auth/me');
        user = res.data.user;
        setSession(user, getToken());
      } catch {
        clearSession();
        user = null;
      }
    }

    if (user) {
      authNav.innerHTML = `
        <a href="${dashboardPathForRole(user.role)}" class="btn btn-terracotta btn-sm px-3">
          <i class="bi bi-speedometer2 me-1"></i> Dashboard
        </a>
        <button type="button" id="navLogoutBtn" class="d-btn d-btn-logout rounded-pill px-3 py-1" style="font-size:0.82rem;">
          <i class="bi bi-box-arrow-right"></i> Log Out
        </button>
      `;
      document.getElementById('navLogoutBtn').addEventListener('click', logout);
    } else {
      authNav.innerHTML = `
        <a href="/login" class="btn btn-outline-terracotta btn-sm px-3">Login</a>
        <a href="/register" class="btn btn-terracotta btn-sm px-3">Register</a>
      `;
    }
  }

  async function requireAuth(allowedRoles = []) {
    try {
      const res = await apiFetch('/api/auth/me');
      const user = res.data.user;
      setSession(user, getToken());
      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        window.location.href = dashboardPathForRole(user.role);
        return null;
      }
      return user;
    } catch {
      clearSession();
      window.location.href = '/login';
      return null;
    }
  }

  function avatarHtml(name, size = '') {
    const colors = ['#3b82f6', '#f4729b', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];
    const str = String(name || 'U').trim();
    const parts = str.split(/\s+/);
    const initials = (parts[0]?.[0] || 'U') + (parts[1]?.[0] || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    const bg = colors[Math.abs(hash) % colors.length];
    const sizeCls = size ? ` dash-avatar-${size}` : '';
    return `<span class="dash-avatar${sizeCls}" style="background:${bg};">${escapeHtml(initials.toUpperCase())}</span>`;
  }

  function renderAreaChart(containerId, points = [], labels = []) {
    const el = document.getElementById(containerId);
    if (!el) return;
    const vals = points.length ? points : [120, 240, 210, 390, 610, 560, 780];
    const lbls = labels.length ? labels : ['Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const max = Math.max(...vals, 1);
    const w = 520;
    const h = 175;
    const padX = 24;
    const padY = 18;
    const stepX = (w - padX * 2) / Math.max(vals.length - 1, 1);

    const coords = vals.map((v, i) => {
      const x = padX + i * stepX;
      const y = h - padY - ((v / max) * (h - padY * 2));
      return [x, y];
    });

    const linePath = coords.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const areaPath = `${linePath} L${coords[coords.length - 1][0].toFixed(1)},${h - padY} L${coords[0][0].toFixed(1)},${h - padY} Z`;

    const gridLines = [0.25, 0.5, 0.75, 1].map((r) => {
      const gy = h - padY - r * (h - padY * 2);
      return `<line x1="${padX}" y1="${gy}" x2="${w - padX}" y2="${gy}" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
    }).join('');

    const xLabels = lbls.map((l, i) => {
      const x = padX + i * stepX;
      return `<text x="${x}" y="${h - 2}" fill="#6b7280" font-size="10" text-anchor="middle">${escapeHtml(l)}</text>`;
    }).join('');

    el.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" width="100%" height="180" preserveAspectRatio="none">
        <defs>
          <linearGradient id="hhChartGrad-${containerId}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#f4729b" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#f4729b" stop-opacity="0.0"/>
          </linearGradient>
        </defs>
        ${gridLines}
        <path d="${areaPath}" fill="url(#hhChartGrad-${containerId})" />
        <path d="${linePath}" fill="none" stroke="#ff6b8b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        ${coords.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff" stroke="#ff6b8b" stroke-width="2" />`).join('')}
        ${xLabels}
      </svg>
    `;
  }

  /* ------------------------------------------------ Global Animated Loader */
  const loaderStartedAt = Date.now();
  let loaderTimer = null;

  function ensureLoader() {
    let el = document.getElementById('hhPageLoader');
    if (!el && document.body) {
      el = document.createElement('div');
      el.id = 'hhPageLoader';
      el.className = 'hh-loader';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.innerHTML = `
        <div class="hh-loader-emblem">
          <div class="hh-loader-ring"></div>
          <div class="hh-loader-glow"></div>
          <img class="hh-loader-logo" src="/images/handaan-hub-mark.svg" alt="Handaan Hub" />
        </div>
        <div class="hh-loader-brand">HANDAAN HUB</div>
        <div class="hh-loader-bar"><span></span></div>
        <div class="hh-loader-text" id="hhLoaderText">Loading Handaan Hub…</div>
      `;
      document.body.prepend(el);
    }
    return el;
  }

  function showLoader(message = 'Loading Handaan Hub…') {
    const el = ensureLoader();
    if (!el) return;
    const txt = document.getElementById('hhLoaderText');
    if (txt) txt.textContent = message;
    el.classList.remove('hh-loader-hidden');
  }

  function hideLoader(immediate = false) {
    const el = document.getElementById('hhPageLoader');
    if (!el) return;
    if (loaderTimer) {
      clearTimeout(loaderTimer);
      loaderTimer = null;
    }
    if (immediate) {
      el.classList.add('hh-loader-hidden');
      return;
    }
    const elapsed = Date.now() - loaderStartedAt;
    const wait = Math.max(0, 380 - elapsed);
    loaderTimer = setTimeout(() => {
      el.classList.add('hh-loader-hidden');
    }, wait);
  }

  function holdLoader(message) {
    loaderHolds += 1;
    if (message) showLoader(message);
  }

  function releaseLoader() {
    loaderHolds = Math.max(0, loaderHolds - 1);
    tryHideInitialLoader();
  }

  function tryHideInitialLoader() {
    if (initialLoadCompleted) return;
    if (!windowLoaded || loaderHolds > 0 || activeFetches > 0) return;
    if (loaderTimer) clearTimeout(loaderTimer);
    loaderTimer = setTimeout(() => {
      if (loaderHolds > 0 || activeFetches > 0) return;
      initialLoadCompleted = true;
      hideLoader(false);
    }, 120);
  }

  // Mount immediately when script executes so every page shows the animated loader
  if (document.body) {
    ensureLoader();
  } else {
    document.addEventListener('DOMContentLoaded', ensureLoader, { once: true });
  }

  // Only fade out once window is loaded AND all held/in-flight initial data finishes
  window.addEventListener('load', () => {
    windowLoaded = true;
    tryHideInitialLoader();
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) {
      initialLoadCompleted = true;
      hideLoader(true);
    }
  });
  // Safety fallback if a network request stalls indefinitely
  setTimeout(() => {
    initialLoadCompleted = true;
    hideLoader(true);
  }, 15000);

  // Show loader on internal page navigation clicks
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    if (
      !href ||
      href.startsWith('#') ||
      href.startsWith('javascript:') ||
      link.target === '_blank' ||
      link.hasAttribute('download') ||
      link.hasAttribute('data-section') ||
      link.hasAttribute('data-bs-toggle') ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey
    ) {
      return;
    }
    try {
      const url = new URL(href, window.location.origin);
      if (url.origin === window.location.origin && url.pathname !== window.location.pathname) {
        showLoader('Loading page…');
      }
    } catch {
      // Ignore malformed hrefs
    }
  });

  /* --------------------------------------- Global Custom Dark Dropdowns */
  function enhanceSelect(select) {
    if (!select || select.dataset.hhEnhanced === '1' || select.multiple) return;
    select.dataset.hhEnhanced = '1';

    const wrap = document.createElement('div');
    const isSm = select.classList.contains('form-select-sm');
    wrap.className = `hh-select${isSm ? ' hh-select-sm' : ''}`;
    if (select.style.minWidth) wrap.style.minWidth = select.style.minWidth;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'hh-select-trigger';
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = `
      <span class="text-truncate hh-sel-label"></span>
      <i class="bi bi-chevron-down hh-select-chevron"></i>
    `;

    const menu = document.createElement('div');
    menu.className = 'hh-select-menu';
    menu.innerHTML = `
      <div class="hh-select-search d-none">
        <div class="dash-search-wrap">
          <i class="bi bi-search"></i>
          <input type="text" class="form-control form-control-sm hh-sel-search" placeholder="Search options…" autocomplete="off" />
        </div>
      </div>
      <div class="hh-select-list"></div>
    `;

    select.parentNode.insertBefore(wrap, select);
    wrap.appendChild(select);
    select.style.display = 'none';
    wrap.appendChild(trigger);
    wrap.appendChild(menu);

    const labelEl = trigger.querySelector('.hh-sel-label');
    const searchBox = menu.querySelector('.hh-select-search');
    const searchInput = menu.querySelector('.hh-sel-search');
    const listEl = menu.querySelector('.hh-select-list');

    function syncLabel() {
      const opt = select.options[select.selectedIndex] || select.options[0];
      if (!opt) {
        labelEl.textContent = 'Select…';
        labelEl.classList.add('placeholder-text');
        return;
      }
      labelEl.textContent = opt.textContent;
      labelEl.classList.toggle('placeholder-text', opt.value === '' && select.required);
    }

    function renderOptions(filter = '') {
      const q = filter.trim().toLowerCase();
      const opts = Array.from(select.options);
      searchBox.classList.toggle('d-none', opts.length < 8);
      const filtered = opts.filter((o) => o.textContent.toLowerCase().includes(q));
      if (!filtered.length) {
        listEl.innerHTML = '<div class="text-center small text-secondary py-2">No matching option</div>';
        return;
      }
      listEl.innerHTML = filtered.map((o) => {
        const isSel = o.value === select.value;
        return `
          <button type="button" class="hh-select-option ${isSel ? 'selected' : ''}" data-value="${escapeHtml(o.value)}">
            <span class="text-truncate">${escapeHtml(o.textContent)}</span>
            ${isSel ? '<i class="bi bi-check-lg flex-shrink-0"></i>' : ''}
          </button>`;
      }).join('');
    }

    function setOpen(open) {
      if (open) {
        document.querySelectorAll('.hh-select.open').forEach((other) => {
          if (other !== wrap) other.classList.remove('open');
        });
      }
      wrap.classList.toggle('open', open);
      trigger.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        searchInput.value = '';
        renderOptions('');
        if (!searchBox.classList.contains('d-none')) {
          setTimeout(() => searchInput.focus(), 10);
        }
      }
    }

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!wrap.classList.contains('open'));
    });

    searchInput.addEventListener('input', (e) => renderOptions(e.target.value));

    listEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.hh-select-option');
      if (!btn) return;
      select.value = btn.dataset.value;
      syncLabel();
      setOpen(false);
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });

    select.addEventListener('change', syncLabel);

    const optObserver = new MutationObserver(() => {
      syncLabel();
      if (wrap.classList.contains('open')) renderOptions(searchInput.value);
    });
    optObserver.observe(select, { childList: true, subtree: true });

    const form = select.closest('form');
    if (form) {
      form.addEventListener('reset', () => setTimeout(syncLabel, 0));
    }

    select._hhSync = syncLabel;
    syncLabel();
  }

  function enhanceSelects(root = document) {
    root.querySelectorAll('select.form-select').forEach(enhanceSelect);
  }

  function syncSelects() {
    document.querySelectorAll('select[data-hh-enhanced="1"]').forEach((s) => {
      if (typeof s._hhSync === 'function') s._hhSync();
    });
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.hh-select')) {
      document.querySelectorAll('.hh-select.open').forEach((el) => el.classList.remove('open'));
    }
  });

  document.addEventListener('shown.bs.modal', () => {
    enhanceSelects();
    syncSelects();
  });

  document.addEventListener('DOMContentLoaded', () => {
    enhanceSelects();
    const domObs = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (node.nodeType === 1) {
            if (node.matches && node.matches('select.form-select')) enhanceSelect(node);
            else if (node.querySelectorAll) enhanceSelects(node);
          }
        }
      }
    });
    if (document.body) domObs.observe(document.body, { childList: true, subtree: true });
  });

  window.HH = {
    getToken,
    getUser,
    setSession,
    clearSession,
    escapeHtml,
    formatPeso,
    formatDate,
    statusBadge,
    avatarHtml,
    renderAreaChart,
    showLoader,
    hideLoader,
    holdLoader,
    releaseLoader,
    enhanceSelects,
    syncSelects,
    apiFetch,
    showToast,
    confirmAction,
    dashboardPathForRole,
    logout,
    syncAuthNav,
    requireAuth,
  };

  document.addEventListener('DOMContentLoaded', syncAuthNav);
})();
