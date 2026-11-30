import { escapeHtml } from './LayoutView.js';

/**
 * ProductDetailView - Renderizado de ficha técnica y selector de cantidad
 */
export const ProductDetailView = {
  renderLoading(container) {
    if (!container) return;
    container.innerHTML = `
      <div class="text-center py-5" role="status">
        <div class="spinner-border text-navy" aria-hidden="true"></div>
        <p class="mt-3 text-muted">Cargando ficha técnica desde PostgreSQL...</p>
      </div>
    `;
  },

  renderError(container, message) {
    if (!container) return;
    container.innerHTML = `
      <div class="alert alert-warning" role="alert">
        <i class="bi bi-exclamation-triangle-fill me-2" aria-hidden="true"></i>
        ${escapeHtml(message)} <a href="catalogo.html" class="alert-link">Volver al catálogo</a>
      </div>
    `;
  },

  renderDetail(container, product, { onAddCart, onBuyNow }) {
    if (!container) return;

    document.title = `${product.nombre} | FerroCasa Ecuador`;
    const breadcrumbCurrent = document.getElementById('breadcrumbCurrent');
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = product.nombre;

    const specsHtml =
      product.specs && product.specs.length > 0
        ? product.specs
            .map(
              (spec) => `
          <tr>
            <th scope="row" class="text-navy w-25">${escapeHtml(spec.label)}</th>
            <td>${escapeHtml(spec.value)}</td>
          </tr>`
            )
            .join('')
        : `
          <tr><th scope="row" class="text-navy w-25">Código SKU</th><td>${escapeHtml(product.codigo)}</td></tr>
          <tr><th scope="row" class="text-navy w-25">Categoría</th><td>${escapeHtml(product.categoria)}</td></tr>
          <tr><th scope="row" class="text-navy w-25">Marca</th><td>${escapeHtml(product.marca)}</td></tr>
          <tr><th scope="row" class="text-navy w-25">Unidad</th><td>${escapeHtml(product.unidad)}</td></tr>
        `;

    container.innerHTML = `
      <div class="row g-5">
        <div class="col-lg-6">
          <div class="card border-0 shadow-sm p-4 bg-white rounded-3">
            <div class="position-relative overflow-hidden rounded bg-light" style="min-height: 420px; display:grid; place-items:center;">
              ${product.badge ? `<span class="badge-tag ${escapeHtml(product.badge)}">${escapeHtml(product.badge)}</span>` : ''}
              <img src="${escapeHtml(product.imagen)}" id="mainProductImage" alt="Imagen detallada de ${escapeHtml(product.nombre)}" class="img-fluid" style="max-height: 380px; object-fit: contain;">
            </div>
          </div>
        </div>

        <div class="col-lg-6">
          <span class="eyebrow">${escapeHtml(product.categoria)} · MARCA: ${escapeHtml(product.marca)}</span>
          <h1 class="h2 mb-2 text-navy">${escapeHtml(product.nombre)}</h1>
          <p class="text-muted small mb-2">Código SKU: <strong>${escapeHtml(product.codigo)}</strong></p>

          <div class="d-flex align-items-center gap-2 mb-3">
            <div class="stars text-warning fs-5" aria-hidden="true">
              <i class="bi bi-star-fill"></i><i class="bi bi-star-fill"></i><i class="bi bi-star-fill"></i><i class="bi bi-star-fill"></i><i class="bi bi-star-half"></i>
            </div>
            <span class="fw-bold">${Number(product.calificacion || 4.5).toFixed(1)}</span>
            <span class="text-muted">(Producto verificado)</span>
          </div>

          <div class="p-3 bg-light rounded-3 mb-4 d-flex align-items-baseline gap-3">
            <span class="display-6 fw-bold text-navy" style="font-family:var(--font-display);">$${Number(product.precio).toFixed(2)}</span>
            ${product.precioAnterior ? `<span class="fs-5 text-muted text-decoration-line-through">$${Number(product.precioAnterior).toFixed(2)}</span>` : ''}
            <span class="badge bg-success-subtle text-success border border-success-subtle">IVA 15% desglosado en checkout</span>
          </div>

          <p class="lead mb-4" style="font-size:1.05rem;">${escapeHtml(product.descripcion)}</p>

          <div class="mb-4">
            <div class="d-flex align-items-center gap-2 ${product.stock > 0 ? 'text-success' : 'text-danger'} fw-bold">
              <i class="bi bi-box-seam-fill fs-5" aria-hidden="true"></i>
              <span>${product.stock > 0 ? `En stock: ${product.stock} unidades listas para despacho` : 'Temporalmente agotado'}</span>
            </div>
          </div>

          <div class="d-flex flex-wrap gap-3 align-items-center mb-4">
            <div>
              <label for="productQuantityInput" class="form-label small fw-bold mb-1">Cantidad:</label>
              <div class="quantity-control">
                <button type="button" class="quantity-btn" id="btnDecreaseQty" aria-label="Disminuir una unidad">-</button>
                <input type="number" id="productQuantityInput" class="quantity-input" value="1" min="1" max="${Math.max(1, product.stock)}" aria-label="Cantidad a comprar" readonly>
                <button type="button" class="quantity-btn" id="btnIncreaseQty" aria-label="Aumentar una unidad">+</button>
              </div>
            </div>

            <div class="flex-grow-1 d-flex flex-column gap-2" style="min-width: 220px;">
              <button type="button" class="btn btn-coral btn-lg w-100" id="btnAddToCart" ${product.stock <= 0 ? 'disabled' : ''}>
                <i class="bi bi-cart-plus-fill me-2 fs-5" aria-hidden="true"></i> Añadir al Carrito
              </button>
              <button type="button" class="btn btn-navy w-100" id="btnBuyNow" ${product.stock <= 0 ? 'disabled' : ''}>
                Comprar Ahora
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="mt-5 card border-0 shadow-sm bg-white p-4 rounded-3">
        <h2 class="h4 mb-4 pb-2 border-bottom text-navy">Especificaciones Técnicas</h2>
        <div class="table-responsive">
          <table class="table table-striped align-middle mb-0">
            <tbody>${specsHtml}</tbody>
          </table>
        </div>
      </div>
    `;

    const qtyInput = document.getElementById('productQuantityInput');
    document.getElementById('btnDecreaseQty')?.addEventListener('click', () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val > 1) qtyInput.value = val - 1;
    });
    document.getElementById('btnIncreaseQty')?.addEventListener('click', () => {
      const val = parseInt(qtyInput.value, 10) || 1;
      if (val < product.stock) qtyInput.value = val + 1;
    });
    document.getElementById('btnAddToCart')?.addEventListener('click', () => {
      onAddCart(product, parseInt(qtyInput.value, 10) || 1);
    });
    document.getElementById('btnBuyNow')?.addEventListener('click', () => {
      onBuyNow(product, parseInt(qtyInput.value, 10) || 1);
    });
  },
};
