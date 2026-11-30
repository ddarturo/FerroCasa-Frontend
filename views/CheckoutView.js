import { escapeHtml } from './LayoutView.js';

/**
 * CheckoutView - Renderiza resumen en checkout, autocompleta cliente autenticado y muestra alertas
 */
export const CheckoutView = {
  renderSummary(items, totals) {
    const itemsList = document.getElementById('checkoutItemsList');
    if (itemsList) {
      itemsList.innerHTML = items
        .map(
          (item) => `
          <div class="d-flex align-items-center gap-2 mb-2 pb-2 border-bottom">
            <img src="${escapeHtml(item.imagen)}" alt="" style="width:48px; height:48px; object-fit:cover; border-radius:4px;">
            <div class="flex-grow-1 small">
              <strong class="d-block text-navy text-truncate" style="max-width:200px;">${escapeHtml(item.nombre)}</strong>
              <span class="text-muted">${item.quantity} x $${Number(item.precio).toFixed(2)}</span>
            </div>
            <strong class="text-navy small">$${(item.quantity * item.precio).toFixed(2)}</strong>
          </div>
        `
        )
        .join('');
    }

    document.getElementById('chkSubtotal').textContent = `$${totals.subtotal.toFixed(2)}`;
    if (totals.discount > 0) {
      document.getElementById('chkDiscountRow').style.display = 'flex';
      document.getElementById('chkDiscount').textContent = `-$${totals.discount.toFixed(2)}`;
    }
    document.getElementById('chkIva').textContent = `$${totals.iva.toFixed(2)}`;
    document.getElementById('chkShipping').textContent =
      totals.shipping === 0 ? 'Gratis' : `$${totals.shipping.toFixed(2)}`;
    document.getElementById('chkTotal').textContent = `$${totals.total.toFixed(2)}`;
  },

  prefillUser(user) {
    if (!user) return;
    const nameField = document.getElementById('custName');
    const idField = document.getElementById('custId');
    const emailField = document.getElementById('custEmail');
    const phoneField = document.getElementById('custPhone');
    const addrField = document.getElementById('shippingAddress');

    if (nameField && !nameField.value && user.nombre) nameField.value = user.nombre;
    if (idField && !idField.value && user.cedula) idField.value = user.cedula;
    if (emailField && !emailField.value && user.email) emailField.value = user.email;
    if (phoneField && !phoneField.value && user.telefono) phoneField.value = user.telefono;
    if (addrField && !addrField.value && user.direccion) addrField.value = user.direccion;
  },

  showAuthRequiredBanner() {
    const main = document.getElementById('main-content');
    if (!main) return;
    main.innerHTML = `
      <div class="container py-5">
        <div class="card border-0 shadow-sm p-5 text-center mx-auto" style="max-width: 620px; border-top: 6px solid var(--coral);">
          <i class="bi bi-shield-lock-fill fs-1 mb-3" style="color: var(--coral);" aria-hidden="true"></i>
          <h1 class="h3 text-navy mb-2">Inicio de Sesión Obligatorio</h1>
          <p class="text-muted mb-4" role="alert">
            Por seguridad y facturación electrónica, debes iniciar sesión o registrarte antes de confirmar tu pedido. Tu carrito se mantendrá guardado automáticamente.
          </p>
          <div class="d-flex justify-content-center gap-3 flex-wrap">
            <a href="login.html?redirect=checkout.html" class="btn btn-coral btn-lg">
              <i class="bi bi-box-arrow-in-right me-2" aria-hidden="true"></i>Iniciar Sesión / Registrarme
            </a>
            <a href="carrito.html" class="btn btn-outline-navy btn-lg">Volver al Carrito</a>
          </div>
        </div>
      </div>
    `;
  },

  setSubmitting(isSubmitting) {
    const btn = document.getElementById('btnSubmitOrder');
    if (!btn) return;
    btn.disabled = isSubmitting;
    btn.innerHTML = isSubmitting
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Procesando en PostgreSQL...'
      : '<i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i> Confirmar Pedido y Procesar Pago';
  },
};
