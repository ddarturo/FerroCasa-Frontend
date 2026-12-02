import { AuthModel } from '../models/AuthModel.js';
import { AdminModel } from '../models/AdminModel.js';
import { AdminEntityView } from '../views/AdminEntityView.js';
import { LayoutView } from '../views/LayoutView.js';

/**
 * AdminEntityController - Controlador MVC reutilizable para las 35 pantallas HTML en /admin/<tabla>.html
 */
document.addEventListener('DOMContentLoaded', async () => {
  const mainEl = document.getElementById('main-content');
  if (!AuthModel.isAuthenticated() || !AuthModel.isAdmin()) {
    AdminEntityView.renderAccessDenied(mainEl);
    return;
  }

  const entityKey =
    mainEl?.getAttribute('data-entity') ||
    new URLSearchParams(window.location.search).get('tabla') ||
    'ciudad';

  const headEl = document.getElementById('entityTableHead');
  const bodyEl = document.getElementById('entityTableBody');
  const searchInput = document.getElementById('entitySearchInput');
  const switcher = document.getElementById('entityScreenSwitcher');
  const modalEl = document.getElementById('entityModal');
  const modalForm = document.getElementById('entityModalForm');
  const modalFields = document.getElementById('entityModalFields');
  const modalAlert = document.getElementById('entityModalAlert');
  const btnNew = document.getElementById('btnEntityNew');

  let currentMeta = null;
  let currentRows = [];
  let currentFkOptions = {};
  let currentPage = 1;
  let editingPk = null;
  let lastTrigger = null;

  const ensurePaginationFooter = () => {
    let footer = document.getElementById('entityTablePagination');
    if (!footer) {
      const card = bodyEl?.closest('.card');
      if (card) {
        footer = document.createElement('div');
        footer.id = 'entityTablePagination';
        footer.className =
          'card-footer bg-white py-2 px-3 d-flex flex-wrap justify-content-between align-items-center gap-2';
        footer.style.display = 'none';
        card.appendChild(footer);
      }
    }
    return footer;
  };

  async function loadScreen() {
    try {
      const [schemaData, entityData] = await Promise.all([
        AdminModel.getSchema(),
        AdminModel.listEntity(entityKey),
      ]);
      currentMeta = entityData.meta;
      currentRows = entityData.rows;
      currentFkOptions = entityData.fkOptions;

      AdminEntityView.renderScreenHeader(currentMeta, currentRows.length, schemaData.tables);
      renderFilteredRows();
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        AdminEntityView.renderAccessDenied(mainEl);
      } else {
        LayoutView.showToast(err.message, 'error');
      }
    }
  }

  function renderFilteredRows() {
    const q = (searchInput?.value || '').trim().toLowerCase();
    const filtered = q
      ? currentRows.filter((row) =>
          Object.values(row).some((v) => String(v ?? '').toLowerCase().includes(q))
        )
      : currentRows;

    AdminEntityView.renderTable(headEl, bodyEl, currentMeta, filtered, {
      onEdit: (pk) => openModal(currentRows.find((r) => String(r.__pk) === String(pk))),
      onDelete: (pk) => handleDelete(pk),
      page: currentPage,
      pageSize: 15,
      paginationEl: ensurePaginationFooter(),
      onPageChange: (nextPage) => {
        currentPage = nextPage;
        renderFilteredRows();
      },
    });
  }

  function openModal(row = null) {
    editingPk = row ? row.__pk : null;
    lastTrigger = document.activeElement;
    if (modalAlert) modalAlert.style.display = 'none';
    AdminEntityView.renderModalForm(modalFields, currentMeta, currentFkOptions, row);
    window.bootstrap?.Modal.getOrCreateInstance(modalEl).show();
  }

  async function handleDelete(pk) {
    if (!confirm(`¿Eliminar el registro '${pk}' de ${currentMeta.label}?`)) return;
    try {
      await AdminModel.deleteEntity(entityKey, pk);
      LayoutView.showToast(`Registro '${pk}' eliminado de ${currentMeta.label}.`);
      await loadScreen();
    } catch (err) {
      LayoutView.showToast(err.message, 'error');
    }
  }

  btnNew?.addEventListener('click', () => openModal(null));
  searchInput?.addEventListener('input', () => {
    currentPage = 1;
    renderFilteredRows();
  });

  switcher?.addEventListener('change', () => {
    const target = switcher.value;
    if (target) {
      window.location.href = `${target}.html`;
    }
  });

  modalEl?.addEventListener('shown.bs.modal', () => {
    modalFields?.querySelector('input:not([disabled]), select:not([disabled])')?.focus();
  });
  modalEl?.addEventListener('hidden.bs.modal', () => {
    if (lastTrigger && document.body.contains(lastTrigger)) {
      lastTrigger.focus();
    }
  });

  modalForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (modalAlert) modalAlert.style.display = 'none';

    const payload = {};
    for (const field of currentMeta.fields) {
      const el = document.getElementById(`field_${field.name}`);
      if (!el || el.disabled) continue;
      if (field.type === 'password' && !el.value.trim()) continue;
      payload[field.name] = el.value;
    }

    try {
      if (editingPk !== null) {
        await AdminModel.updateEntity(entityKey, editingPk, payload);
        LayoutView.showToast(`Registro actualizado en ${currentMeta.label}.`);
      } else {
        await AdminModel.createEntity(entityKey, payload);
        LayoutView.showToast(`Registro creado en ${currentMeta.label}.`);
      }
      window.bootstrap?.Modal.getInstance(modalEl)?.hide();
      await loadScreen();
    } catch (err) {
      if (modalAlert) {
        modalAlert.textContent = err.message;
        modalAlert.style.display = 'block';
      }
      LayoutView.showToast(err.message, 'error');
    }
  });

  loadScreen();
});
