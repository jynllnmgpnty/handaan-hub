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
      Pending: 'bg-warning text-dark',
      Approved: 'bg-info text-dark',
      'Awaiting Payment': 'bg-warning-subtle text-warning-emphasis border border-warning',
      Confirmed: 'bg-primary',
      'Ready for Pickup': 'bg-info text-dark',
      'Out for Delivery': 'bg-info text-dark',
      'Active Rental': 'bg-success',
      Completed: 'bg-success-subtle text-success-emphasis border border-success',
      Rejected: 'bg-danger',
      Cancelled: 'bg-secondary',
      Unpaid: 'bg-secondary',
      'Pending Verification': 'bg-warning text-dark',
      Verified: 'bg-success',
      Refunded: 'bg-dark',
      approved: 'bg-success',
      pending: 'bg-warning text-dark',
      rejected: 'bg-danger',
      inactive: 'bg-secondary',
      active: 'bg-success',
      suspended: 'bg-danger',
      open: 'bg-warning text-dark',
      reviewed: 'bg-info text-dark',
      resolved: 'bg-success',
      dismissed: 'bg-secondary',
    };
    const cls = map[status] || 'bg-secondary';
    return `<span class="badge rounded-pill ${cls}">${escapeHtml(status)}</span>`;
  }

  async function apiFetch(url, options = {}) {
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
            <div class="modal-content rounded-4 border-0 shadow">
              <div class="modal-header border-0 pb-0">
                <h5 class="modal-title fw-bold" id="hhConfirmTitle"></h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
              </div>
              <div class="modal-body text-secondary" id="hhConfirmMessage"></div>
              <div class="modal-footer border-0 pt-0">
                <button type="button" class="btn btn-light rounded-3" data-bs-dismiss="modal">Cancel</button>
                <button type="button" class="btn rounded-3" id="hhConfirmOkBtn"></button>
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
      okBtn.className = `btn rounded-3 ${confirmBtnClass}`;

      const modal = new bootstrap.Modal(modalEl);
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
        <button type="button" id="navLogoutBtn" class="btn btn-outline-secondary btn-sm px-3">Logout</button>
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

  window.HH = {
    getToken,
    getUser,
    setSession,
    clearSession,
    escapeHtml,
    formatPeso,
    formatDate,
    statusBadge,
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
