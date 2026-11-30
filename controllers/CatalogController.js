import { ProductModel } from '../models/ProductModel.js';
import { ProductCardView } from '../views/ProductCardView.js';
import { PaginationView } from '../views/PaginationView.js';
import { LayoutView, escapeHtml } from '../views/LayoutView.js';
import { AppController } from './AppController.js';

/**
 * CatalogController - Controla filtros, ordenamiento, paginación (9 por página) y consumo de /api/productos
 */
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('catalogGrid');
  const resultsSummary = document.getElementById('catalogResultsHeading');
  const noResults = document.getElementById('noResultsState');
  const priceRange = document.getElementById('priceRangeInput');
  const priceDisplay = document.getElementById('priceDisplay');
  const sortSelect = document.getElementById('sortSelect');
  const limitSelect = document.getElementById('limitSelect');
  const paginationControls = document.getElementById('paginationControls');
  const clearBtn = document.getElementById('clearFiltersBtn');
  const resetBtn = document.getElementById('resetFiltersFromEmpty');
  const stockOnly = document.getElementById('stockOnlyCheckbox');
  const pill = document.getElementById('activeFilterPill');
  const pillName = document.getElementById('activeFilterName');
  const removePillBtn = document.getElementById('removePillBtn');

  if (!grid) return;

  const urlParams = new URLSearchParams(window.location.search);
  const catParam = urlParams.get('categoria');
  let queryParam = urlParams.get('q') || '';

  const state = {
    page: 1,
    limit: 9,
    pagination: { currentPage: 1, totalPages: 1, totalItems: 0 },
  };

  if (catParam) {
    const targetRadio = Array.from(document.querySelectorAll('input[name="catFilter"]')).find(
      (r) => r.value === catParam
    );
    if (targetRadio) targetRadio.checked = true;
  }

  function changePage(nextPage, focusResults = false) {
    state.page = nextPage;
    loadAndRender().then(() => {
      if (focusResults && resultsSummary) {
        resultsSummary.focus({ preventScroll: true });
      }
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function loadAndRender() {
    const selectedCat = document.querySelector('input[name="catFilter"]:checked')?.value || 'all';
    const maxPrice = parseFloat(priceRange.value) || 200;
    const onlyStock = stockOnly.checked;
    const sort = sortSelect.value;

    if (selectedCat !== 'all') {
      pill.style.display = 'inline-block';
      pillName.textContent = selectedCat;
    } else if (queryParam) {
      pill.style.display = 'inline-block';
      pillName.textContent = `Búsqueda: "${queryParam}"`;
    } else {
      pill.style.display = 'none';
    }

    grid.innerHTML = `
      <div class="col-12 text-center py-5" role="status">
        <div class="spinner-border text-navy" aria-hidden="true"></div>
        <p class="mt-2 text-muted">Consultando productos en PostgreSQL...</p>
      </div>
    `;

    try {
      const { data: products, pagination } = await ProductModel.getPaginated({
        page: state.page,
        limit: state.limit,
        categoria: selectedCat,
        q: queryParam,
        maxPrice,
        onlyStock,
        sort,
      });

      state.pagination = pagination;

      if (resultsSummary) {
        resultsSummary.innerHTML = `Mostrando <strong class="text-navy">${products.length}</strong> de <strong class="text-navy" id="resultsCount">${pagination.totalItems}</strong> productos (Pág. ${pagination.currentPage} de ${pagination.totalPages})`;
      }

      if (products.length === 0) {
        grid.innerHTML = '';
        noResults.style.display = 'block';
        PaginationView.render(paginationControls, { currentPage: 1, totalPages: 1 }, changePage);
        return;
      }

      noResults.style.display = 'none';
      ProductCardView.renderGrid(
        grid,
        products,
        { colClass: 'col-12 col-md-6 col-xl-4', showSpecsBtn: true },
        (product) => AppController.handleAddToCart(product, 1)
      );

      PaginationView.render(paginationControls, pagination, changePage);
    } catch (err) {
      noResults.style.display = 'none';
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
  }

  function resetToPageOneAndLoad() {
    state.page = 1;
    loadAndRender();
  }

  function clearAll() {
    const catAll = document.getElementById('catAll');
    if (catAll) catAll.checked = true;
    priceRange.value = 200;
    priceDisplay.textContent = '$200';
    stockOnly.checked = true;
    sortSelect.value = 'relevance';
    if (limitSelect) limitSelect.value = '9';
    state.limit = 9;
    state.page = 1;
    queryParam = '';
    window.history.replaceState({}, document.title, 'catalogo.html');
    loadAndRender();
  }

  document.querySelectorAll('.filter-cat').forEach((r) => r.addEventListener('change', resetToPageOneAndLoad));
  stockOnly.addEventListener('change', resetToPageOneAndLoad);
  sortSelect.addEventListener('change', resetToPageOneAndLoad);
  limitSelect?.addEventListener('change', (e) => {
    state.limit = parseInt(e.target.value, 10) || 9;
    resetToPageOneAndLoad();
  });
  priceRange.addEventListener('input', () => {
    priceDisplay.textContent = `$${priceRange.value}`;
  });
  priceRange.addEventListener('change', resetToPageOneAndLoad);
  clearBtn?.addEventListener('click', clearAll);
  resetBtn?.addEventListener('click', clearAll);
  removePillBtn?.addEventListener('click', clearAll);

  // Adaptar ventana de paginación al redimensionar pantalla (como Clase16Nov)
  window.addEventListener('resize', () => {
    PaginationView.render(paginationControls, state.pagination, changePage);
  });

  loadAndRender();
});
