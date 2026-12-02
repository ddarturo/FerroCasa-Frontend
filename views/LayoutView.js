/**
 * LayoutView - Utilidades globales de UI, escape XSS, Toast accesible y barra de sesión
 */
export function getBasePath() {
  if (typeof window !== 'undefined' && window.location.pathname.includes('/admin/')) {
    return '../';
  }
  return '';
}

export function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>'"]/g, (tag) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    "'": '&#39;',
    '"': '&quot;',
  })[tag] || tag);
}

/**
 * Renderiza barra de paginación reutilizable (WCAG 2.2 AA) debajo de tablas administrativas
 */
export function renderTablePagination(
  containerEl,
  { page = 1, pageSize = 10, totalItems = 0, itemLabel = 'registros', onPageChange }
) {
  if (!containerEl) return;
  if (!totalItems || totalItems <= 0) {
    containerEl.innerHTML = '';
    containerEl.style.display = 'none';
    return;
  }

  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  const pages = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (safePage > 3) pages.push('...');
    for (let i = Math.max(2, safePage - 1); i <= Math.min(totalPages - 1, safePage + 1); i++) {
      pages.push(i);
    }
    if (safePage < totalPages - 2) pages.push('...');
    pages.push(totalPages);
  }

  containerEl.style.display = 'flex';
  containerEl.innerHTML = `
    <small class="text-muted">Mostrando <strong>${startIdx}–${endIdx}</strong> de <strong>${totalItems}</strong> ${escapeHtml(itemLabel)}</small>
    ${
      totalPages > 1
        ? `<nav aria-label="Paginación de ${escapeHtml(itemLabel)}" class="d-flex align-items-center gap-1 flex-wrap">
            <button type="button" class="p-btn btn-sm" data-page="${safePage - 1}" ${safePage <= 1 ? 'disabled' : ''} aria-label="Página anterior">&laquo;</button>
            ${pages
              .map((p) =>
                p === '...'
                  ? '<span class="px-1 text-muted small">…</span>'
                  : `<button type="button" class="p-btn btn-sm ${p === safePage ? 'active' : ''}" data-page="${p}" ${p === safePage ? 'aria-current="page"' : ''}>${p}</button>`
              )
              .join('')}
            <button type="button" class="p-btn btn-sm" data-page="${safePage + 1}" ${safePage >= totalPages ? 'disabled' : ''} aria-label="Página siguiente">&raquo;</button>
          </nav>`
        : ''
    }
  `;

  containerEl.querySelectorAll('button[data-page]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = parseInt(btn.getAttribute('data-page'), 10);
      if (!Number.isNaN(target) && target >= 1 && target <= totalPages && target !== safePage) {
        onPageChange(target);
      }
    });
  });
}

