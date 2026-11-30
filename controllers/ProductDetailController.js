import { ProductModel } from '../models/ProductModel.js';
import { ProductDetailView } from '../views/ProductDetailView.js';
import { ProductCardView } from '../views/ProductCardView.js';
import { AppController } from './AppController.js';

/**
 * ProductDetailController - Controla la vista de detalle del producto
 */
document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('productContainer');
  const relatedGrid = document.getElementById('relatedProductsGrid');
  if (!container) return;

  const urlParams = new URLSearchParams(window.location.search);
  const productId = urlParams.get('id') || 'HER-001';

  ProductDetailView.renderLoading(container);

  try {
    const product = await ProductModel.getById(productId);
    ProductDetailView.renderDetail(container, product, {
      onAddCart: (prod, qty) => AppController.handleAddToCart(prod, qty),
      onBuyNow: (prod, qty) => {
        AppController.handleAddToCart(prod, qty);
        window.location.href = 'carrito.html';
      },
    });

    if (relatedGrid) {
      const all = await ProductModel.getAll({ onlyStock: true });
      const related = all.filter((p) => String(p.id) !== String(product.id)).slice(0, 3);
      ProductCardView.renderGrid(
        relatedGrid,
        related,
        { colClass: 'col-12 col-md-4', showSpecsBtn: false },
        (prod) => AppController.handleAddToCart(prod, 1)
      );
    }
  } catch (err) {
    ProductDetailView.renderError(container, err.message);
  }
});
