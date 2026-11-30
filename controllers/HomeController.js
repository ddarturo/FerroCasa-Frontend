import { ProductModel } from '../models/ProductModel.js';
import { ProductCardView } from '../views/ProductCardView.js';
import { LayoutView, escapeHtml } from '../views/LayoutView.js';
import { AppController } from './AppController.js';

/**
 * HomeController - Controla la carga de productos destacados en index.html
 */
document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('homeProductsGrid');
  if (!grid) return;

  grid.innerHTML = `
    <div class="col-12 text-center py-4" role="status">
      <div class="spinner-border text-navy" aria-hidden="true"></div>
      <p class="mt-2 text-muted small">Cargando productos desde la API...</p>
    </div>
  `;

  try {
    const products = await ProductModel.getAll({ onlyStock: true });
    const featured = products.slice(0, 4);
    ProductCardView.renderGrid(
      grid,
      featured,
      { colClass: 'col-12 col-sm-6 col-lg-3', showSpecsBtn: false },
      (product) => AppController.handleAddToCart(product, 1)
    );
  } catch (err) {
    grid.innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger" role="alert">
          <i class="bi bi-exclamation-octagon-fill me-2" aria-hidden="true"></i>
          ${escapeHtml(err.message)}
        </div>
      </div>
    `;
    LayoutView.showToast(err.message, 'error');
  }
});
