import { escapeHtml } from './LayoutView.js';

/**
 * ProductCardView - Componente reutilizable de tarjeta de producto
 */
export const ProductCardView = {
  renderCard(p, { colClass = 'col-12 col-sm-6 col-lg-3', showSpecsBtn = false } = {}) {
    const badgeHtml = p.badge
      ? `<span class="badge-tag ${escapeHtml(p.badge)}">${escapeHtml(p.badge)}</span>`
      : '';
    const stockClass = p.stock > 0 ? 'stock-in' : 'text-danger';
    const unitLabel = p.unmCodigo || p.unidad || 'und';
    const allowsFraction = Boolean(p.permiteFraccion || p.esGranel);
    const minQty = Number(p.ventaMinima || (allowsFraction ? 0.25 : 1));
    const stockText = p.stock > 0 ? `Stock: ${p.stock} ${escapeHtml(unitLabel)}` : 'Agotado';

    return `
      <div class="${colClass}">
        <article class="product-card">
          <div class="product-thumb">
            ${badgeHtml}
            <img src="${escapeHtml(p.imagen)}" alt="Fotografía de ${escapeHtml(p.nombre)}" loading="lazy">
          </div>
          <div class="product-info">
            <span class="product-cat">${escapeHtml(p.categoria)}${p.marca ? ` · ${escapeHtml(p.marca)}` : ''}</span>
            <h3 class="product-title">
              <a href="producto-detalle.html?id=${encodeURIComponent(p.id)}">${escapeHtml(p.nombre)}</a>
            </h3>
            <div class="product-rating">
              <span class="stars" aria-hidden="true"><i class="bi bi-star-fill"></i></span>
              <strong>${Number(p.calificacion || 4.5).toFixed(1)}</strong>
              <span class="text-muted small">(${escapeHtml(p.codigo)})</span>
            </div>
            <div class="stock-indicator ${stockClass}">
              <i class="bi ${p.stock > 0 ? 'bi-check-circle-fill' : 'bi-x-circle-fill'}" aria-hidden="true"></i> ${stockText}${allowsFraction ? ` · <span class="text-navy">Mín: ${minQty} ${escapeHtml(unitLabel)}</span>` : ''}
            </div>
            <div class="product-pricing">
              <div>
                <span class="current-price">$${Number(p.precio).toFixed(2)}</span>
                <small class="text-muted">/${escapeHtml(unitLabel)}</small>
                ${p.precioAnterior ? `<span class="original-price ms-1">$${Number(p.precioAnterior).toFixed(2)}</span>` : ''}
              </div>
            </div>
            <div class="d-grid gap-2">
              <button type="button" class="btn btn-coral add-cart-btn" data-id="${escapeHtml(p.id)}" ${p.stock <= 0 ? 'disabled' : ''} aria-label="Añadir ${escapeHtml(p.nombre)} al carrito">
                <i class="bi bi-cart-plus me-1" aria-hidden="true"></i> ${p.stock > 0 ? 'Añadir al Carrito' : 'Sin Stock'}
              </button>
              ${
                showSpecsBtn
                  ? `<a href="producto-detalle.html?id=${encodeURIComponent(p.id)}" class="btn btn-outline-navy btn-sm">Ver Especificaciones</a>`
                  : ''
              }
            </div>
          </div>
        </article>
      </div>
    `;
  },

  renderGrid(container, products, options = {}, onAddCart = null) {
    if (!container) return;
    if (!products || products.length === 0) {
      container.innerHTML = '';
      return;
    }

    container.innerHTML = products.map((p) => this.renderCard(p, options)).join('');

    if (onAddCart) {
      container.querySelectorAll('.add-cart-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-id');
          const product = products.find((item) => String(item.id) === String(id));
          if (product) onAddCart(product);
        });
      });
    }
  },
};
