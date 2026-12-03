import { escapeHtml } from './LayoutView.js';

/**
 * CartView - Renderizado de tabla del carrito, barra de envío y aviso de login obligatorio
 */
export const CartView = {
  render(items, totals, isAuthenticated, handlers) {
    const filledSec = document.getElementById('cartFilledSection');
    const emptySec = document.getElementById('cartEmptySection');
    const tableBody = document.getElementById('cartTableBody');
    const loginNotice = document.getElementById('cartAuthNotice');

    if (!filledSec || !emptySec || !tableBody) return;

    // Guardar qué botón tenía el foco para restaurarlo tras re-renderizar con teclado
    const activeEl = document.activeElement;
    let focusRestore = null;
    if (activeEl && tableBody.contains(activeEl)) {
      const id = activeEl.getAttribute('data-id');
      if (id) {
        const actionClass = ['btn-qty-inc', 'btn-qty-dec', 'btn-remove-item'].find((cls) =>
          activeEl.classList.contains(cls)
        );
        if (actionClass) focusRestore = { actionClass, id };
      }
    }

    if (items.length === 0) {
      filledSec.style.display = 'none';
      emptySec.style.display = 'block';
      if (focusRestore) {
        emptySec.querySelector('a, button')?.focus({ preventScroll: true });
      }
      return;
    }

    filledSec.style.display = 'flex';
    emptySec.style.display = 'none';

    if (loginNotice) {
      loginNotice.style.display = isAuthenticated ? 'none' : 'flex';
    }

    tableBody.innerHTML = items
      .map((item) => {
        const allowsFraction = Boolean(item.permiteFraccion);
        const minQty = Number(item.ventaMinima || (allowsFraction ? 0.25 : 1));
        const unitLabel = item.unmCodigo || 'UND';
        const lineTotal = (item.precio * item.quantity).toFixed(2);
        return `
          <tr>
            <td>
              <div class="cart-item-info">
                <img src="${escapeHtml(item.imagen)}" alt="" class="cart-item-img">
                <div>
                  <span class="product-cat">${escapeHtml(item.categoria)}</span>
                  <h3 class="h6 mb-1">
                    <a href="producto-detalle.html?id=${encodeURIComponent(item.id)}" class="text-navy text-decoration-none">${escapeHtml(item.nombre)}</a>
                  </h3>
                  <small class="text-success"><i class="bi bi-check-circle me-1" aria-hidden="true"></i>Stock máx: ${item.stock} ${escapeHtml(unitLabel)}</small>
                  ${
                    allowsFraction
                      ? `<div><small class="text-muted">Granel · Mín: ${minQty} ${escapeHtml(unitLabel)}</small></div>`
                      : ''
                  }
                </div>
              </div>
            </td>
            <td class="text-center fw-bold">$${Number(item.precio).toFixed(2)} <small class="text-muted fw-normal d-block">/ ${escapeHtml(unitLabel)}</small></td>
            <td class="text-center">
              <div class="quantity-control">
                <button type="button" class="quantity-btn btn-qty-dec" data-id="${escapeHtml(item.id)}" aria-label="Disminuir cantidad de ${escapeHtml(item.nombre)}">-</button>
                <input type="number" class="quantity-input quantity-direct-input" data-id="${escapeHtml(item.id)}" value="${item.quantity}" min="${minQty}" max="${item.stock || 99}" step="${allowsFraction ? '0.01' : '1'}" ${allowsFraction ? '' : 'readonly'} aria-label="Cantidad de ${escapeHtml(item.nombre)} en ${escapeHtml(unitLabel)}">
                <button type="button" class="quantity-btn btn-qty-inc" data-id="${escapeHtml(item.id)}" aria-label="Aumentar cantidad de ${escapeHtml(item.nombre)}">+</button>
              </div>
            </td>
            <td class="text-end fw-bold fs-6 text-navy">$${lineTotal}</td>
            <td class="text-center">
              <button type="button" class="btn btn-link text-danger p-1 btn-remove-item" data-id="${escapeHtml(item.id)}" aria-label="Eliminar ${escapeHtml(item.nombre)}">
                <i class="bi bi-trash fs-5" aria-hidden="true"></i>
              </button>
            </td>
          </tr>
        `;
      })
      .join('');

    document.getElementById('summarySubtotal').textContent = `$${totals.subtotal.toFixed(2)}`;
    const discountRow = document.getElementById('summaryDiscountRow');
    if (totals.discount > 0) {
      discountRow.style.display = 'flex';
      document.getElementById('summaryDiscount').textContent = `-$${totals.discount.toFixed(2)}`;
    } else {
      discountRow.style.display = 'none';
    }
    document.getElementById('summaryIva').textContent = `$${totals.iva.toFixed(2)}`;
    document.getElementById('summaryShipping').textContent =
      totals.shipping === 0 ? 'Gratis' : `$${totals.shipping.toFixed(2)}`;
    document.getElementById('summaryTotal').textContent = `$${totals.total.toFixed(2)}`;

    const shippingNoticeText = document.getElementById('shippingNoticeText');
    const shippingProgressBar = document.getElementById('shippingProgressBar');
    if (shippingNoticeText && shippingProgressBar) {
      const remaining = Math.max(0, 50 - (totals.subtotal - totals.discount));
      const pct = Math.min(100, ((totals.subtotal - totals.discount) / 50) * 100);
      shippingProgressBar.style.width = `${pct}%`;
      shippingProgressBar.setAttribute('aria-valuenow', Math.round(pct));
      if (remaining === 0) {
        shippingNoticeText.innerHTML =
          '<strong class="text-success">¡Felicidades!</strong> Tu pedido califica para <strong>Envío Gratis</strong>.';
      } else {
        shippingNoticeText.innerHTML = `Agrega <strong>$${remaining.toFixed(2)}</strong> más para obtener <strong>Envío Gratis</strong>.`;
      }
    }

    tableBody.querySelectorAll('.btn-qty-dec').forEach((btn) =>
      btn.addEventListener('click', () => handlers.onDecrease(btn.getAttribute('data-id')))
    );
    tableBody.querySelectorAll('.btn-qty-inc').forEach((btn) =>
      btn.addEventListener('click', () => handlers.onIncrease(btn.getAttribute('data-id')))
    );
    tableBody.querySelectorAll('.quantity-direct-input').forEach((input) =>
      input.addEventListener('change', () => {
        if (handlers.onSetQuantity) {
          handlers.onSetQuantity(input.getAttribute('data-id'), input.value);
        }
      })
    );
    tableBody.querySelectorAll('.btn-remove-item').forEach((btn) =>
      btn.addEventListener('click', () => handlers.onRemove(btn.getAttribute('data-id')))
    );

    const liveStatus = document.getElementById('cartLiveStatus');
    if (liveStatus) {
      liveStatus.textContent = `Carrito actualizado: ${items.reduce((s, i) => s + i.quantity, 0)} artículo(s), total $${totals.total.toFixed(2)}`;
    }

    if (focusRestore) {
      const escapedId = CSS.escape(focusRestore.id);
      const nextEl =
        tableBody.querySelector(`.${focusRestore.actionClass}[data-id="${escapedId}"]`) ||
        tableBody.querySelector('.btn-qty-inc, .btn-remove-item') ||
        document.getElementById('btnClearCart');
      nextEl?.focus({ preventScroll: true });
    }
  },
};
