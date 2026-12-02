import { AuthModel } from '../models/AuthModel.js';
import { CartModel } from '../models/CartModel.js';
import { StoreModel } from '../models/StoreModel.js';
import { LayoutView, getBasePath, escapeHtml } from '../views/LayoutView.js';

/**
 * AppController - Controlador global compartido entre todas las páginas
 */
export const AppController = {
  init() {
    this.syncCartBadge();
    this.syncAuthNavbar();
    this.setupAccessibility();
    this.setupLocationSelector();
    this.setupGlobalSearch();
    this.setupNewsletter();

    window.addEventListener('cartUpdated', () => this.syncCartBadge());
    window.addEventListener('authUpdated', () => this.syncAuthNavbar());
  },

  setupAccessibility() {
    // Enlace de salto: asegura movimiento de foco real al contenido principal
    document.querySelectorAll('.skip-link').forEach((link) => {
      link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('href')?.replace(/^#/, '');
        const target = targetId ? document.getElementById(targetId) : null;
        if (target) {
          e.preventDefault();
          target.setAttribute('tabindex', '-1');
          target.focus({ preventScroll: false });
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    // Activar con barra espaciadora (Space) en controles ARIA role="button" y enlaces visuales tipo botón
    document.addEventListener('keydown', (e) => {
      if (e.key !== ' ' && e.key !== 'Spacebar') return;
      const el = document.activeElement;
      if (!el) return;
      const isActionLink =
        el.tagName === 'A' &&
        (el.getAttribute('role') === 'button' ||
          el.classList.contains('btn') ||
          el.classList.contains('cart-nav-btn') ||
          el.classList.contains('auth-nav-pill'));
      const isCustomButton = el.tagName !== 'BUTTON' && el.tagName !== 'INPUT' && el.tagName !== 'SELECT' && el.tagName !== 'TEXTAREA' && el.getAttribute('role') === 'button';

      if (isActionLink || isCustomButton) {
        e.preventDefault();
        el.click();
      }
    });
  },

  syncCartBadge() {
    LayoutView.updateCartBadge(CartModel.getTotalCount());
  },

  syncAuthNavbar() {
    const user = AuthModel.getUser();
    LayoutView.renderAuthNavbar(user, () => {
      AuthModel.logout();
      LayoutView.showToast('Sesión cerrada correctamente.');
      if (
        window.location.pathname.endsWith('admin.html') ||
        window.location.pathname.includes('/admin/') ||
        window.location.pathname.endsWith('checkout.html')
      ) {
        window.location.href = `${getBasePath()}index.html`;
      } else {
        window.location.reload();
      }
    });
  },

  handleAddToCart(product, quantity = 1) {
    const res = CartModel.addItem(product, quantity);
    if (res.capped) {
      LayoutView.showToast(`Llegaste al límite de stock (${res.maxStock}) de ${res.nombre}`, 'warning');
    } else {
      LayoutView.showToast(`"${res.nombre}" agregado a tu carrito.`);
    }
  },

  setupLocationSelector() {
    const locModal = document.getElementById('locationModal');
    const locTrigger = document.getElementById('currentLocationBtn');

    const syncUiWithStore = (store) => {
      const city = StoreModel.getSelectedCity() || store?.ciudad;
      const storeMatchesCity =
        store && store.ciudad.split(',')[0].trim().toLowerCase() === city.split(',')[0].trim().toLowerCase();
      LayoutView.updateLocationLabel(city, storeMatchesCity ? store.descripcion : '');

      document.querySelectorAll('[data-select-store]').forEach((btn) => {
        const code = btn.getAttribute('data-select-store');
        const isActive = store && String(store.codigo) === String(code);
        btn.classList.toggle('btn-success', Boolean(isActive));
        btn.classList.toggle('btn-coral', !isActive);
        btn.innerHTML = isActive
          ? '<i class="bi bi-check-circle-fill me-1" aria-hidden="true"></i> Tienda Seleccionada'
          : '<i class="bi bi-shop me-1" aria-hidden="true"></i> Seleccionar para Retiro';
      });

      if (locModal) {
        locModal.querySelectorAll('.location-option-btn').forEach((btn) => {
          const btnStore = btn.getAttribute('data-store');
          const btnCity = btn.getAttribute('data-city');
          const isMatch = btnStore
            ? btnStore === store?.codigo && btnCity === city
            : btnCity === city;
          btn.classList.toggle('active', Boolean(isMatch));
          const subText = btn.querySelector('.small');
          if (subText) {
            subText.classList.toggle('text-light', Boolean(isMatch));
            subText.classList.toggle('text-muted', !isMatch);
          }
          const badge = btn.querySelector('.badge');
          if (badge) {
            badge.className = `badge ${isMatch ? 'bg-light text-dark' : btnStore ? 'bg-success-subtle text-success' : 'bg-info-subtle text-dark'}`;
            badge.textContent = isMatch ? 'Activa' : btnStore ? '24h' : 'Envío';
          }
        });
      }
    };

    let stores = StoreModel.getDefaultStores();
    let cities = StoreModel.getDefaultCities();
    syncUiWithStore(StoreModel.getSelectedStore(stores));

    const bindStoreButtons = () => {
      document.querySelectorAll('[data-select-store]').forEach((btn) => {
        if (btn.dataset.storeBound === '1') return;
        btn.dataset.storeBound = '1';
        btn.addEventListener('click', () => {
          const codigo = btn.getAttribute('data-select-store');
          const chosen = StoreModel.setSelectedStore({ codigo }, stores);
          syncUiWithStore(chosen);
          LayoutView.showToast(`Tienda seleccionada: ${chosen.descripcion} (${chosen.ciudad})`);
        });
      });
    };
    bindStoreButtons();

    const renderLocationOptions = () => {
      if (!locModal) return;
      const listGroup = locModal.querySelector('.list-group');
      if (!listGroup) return;
      const activeStore = StoreModel.getSelectedStore(stores);
      const activeCity = StoreModel.getSelectedCity();

      const storeButtonsHtml = stores
        .map((s) => {
          const isActive = activeStore?.codigo === s.codigo && activeCity === s.ciudad;
          return `
            <button type="button" class="list-group-item list-group-item-action py-3 location-option-btn ${isActive ? 'active' : ''}" data-city="${escapeHtml(s.ciudad)}" data-store="${escapeHtml(s.codigo)}">
              <div class="d-flex justify-content-between align-items-center gap-2">
                <div>
                  <strong>${escapeHtml(s.descripcion)}</strong> · ${escapeHtml(s.ciudad)}
                  <div class="small ${isActive ? 'text-light' : 'text-muted'}">${escapeHtml(s.direccion)} · ${escapeHtml(s.horario || 'Retiro disponible')}</div>
                </div>
                <span class="badge ${isActive ? 'bg-light text-dark' : 'bg-success-subtle text-success'}">${isActive ? 'Activa' : `${s.tiempoEntregaHoras || 24}h`}</span>
              </div>
            </button>
          `;
        })
        .join('');

      const coveredCityCodes = new Set(stores.map((s) => String(s.ciudadCodigo || '').toUpperCase()));
      const coveredCityNames = new Set(stores.map((s) => String(s.ciudad || '').split(',')[0].trim().toLowerCase()));
      const extraCitiesHtml = (cities || [])
        .filter((c) => {
          const code = String(c.codigo || '').toUpperCase();
          const first = String(c.nombre || '').split(',')[0].trim().toLowerCase();
          return !coveredCityCodes.has(code) && !coveredCityNames.has(first);
        })
        .map((c) => {
          const isActive = activeCity.toLowerCase() === String(c.nombre || '').toLowerCase();
          return `
            <button type="button" class="list-group-item list-group-item-action py-3 location-option-btn ${isActive ? 'active' : ''}" data-city="${escapeHtml(c.nombre)}" data-store="">
              <div class="d-flex justify-content-between align-items-center gap-2">
                <div>
                  <strong>${escapeHtml(c.nombre)}</strong>${c.provincia ? ` · ${escapeHtml(c.provincia)}` : ''}
                  <div class="small ${isActive ? 'text-light' : 'text-muted'}">Cobertura de envío a domicilio (${c.tiempoEntregaHoras || 24}h)</div>
                </div>
                <span class="badge ${isActive ? 'bg-light text-dark' : 'bg-info-subtle text-dark'}">${isActive ? 'Activa' : 'Envío'}</span>
              </div>
            </button>
          `;
        })
        .join('');

      listGroup.innerHTML = storeButtonsHtml + extraCitiesHtml;
    };

    if (locModal) {
      renderLocationOptions();

      locModal.addEventListener('hidden.bs.modal', () => {
        if (locTrigger && typeof locTrigger.focus === 'function') {
          locTrigger.focus();
        }
      });

      locModal.addEventListener('click', (e) => {
        const btn = e.target.closest('.location-option-btn');
        if (!btn) return;
        const selectedCity = btn.getAttribute('data-city');
        const selectedCode = btn.getAttribute('data-store') || null;
        const chosen = StoreModel.setSelectedStore(
          { codigo: selectedCode, city: selectedCity },
          stores
        );
        syncUiWithStore(chosen);
        if (document.activeElement === btn) btn.blur();
        if (window.bootstrap) {
          const instance = window.bootstrap.Modal.getInstance(locModal);
          if (instance) instance.hide();
        }
        LayoutView.showToast(
          selectedCode
            ? `Ubicación y tienda actualizadas: ${chosen.descripcion} (${selectedCity})`
            : `Ciudad de entrega actualizada: ${selectedCity}`
        );
      });
    }

    Promise.all([StoreModel.fetchStores(), StoreModel.fetchCities()]).then(([liveStores, liveCities]) => {
      if (Array.isArray(liveStores) && liveStores.length > 0) stores = liveStores;
      if (Array.isArray(liveCities) && liveCities.length > 0) cities = liveCities;
      if (locModal && !locModal.classList.contains('show')) {
        renderLocationOptions();
      }
      syncUiWithStore(StoreModel.getSelectedStore(stores));
    });
  },

  setupGlobalSearch() {
    const searchForm = document.getElementById('headerSearchForm');
    if (!searchForm) return;
    searchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('headerSearchInput');
      const q = input ? input.value.trim() : '';
      const base = getBasePath();
      window.location.href = q ? `${base}catalogo.html?q=${encodeURIComponent(q)}` : `${base}catalogo.html`;
    });
  },

  setupNewsletter() {
    const form = document.getElementById('footerNewsletterForm');
    if (!form) return;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletterEmail');
      const errorMsg = document.getElementById('newsletterError');
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!input.value.trim() || !emailRegex.test(input.value.trim())) {
        input.classList.add('is-invalid');
        input.setAttribute('aria-invalid', 'true');
        if (errorMsg) errorMsg.style.display = 'block';
        input.focus();
      } else {
        input.classList.remove('is-invalid');
        input.setAttribute('aria-invalid', 'false');
        if (errorMsg) errorMsg.style.display = 'none';
        input.value = '';
        LayoutView.showToast('¡Gracias por suscribirte al boletín FerroCasa!');
      }
    });
  },
};

document.addEventListener('DOMContentLoaded', () => {
  AppController.init();
});
