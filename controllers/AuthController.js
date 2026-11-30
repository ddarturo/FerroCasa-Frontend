import { AuthModel } from '../models/AuthModel.js';
import { OrderModel } from '../models/OrderModel.js';
import { AuthView } from '../views/AuthView.js';
import { LayoutView } from '../views/LayoutView.js';

const ALLOWED_REDIRECT_PAGES = new Set([
  'index.html',
  'catalogo.html',
  'producto-detalle.html',
  'carrito.html',
  'checkout.html',
  'confirmacion.html',
  'admin.html',
  'nosotros.html',
  'contacto.html',
]);

function getSafeRedirectTarget(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^[a-zA-Z]+:/.test(trimmed) || trimmed.startsWith('//') || trimmed.includes('\\')) {
    return null;
  }
  const [pagePart, queryPart] = trimmed.split('?');
  const normalized = pagePart.replace(/^\.?\//, '');
  if (!ALLOWED_REDIRECT_PAGES.has(normalized)) return null;
  return queryPart ? `${normalized}?${queryPart}` : normalized;
}

/**
 * AuthController - Controla login.html (Login, Registro y Panel de Cuenta / Mis Pedidos)
 */
document.addEventListener('DOMContentLoaded', async () => {
  const authFormsContainer = document.getElementById('authFormsContainer');
  const accountContainer = document.getElementById('accountDashboardContainer');
  const redirectTarget = getSafeRedirectTarget(new URLSearchParams(window.location.search).get('redirect'));

  // Si ya está autenticado, mostrar dashboard de cuenta + Mis Pedidos desde BD
  if (AuthModel.isAuthenticated()) {
    if (authFormsContainer) authFormsContainer.style.display = 'none';
    if (accountContainer) {
      accountContainer.style.display = 'block';
      let orders = [];
      try {
        orders = await OrderModel.getMyOrders();
      } catch (err) {
        LayoutView.showToast(err.message, 'error');
      }
      AuthView.renderAccountDashboard(accountContainer, AuthModel.getUser(), orders, {
        onLogout: () => {
          AuthModel.logout();
          window.location.reload();
        },
      });
    }
    return;
  }

  const loginForm = document.getElementById('loginForm');
  const loginAlert = document.getElementById('loginAlert');
  const registerForm = document.getElementById('registerForm');
  const registerAlert = document.getElementById('registerAlert');
  const authTabsList = document.getElementById('authTabs');

  if (authTabsList) {
    const tabBtns = Array.from(authTabsList.querySelectorAll('[role="tab"]'));
    LayoutView.bindTablistKeyboard(authTabsList, (selectedTab) => {
      const targetPaneId = selectedTab.getAttribute('data-auth-tab');
      tabBtns.forEach((t) => {
        const isSelected = t === selectedTab;
        t.classList.toggle('active', isSelected);
        t.setAttribute('aria-selected', isSelected ? 'true' : 'false');
        const paneId = t.getAttribute('data-auth-tab');
        const pane = paneId ? document.getElementById(paneId) : null;
        if (pane) {
          pane.classList.toggle('show', isSelected);
          pane.classList.toggle('active', isSelected);
          if (isSelected) pane.removeAttribute('hidden');
          else pane.setAttribute('hidden', '');
        }
      });
    });
  }

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    AuthView.hideAlert(loginAlert);
    const identifier = document.getElementById('loginIdentifier').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
      const res = await AuthModel.login(identifier, password);
      LayoutView.showToast(`¡Bienvenido, ${res.user.nombre || res.user.username}!`);
      if (redirectTarget) {
        window.location.href = redirectTarget;
      } else if (res.user.role === 'admin') {
        window.location.href = 'admin.html';
      } else {
        window.location.href = 'catalogo.html';
      }
    } catch (err) {
      AuthView.showAlert(loginAlert, err.message, true);
    }
  });

  registerForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    AuthView.hideAlert(registerAlert);

    const payload = {
      nombre: document.getElementById('regNombre').value.trim(),
      username: document.getElementById('regUsername').value.trim(),
      email: document.getElementById('regEmail').value.trim(),
      cedula: document.getElementById('regCedula').value.trim(),
      telefono: document.getElementById('regTelefono').value.trim(),
      direccion: document.getElementById('regDireccion').value.trim(),
      password: document.getElementById('regPassword').value,
    };

    try {
      await AuthModel.register(payload);
      LayoutView.showToast('¡Cuenta creada e iniciada con éxito!');
      window.location.href = redirectTarget || 'catalogo.html';
    } catch (err) {
      const details = err.details?.map((d) => d.message).join(' ') || '';
      AuthView.showAlert(registerAlert, `${err.message} ${details}`.trim(), true);
    }
  });
});
