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
  let currentTab = 'pedidos';
  let editingProductCode = null;
  let lastModalTrigger = null;

  const productsCrudBody = document.getElementById('adminProductsBody');
  const dbTableHead = document.getElementById('adminDbTableHead');
  const dbTableBody = document.getElementById('adminDbTableBody');
  const dbTablePanel = document.getElementById('adminDbTablePanel');
  const dbTablist = document.querySelector('[role="tablist"][aria-label="Tablas de la base de datos"]');
  const productModalEl = document.getElementById('adminProductModal');
  const productForm = document.getElementById('adminProductForm');
  const productModalAlert = document.getElementById('adminProductAlert');

  async function loadDashboard() {
    try {
      tablesCache = await AdminModel.getAllTables();
      AdminView.renderStats(tablesCache);

      // Obtener catálogo completo sin límite fijo de 100 productos
      const fullProducts = await ProductModel.getAllFull({ onlyStock: false });
      AdminView.renderProductsCrudTable(productsCrudBody, fullProducts, {
        onEdit: (codigo) => openEditModal(fullProducts.find((p) => p.codigo === codigo)),
        onDelete: (codigo) => handleDeleteProduct(codigo),
      });

      renderActiveTab();
    } catch (err) {
      if (err.status === 403 || err.status === 401) {
        AdminView.renderAccessDenied(mainEl);
      } else {
        LayoutView.showToast(err.message, 'error');
      }
    }
  }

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
    });
  }

  function openCreateModal() {
    editingProductCode = null;
    lastModalTrigger = document.activeElement;
    if (productModalAlert) productModalAlert.style.display = 'none';
    document.getElementById('adminModalTitle').textContent = 'Nuevo Producto';
    productForm.reset();
    document.getElementById('prodCodigo').disabled = false;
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
    const payload = {
      codigo: document.getElementById('prodCodigo').value.trim() || undefined,
      nombre: document.getElementById('prodNombre').value.trim(),
      categoria: document.getElementById('prodCategoria').value,
      precio: parseFloat(document.getElementById('prodPrecio').value),
      stock: parseInt(document.getElementById('prodStock').value, 10),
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
      renderActiveTab();
    });
  }

  loadDashboard();
});