export const LayoutView = {
  showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'accessible-toast';
    toast.setAttribute('role', 'status');

    const icon =
      type === 'error'
        ? 'bi-exclamation-octagon-fill'
        : type === 'warning'
          ? 'bi-exclamation-triangle-fill'
          : 'bi-check-circle-fill';
    const iconColor = type === 'error' ? '#ff6b6b' : 'var(--lime)';

    toast.innerHTML = `<i class="bi ${icon}" aria-hidden="true" style="font-size: 1.2rem; color: ${iconColor};"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    setTimeout(() => toast.classList.add('show'), 10);
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 300);
    }, 3500);
  },

  updateCartBadge(count) {
    document.querySelectorAll('.cart-badge, #cartCount').forEach((badge) => {
      badge.textContent = count;
      badge.setAttribute('aria-label', `${count} artículos en el carrito`);
    });
  },

  updateLocationLabel(city, storeName = '') {
    const locLabel = document.getElementById('locationLabel');
    if (locLabel) locLabel.textContent = city;

    const locBtn = document.getElementById('currentLocationBtn');
    if (!locBtn) return;

    let storeSpan = document.getElementById('locationStoreName');
    if (storeName) {
      if (!storeSpan) {
        storeSpan = document.createElement('span');
        storeSpan.id = 'locationStoreName';
        storeSpan.className = 'ms-1 opacity-75 d-none d-md-inline';
        locBtn.appendChild(storeSpan);
      }
      storeSpan.textContent = `· ${storeName}`;
      locBtn.setAttribute('aria-label', `Cambiar ubicación o tienda (${city} - ${storeName})`);
      locBtn.title = `Tienda seleccionada: ${storeName} (${city})`;
    } else {
      if (storeSpan) storeSpan.remove();
      locBtn.setAttribute('aria-label', `Cambiar ubicación de entrega (${city})`);
    }
  },

  renderAuthNavbar(user, onLogout) {
    const navList = document.querySelector('#navbarMain .navbar-nav');
    if (!navList) return;

    // Eliminar elementos previos inyectados dinámicamente
    navList.querySelectorAll('.dynamic-auth-item').forEach((el) => el.remove());

    const cartLi = navList.querySelector('.cart-nav-btn')?.closest('li');

    const base = getBasePath();
    if (user && (user.role === 'admin' || user.roles?.includes('admin'))) {
      const adminLi = document.createElement('li');
      adminLi.className = 'nav-item dynamic-auth-item';
      const isCurrent =
        window.location.pathname.endsWith('admin.html') ||
        window.location.pathname.includes('/admin/');
      adminLi.innerHTML = `
        <a class="nav-link admin-nav-link ${isCurrent ? 'active' : ''}" href="${base}admin.html" ${isCurrent ? 'aria-current="page"' : ''}>
          <i class="bi bi-shield-lock-fill me-1" aria-hidden="true"></i>Admin
        </a>
      `;
      if (cartLi) navList.insertBefore(adminLi, cartLi);
      else navList.appendChild(adminLi);
    }

    const authLi = document.createElement('li');
    authLi.className = 'nav-item dynamic-auth-item ms-lg-1';

    if (!user) {
      authLi.innerHTML = `
        <a class="auth-nav-pill" href="${base}login.html" aria-label="Iniciar sesión o registrarse">
          <i class="bi bi-person-circle" aria-hidden="true"></i>
          <span>Ingresar</span>
        </a>
      `;
    } else {
      const roleLabel = user.role === 'admin' ? 'ADMIN' : 'USER';
      authLi.innerHTML = `
        <div class="dropdown">
          <button class="auth-nav-pill logged-in dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Menú de cuenta de ${escapeHtml(user.username)}">
            <i class="bi bi-person-check-fill" aria-hidden="true"></i>
            <span>${escapeHtml(user.username)}</span>
            <span class="badge ${user.role === 'admin' ? 'badge-role-admin' : 'badge-role-user'} ms-1" style="font-size:0.65rem;">${roleLabel}</span>
          </button>
          <ul class="dropdown-menu dropdown-menu-end shadow-sm">
            <li><span class="dropdown-item-text small text-muted">${escapeHtml(user.email)}</span></li>
            <li><hr class="dropdown-divider"></li>
            <li><a class="dropdown-item" href="${base}login.html"><i class="bi bi-bag-check me-2" aria-hidden="true"></i>Mi Cuenta y Pedidos</a></li>
            ${user.role === 'admin' ? `<li><a class="dropdown-item fw-bold" style="color:var(--coral);" href="${base}admin.html"><i class="bi bi-gear-fill me-2" aria-hidden="true"></i>Panel Admin</a></li>` : ''}
            <li><hr class="dropdown-divider"></li>
            <li><button type="button" class="dropdown-item text-danger" id="btnNavLogout"><i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>Cerrar Sesión</button></li>
          </ul>
        </div>
      `;
    }

    if (cartLi) navList.insertBefore(authLi, cartLi);
    else navList.appendChild(authLi);

    const logoutBtn = document.getElementById('btnNavLogout');
    if (logoutBtn && onLogout) {
      logoutBtn.addEventListener('click', onLogout);
    }
  },

  /**
   * Habilita navegación por teclado (Tab, Flechas, Home/End, Space y Enter) en cualquier role="tablist"
   */
  bindTablistKeyboard(tablistEl, onActivateTab) {
    if (!tablistEl) return;
    const tabs = Array.from(tablistEl.querySelectorAll('[role="tab"]'));
    if (tabs.length === 0) return;

    const activate = (tabEl) => {
      tabs.forEach((t) => t.removeAttribute('tabindex'));
      if (onActivateTab) onActivateTab(tabEl);
    };

    tabs.forEach((tab, idx) => {
      tab.removeAttribute('tabindex');
      tab.addEventListener('click', () => activate(tab));
      tab.addEventListener('keydown', (e) => {
        let targetIdx = null;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          targetIdx = (idx + 1) % tabs.length;
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          targetIdx = (idx - 1 + tabs.length) % tabs.length;
        } else if (e.key === 'Home') {
          targetIdx = 0;
        } else if (e.key === 'End') {
          targetIdx = tabs.length - 1;
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          activate(tab);
          return;
        }

        if (targetIdx !== null) {
          e.preventDefault();
          tabs[targetIdx].focus();
          activate(tabs[targetIdx]);
        }
      });
    });
  },
};
