import { AuthModel } from '../models/AuthModel.js';
import { AdminModel } from '../models/AdminModel.js';
import { ProductModel } from '../models/ProductModel.js';
import { OrderModel } from '../models/OrderModel.js';
import { AdminView } from '../views/AdminView.js';
import { LayoutView } from '../views/LayoutView.js';

/**
 * AdminController - Controla el panel admin (CRUD productos + visor de todas las tablas)
 */
document.addEventListener('DOMContentLoaded', async () => {
  const mainEl = document.getElementById('main-content');
  if (!AuthModel.isAuthenticated() || !AuthModel.isAdmin()) {
    AdminView.renderAccessDenied(mainEl);
    return;
  }

  let tablesCache = null;
  let schemaCache = null;
  let productsCache = [];
  let purchasesCache = [];
  let kardexCache = [];
  let currentTab = 'pedidos';
  let productsPage = 1;
  let dbTabPage = 1;
  let poPage = 1;
  let kardexPage = 1;
  let editingProductCode = null;
  let lastModalTrigger = null;

  const productsCrudBody = document.getElementById('adminProductsBody');
  const productsSearchInput = document.getElementById('adminProductsSearch');
  const productsPaginationEl = document.getElementById('adminProductsPagination');
  const dbTableHead = document.getElementById('adminDbTableHead');
  const dbTableBody = document.getElementById('adminDbTableBody');
  const dbTablePanel = document.getElementById('adminDbTablePanel');
  const dbPaginationEl = document.getElementById('adminDbPagination');
  const dbTablist = document.querySelector('[role="tablist"][aria-label="Tablas de la base de datos"]');
  const productModalEl = document.getElementById('adminProductModal');
  const productForm = document.getElementById('adminProductForm');
  const productModalAlert = document.getElementById('adminProductAlert');
  const directoryContainer = document.getElementById('admin35ScreensDirectory');
  const directorySearch = document.getElementById('screenDirectorySearch');
  const poForm = document.getElementById('purchaseOrderForm');
  const poOrdersBody = document.getElementById('purchaseOrdersBody');
  const poPaginationEl = document.getElementById('poPagination');
  const kardexBody = document.getElementById('kardexTraceBody');
  const kardexPaginationEl = document.getElementById('kardexPagination');
  const kardexFilter = document.getElementById('kardexProductFilter');

  function renderProductsSection() {
    const q = (productsSearchInput?.value || '').trim().toLowerCase();
    const filtered = q
      ? productsCache.filter(
          (p) =>
            String(p.codigo || '').toLowerCase().includes(q) ||
            String(p.nombre || '').toLowerCase().includes(q) ||
            String(p.categoria || '').toLowerCase().includes(q)
        )
      : productsCache;

    AdminView.renderProductsCrudTable(productsCrudBody, filtered, {
      onEdit: (codigo) => openEditModal(productsCache.find((p) => p.codigo === codigo)),
      onDelete: (codigo) => handleDeleteProduct(codigo),
      page: productsPage,
      pageSize: 10,
      paginationEl: productsPaginationEl,
      onPageChange: (nextPage) => {
        productsPage = nextPage;
        renderProductsSection();
      },
    });
  }

  function renderPurchasesSection() {
    AdminView.renderPurchaseOrders(poOrdersBody, purchasesCache, {
      onReceive: async (ocId) => {
        try {
          const res = await AdminModel.receivePurchase(ocId, 'BOD1');
          LayoutView.showToast(`Orden ${res.codigo} ingresada a Bodega BOD1 (+Lote y +Kardex ING).`);
          loadDashboard();
        } catch (err) {
          LayoutView.showToast(err.message, 'error');
        }
      },
      page: poPage,
      pageSize: 8,
      paginationEl: poPaginationEl,
      onPageChange: (nextPage) => {
        poPage = nextPage;
        renderPurchasesSection();
      },
    });
  }

  function renderKardexSection() {
    AdminView.renderKardexTable(kardexBody, kardexCache, {
      page: kardexPage,
      pageSize: 10,
      paginationEl: kardexPaginationEl,
      onPageChange: (nextPage) => {
        kardexPage = nextPage;
        renderKardexSection();
      },
    });
  }

  async function loadKardexOnly() {
    const selectedProd = kardexFilter?.value || 'ALL';
    kardexCache = await AdminModel.getKardex(selectedProd);
    kardexPage = 1;
    renderKardexSection();
  }

  async function loadDashboard() {
    try {
      const [tables, schema, fullProducts, purchases, providersData, kardexRows] = await Promise.all([
        AdminModel.getAllTables(),
        AdminModel.getSchema(),
        ProductModel.getAllFull({ onlyStock: false }),
        AdminModel.getPurchases(),
        AdminModel.listEntity('proveedor'),
        AdminModel.getKardex(kardexFilter?.value || 'ALL'),
      ]);

      tablesCache = tables;
      schemaCache = schema;
      productsCache = fullProducts || [];
      purchasesCache = purchases || [];
      kardexCache = kardexRows || [];

      AdminView.renderStats(tablesCache);

      const stat35 = document.getElementById('statTables35');
      if (stat35) stat35.textContent = schema.totalTables || 35;

      AdminView.renderDirectory35Tables(
        directoryContainer,
        schemaCache,
        directorySearch?.value || ''
      );

      AdminView.renderPurchaseFlowSelects(providersData.rows, productsCache);
      renderPurchasesSection();
      renderKardexSection();
      renderProductsSection();
      renderActiveTab();
    } catch (err) {
      if (err.status === 403 || err.status === 401) {
        AdminView.renderAccessDenied(mainEl);
      } else {
        LayoutView.showToast(err.message, 'error');
      }
    }
  }

  productsSearchInput?.addEventListener('input', () => {
    productsPage = 1;
    renderProductsSection();
  });

  directorySearch?.addEventListener('input', () => {
    AdminView.renderDirectory35Tables(
      directoryContainer,
      schemaCache,
      directorySearch.value
    );
  });

  kardexFilter?.addEventListener('change', () => {
    loadKardexOnly().catch((err) => LayoutView.showToast(err.message, 'error'));
  });

  document.getElementById('poProducto')?.addEventListener('change', (e) => {
    const opt = e.target.selectedOptions?.[0];
    const costInput = document.getElementById('poCosto');
    if (opt && costInput && opt.dataset.cost) {
      costInput.value = opt.dataset.cost;
    }
  });

  poForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const prvCiRuc = document.getElementById('poProveedor')?.value;
    const productoId = document.getElementById('poProducto')?.value;
    const cantidad = parseFloat(document.getElementById('poCantidad')?.value);
    const costoRaw = document.getElementById('poCosto')?.value;
    const costoUnitario = costoRaw ? parseFloat(costoRaw) : undefined;

    try {
      const created = await AdminModel.createPurchase({
        prvCiRuc,
        items: [{ productoId, cantidad, costoUnitario }],
      });
      LayoutView.showToast(`Orden ${created.codigo} creada en estado PENDIENTE.`);
      loadDashboard();
    } catch (err) {
      LayoutView.showToast(err.message, 'error');
    }
  });

  function renderActiveTab() {
    if (!tablesCache) return;
    AdminView.renderDatabaseTable(dbTableHead, dbTableBody, currentTab, tablesCache, {
      onOrderStatusChange: async (orderId, newStatus) => {
        try {
          await OrderModel.updateStatus(orderId, newStatus);
          LayoutView.showToast(`Pedido #${orderId} actualizado a ${newStatus}`);
          loadDashboard();
        } catch (err) {
          LayoutView.showToast(err.message, 'error');
        }
      },
      page: dbTabPage,
      pageSize: 10,
      paginationEl: dbPaginationEl,
      onPageChange: (nextPage) => {
        dbTabPage = nextPage;
        renderActiveTab();
      },
    });
  }

  function openCreateModal() {
    editingProductCode = null;
    lastModalTrigger = document.activeElement;
    if (productModalAlert) productModalAlert.style.display = 'none';
    document.getElementById('adminModalTitle').textContent = 'Nuevo Producto';
    productForm.reset();
    document.getElementById('prodCodigo').disabled = false;
    document.getElementById('prodUnidad').value = 'UND';
    document.getElementById('prodPermiteFraccion').value = 'N';
    document.getElementById('prodVentaMinima').value = '1';
    document.getElementById('prodImagen').value =
      'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=700&q=80';
    window.bootstrap?.Modal.getOrCreateInstance(productModalEl).show();
  }

  function openEditModal(prod) {
    if (!prod) return;
    editingProductCode = prod.codigo;
    lastModalTrigger = document.activeElement;
    if (productModalAlert) productModalAlert.style.display = 'none';
    document.getElementById('adminModalTitle').textContent = `Editar Producto (${prod.codigo})`;
    document.getElementById('prodCodigo').value = prod.codigo;
    document.getElementById('prodCodigo').disabled = true;
    document.getElementById('prodNombre').value = prod.nombre;
    document.getElementById('prodCategoria').value = prod.catCodigo || 'HERR';
    document.getElementById('prodPrecio').value = prod.precio;
    document.getElementById('prodStock').value = prod.stock;
    const unmSelect = document.getElementById('prodUnidad');
    const targetUnm = prod.unmCodigo || 'UND';
    if (unmSelect && !Array.from(unmSelect.options).some((o) => o.value === targetUnm)) {
      const opt = document.createElement('option');
      opt.value = targetUnm;
      opt.textContent = targetUnm;
      unmSelect.appendChild(opt);
    }
    if (unmSelect) unmSelect.value = targetUnm;
    document.getElementById('prodPermiteFraccion').value =
      prod.permiteFraccion || prod.esGranel ? 'S' : 'N';
    document.getElementById('prodVentaMinima').value = prod.ventaMinima || 1;
    document.getElementById('prodImagen').value = prod.imagen || '';
    document.getElementById('prodDescripcion').value = prod.descripcion || '';
    window.bootstrap?.Modal.getOrCreateInstance(productModalEl).show();
  }

  productModalEl?.addEventListener('shown.bs.modal', () => {
    const focusTarget = editingProductCode ? document.getElementById('prodNombre') : document.getElementById('prodCodigo');
    focusTarget?.focus();
  });

  productModalEl?.addEventListener('hidden.bs.modal', () => {
    if (lastModalTrigger && document.body.contains(lastModalTrigger)) {
      lastModalTrigger.focus();
    }
  });

  async function handleDeleteProduct(codigo) {
    if (!confirm(`¿Eliminar el producto ${codigo}?`)) return;
    try {
      await ProductModel.remove(codigo);
      LayoutView.showToast(`Producto ${codigo} eliminado.`);
      loadDashboard();
    } catch (err) {
      LayoutView.showToast(err.message, 'error');
    }
  }

  document.getElementById('btnOpenNewProduct')?.addEventListener('click', openCreateModal);

  productForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fracVal = document.getElementById('prodPermiteFraccion')?.value || 'N';
    const payload = {
      codigo: document.getElementById('prodCodigo').value.trim() || undefined,
      nombre: document.getElementById('prodNombre').value.trim(),
      categoria: document.getElementById('prodCategoria').value,
      precio: parseFloat(document.getElementById('prodPrecio').value),
      stock: parseFloat(document.getElementById('prodStock').value),
      unmCodigo: document.getElementById('prodUnidad')?.value || 'UND',
      esGranel: fracVal,
      permiteFraccion: fracVal,
      ventaMinima: parseFloat(document.getElementById('prodVentaMinima')?.value) || 1,
      imagen: document.getElementById('prodImagen').value.trim(),
      descripcion: document.getElementById('prodDescripcion').value.trim(),
    };

    try {
      if (editingProductCode) {
        delete payload.codigo;
        await ProductModel.update(editingProductCode, payload);
        LayoutView.showToast(`Producto ${editingProductCode} actualizado.`);
      } else {
        const created = await ProductModel.create(payload);
        LayoutView.showToast(`Producto ${created.codigo} creado exitosamente.`);
      }
      window.bootstrap?.Modal.getInstance(productModalEl)?.hide();
      loadDashboard();
    } catch (err) {
      const details = err.details?.map((d) => d.message).join(' ') || '';
      const fullErr = `${err.message} ${details}`.trim();
      if (productModalAlert) {
        productModalAlert.textContent = fullErr;
        productModalAlert.style.display = 'block';
      }
      LayoutView.showToast(fullErr, 'error');
    }
  });

  if (dbTablist) {
    const allTabs = Array.from(dbTablist.querySelectorAll('[role="tab"]'));
    LayoutView.bindTablistKeyboard(dbTablist, (btn) => {
      allTabs.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', active ? 'true' : 'false');
      });
      if (dbTablePanel && btn.id) {
        dbTablePanel.setAttribute('aria-labelledby', btn.id);
      }
      currentTab = btn.getAttribute('data-table');
      dbTabPage = 1;
      renderActiveTab();
    });
  }

  loadDashboard();
});
