import { escapeHtml, getBasePath, renderTablePagination } from './LayoutView.js';

/**
 * AdminEntityView - Renderizado dinámico WCAG 2.2 AA para cualquiera de las 35 pantallas CRUD
 */
export const AdminEntityView = {
  renderAccessDenied(mainEl) {
    if (!mainEl) return;
    const base = getBasePath();
    mainEl.innerHTML = `
      <div class="container py-5">
        <div class="card border-0 shadow-sm p-5 text-center mx-auto" style="max-width: 580px; border-top: 6px solid #dc2626;">
          <i class="bi bi-shield-exclamation fs-1 text-danger mb-3" aria-hidden="true"></i>
          <h1 class="h3 text-navy">Acceso Restringido (403 Forbidden)</h1>
          <p class="text-muted mb-4" role="alert">
            Esta pantalla administrativa requiere rol <strong>ADMIN</strong>.
          </p>
          <div class="d-flex justify-content-center gap-3">
            <a href="${base}login.html?redirect=admin.html" class="btn btn-coral">Iniciar Sesión Admin</a>
            <a href="${base}index.html" class="btn btn-outline-navy">Volver al Inicio</a>
          </div>
        </div>
      </div>
    `;
  },

  renderScreenHeader(meta, totalRows, allTables) {
    const titleEl = document.getElementById('entityScreenTitle');
    const descEl = document.getElementById('entityScreenDesc');
    const countEl = document.getElementById('entityRowCount');
    const switcher = document.getElementById('entityScreenSwitcher');
    const breadcrumbCurr = document.getElementById('entityBreadcrumbCurrent');
    const newBtnText = document.getElementById('entityNewBtnLabel');

    if (titleEl) titleEl.textContent = meta.label;
    if (descEl) descEl.textContent = `${meta.description} (Tabla BD: ${meta.key.toUpperCase()})`;
    if (countEl) countEl.textContent = totalRows;
    if (breadcrumbCurr) breadcrumbCurr.textContent = meta.label;
    if (newBtnText) newBtnText.textContent = `Nuevo en ${meta.label}`;
    document.title = `${meta.label} | Admin FerroCasa`;

    if (switcher && allTables) {
      switcher.innerHTML = allTables
        .map(
          (t, i) =>
            `<option value="${escapeHtml(t.key)}" ${t.key === meta.key ? 'selected' : ''}>${i + 1}. ${escapeHtml(t.label)} (${t.count})</option>`
        )
        .join('');
    }
  },

  formatCellValue(field, val) {
    if (val === null || val === undefined || val === '') return '<span class="text-muted">—</span>';
    if (field.type === 'date') {
      return escapeHtml(String(val).slice(0, 10));
    }
    if (field.type === 'datetime') {
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? escapeHtml(val) : escapeHtml(d.toLocaleString('es-EC'));
    }
    const str = String(val);
    if (str.length > 70) {
      return `<span title="${escapeHtml(str)}">${escapeHtml(str.slice(0, 67))}...</span>`;
    }
    return escapeHtml(str);
  },

  renderTable(
    headEl,
    bodyEl,
    meta,
    rows,
    { onEdit, onDelete, page = 1, pageSize = 15, paginationEl = null, onPageChange = null }
  ) {
    if (!headEl || !bodyEl) return;
    const visibleFields = meta.fields.filter((f) => !f.hideInTable);

    headEl.innerHTML = `
      <tr>
        ${visibleFields.map((f) => `<th scope="col">${escapeHtml(f.label)}</th>`).join('')}
        <th scope="col" class="text-end">Acciones</th>
      </tr>
    `;

    if (!rows || rows.length === 0) {
      bodyEl.innerHTML = `<tr><td colspan="${visibleFields.length + 1}" class="text-center py-4 text-muted">No existen registros en <code>${escapeHtml(meta.key)}</code>.</td></tr>`;
      if (paginationEl) renderTablePagination(paginationEl, { totalItems: 0 });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const slice = rows.slice((safePage - 1) * pageSize, safePage * pageSize);

    bodyEl.innerHTML = slice
      .map(
        (row) => `
      <tr>
        ${visibleFields
          .map((f) => {
            const formatted = this.formatCellValue(f, row[f.name]);
            return f.isPk ? `<td><code>${formatted}</code></td>` : `<td>${formatted}</td>`;
          })
          .join('')}
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm btn-outline-navy me-1 btn-entity-edit" data-pk="${escapeHtml(row.__pk)}" aria-label="Editar registro ${escapeHtml(row.__pk)}">
            <i class="bi bi-pencil-square" aria-hidden="true"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger btn-entity-del" data-pk="${escapeHtml(row.__pk)}" aria-label="Eliminar registro ${escapeHtml(row.__pk)}">
            <i class="bi bi-trash" aria-hidden="true"></i>
          </button>
        </td>
      </tr>`
      )
      .join('');

    bodyEl.querySelectorAll('.btn-entity-edit').forEach((btn) =>
      btn.addEventListener('click', () => onEdit(btn.getAttribute('data-pk')))
    );
    bodyEl.querySelectorAll('.btn-entity-del').forEach((btn) =>
      btn.addEventListener('click', () => onDelete(btn.getAttribute('data-pk')))
    );

    if (paginationEl && onPageChange) {
      renderTablePagination(paginationEl, {
        page: safePage,
        pageSize,
        totalItems: rows.length,
        itemLabel: meta.label,
        onPageChange,
      });
    }
  },

  renderModalForm(container, meta, fkOptions, editingRow = null) {
    if (!container) return;
    const isEdit = Boolean(editingRow);
    const modalTitle = document.getElementById('entityModalTitle');
    if (modalTitle) {
      modalTitle.textContent = isEdit
        ? `Editar ${meta.label} (${editingRow.__pk})`
        : `Nuevo Registro — ${meta.label}`;
    }

    container.innerHTML = meta.fields
      .map((field) => {
        if (field.autoGenerated && !isEdit) return '';
        const inputId = `field_${field.name}`;
        const rawVal = isEdit
          ? editingRow[field.name] ?? ''
          : field.default !== undefined
            ? field.default
            : '';
        const val =
          field.type === 'date' && rawVal ? String(rawVal).slice(0, 10) : String(rawVal);

        const disabledAttr = (field.isPk && isEdit) || field.autoGenerated ? 'disabled' : '';
        const isReq =
          (field.required || (field.requiredOnCreate && !isEdit)) && !disabledAttr;
        const reqAttr = isReq ? 'required aria-required="true"' : '';
        const reqStar = isReq ? ' *' : '';

        if (field.type === 'fk') {
          const opts = fkOptions?.[field.fkEntity] || [];
          return `
            <div class="col-md-6">
              <label for="${inputId}" class="form-label fw-bold small">${escapeHtml(field.label)}${reqStar}</label>
              <select class="form-select" id="${inputId}" name="${escapeHtml(field.name)}" ${reqAttr} ${disabledAttr}>
                ${!isReq ? '<option value="">— Ninguno / Opcional —</option>' : '<option value="">Selecciona una opción...</option>'}
                ${opts
                  .map(
                    (o) =>
                      `<option value="${escapeHtml(o.value)}" ${String(o.value) === String(val) ? 'selected' : ''}>${escapeHtml(o.label)}</option>`
                  )
                  .join('')}
              </select>
            </div>
          `;
        }

        if (field.type === 'select') {
          return `
            <div class="col-md-6">
              <label for="${inputId}" class="form-label fw-bold small">${escapeHtml(field.label)}${reqStar}</label>
              <select class="form-select" id="${inputId}" name="${escapeHtml(field.name)}" ${reqAttr} ${disabledAttr}>
                ${(field.options || [])
                  .map(
                    (opt) =>
                      `<option value="${escapeHtml(opt)}" ${String(opt) === String(val) ? 'selected' : ''}>${opt === '' ? '— Ninguno —' : escapeHtml(opt)}</option>`
                  )
                  .join('')}
              </select>
            </div>
          `;
        }

        let inputType = 'text';
        let stepAttr = '';
        if (field.type === 'int') inputType = 'number';
        if (field.type === 'decimal') {
          inputType = 'number';
          stepAttr = 'step="any"';
        }
        if (field.type === 'date') inputType = 'date';
        if (field.type === 'email') inputType = 'email';
        if (field.type === 'password') inputType = 'password';

        const placeholder =
          field.type === 'password' && isEdit ? 'Dejar vacío para mantener actual' : '';

        return `
          <div class="col-md-6">
            <label for="${inputId}" class="form-label fw-bold small">${escapeHtml(field.label)}${reqStar}</label>
            <input type="${inputType}" ${stepAttr} class="form-control" id="${inputId}" name="${escapeHtml(field.name)}"
              value="${field.type === 'password' ? '' : escapeHtml(val)}"
              ${field.maxLength ? `maxlength="${field.maxLength}"` : ''}
              ${placeholder ? `placeholder="${placeholder}"` : ''}
              ${reqAttr} ${disabledAttr}>
          </div>
        `;
      })
      .join('');
  },
};
