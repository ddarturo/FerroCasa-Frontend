import { AuthModel } from '../models/AuthModel.js';
import { CartModel } from '../models/CartModel.js';
import { LayoutView, getBasePath } from '../views/LayoutView.js';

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
    const savedCity = localStorage.getItem('ferrocasa_city') || 'Quito, Pichincha';
    LayoutView.updateLocationLabel(savedCity);

    if (!locModal) return;

    locModal.addEventListener('hidden.bs.modal', () => {
      if (locTrigger && typeof locTrigger.focus === 'function') {
        locTrigger.focus();
      }
    });

    locModal.querySelectorAll('.location-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const selected = btn.getAttribute('data-city');
        localStorage.setItem('ferrocasa_city', selected);
        LayoutView.updateLocationLabel(selected);
        if (document.activeElement === btn) btn.blur();
        if (window.bootstrap) {
          const instance = window.bootstrap.Modal.getInstance(locModal);
          if (instance) instance.hide();
        }
        LayoutView.showToast(`Ubicación actualizada a: ${selected}`);
      });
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
