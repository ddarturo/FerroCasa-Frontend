import { escapeHtml, renderTablePagination } from './LayoutView.js';

/**
 * AdminView - Renderizado de métricas, CRUD de productos y visor de todas las tablas
 */
export const AdminView = {
  renderAccessDenied(mainEl) {
    if (!mainEl) return;
    mainEl.innerHTML = `
      <div class="container py-5">
        <div class="card border-0 shadow-sm p-5 text-center mx-auto" style="max-width: 580px; border-top: 6px solid #dc2626;">
          <i class="bi bi-shield-exclamation fs-1 text-danger mb-3" aria-hidden="true"></i>
          <h1 class="h3 text-navy">Acceso Restringido (403 Forbidden)</h1>
          <p class="text-muted mb-4" role="alert">
            Esta sección es exclusiva para usuarios con rol <strong>ADMIN</strong>. Inicia sesión con una cuenta administrativa para gestionar productos y tablas.
          </p>
          <div class="d-flex justify-content-center gap-3">
            <a href="login.html?redirect=admin.html" class="btn btn-coral">Iniciar Sesión Admin</a>
            <a href="index.html" class="btn btn-outline-navy">Volver al Inicio</a>
          </div>
        </div>
      </div>
    `;
  },

  renderStats(tables) {
    document.getElementById('statProducts').textContent = tables.productos?.length || 0;
    document.getElementById('statOrders').textContent = tables.pedidos?.length || 0;
    document.getElementById('statUsers').textContent = tables.usuarios?.length || 0;
    const revenue = (tables.pedidos || [])
      .filter((p) => p.estado !== 'CANCELADO')
      .reduce((s, p) => s + Number(p.total || 0), 0);
    document.getElementById('statRevenue').textContent = `$${revenue.toFixed(2)}`;
  },

  renderProductsCrudTable(
    tbody,
    productos,
    { onEdit, onDelete, page = 1, pageSize = 10, paginationEl = null, onPageChange = null }
  ) {
    if (!tbody) return;
    if (!productos || productos.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center py-4 text-muted">No hay productos registrados.</td></tr>';
      if (paginationEl) renderTablePagination(paginationEl, { totalItems: 0 });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(productos.length / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const slice = productos.slice((safePage - 1) * pageSize, safePage * pageSize);

    tbody.innerHTML = slice
      .map(
        (p) => `
      <tr>
        <td><code>${escapeHtml(p.codigo)}</code></td>
        <td><img src="${escapeHtml(p.imagen)}" alt="" style="width:42px; height:42px; object-fit:cover; border-radius:6px;"></td>
        <td><strong>${escapeHtml(p.nombre)}</strong></td>
        <td>${escapeHtml(p.categoria)}</td>
        <td class="text-end fw-bold">$${Number(p.precio).toFixed(2)}</td>
        <td class="text-center"><span class="badge ${p.stock > 5 ? 'bg-success' : 'bg-warning text-dark'}">${p.stock}</span></td>
        <td class="text-end text-nowrap">
          <button type="button" class="btn btn-sm btn-outline-navy me-1 btn-edit-prod" data-id="${escapeHtml(p.codigo)}" aria-label="Editar ${escapeHtml(p.nombre)}">
            <i class="bi bi-pencil-square" aria-hidden="true"></i>
          </button>
          <button type="button" class="btn btn-sm btn-outline-danger btn-del-prod" data-id="${escapeHtml(p.codigo)}" aria-label="Eliminar ${escapeHtml(p.nombre)}">
            <i class="bi bi-trash" aria-hidden="true"></i>
          </button>
        </td>
      </tr>`
      )
      .join('');

    tbody.querySelectorAll('.btn-edit-prod').forEach((btn) =>
      btn.addEventListener('click', () => onEdit(btn.getAttribute('data-id')))
    );
    tbody.querySelectorAll('.btn-del-prod').forEach((btn) =>
      btn.addEventListener('click', () => onDelete(btn.getAttribute('data-id')))
    );

    if (paginationEl && onPageChange) {
      renderTablePagination(paginationEl, {
        page: safePage,
        pageSize,
        totalItems: productos.length,
        itemLabel: 'productos',
        onPageChange,
      });
    }
  },

  renderDirectory35Tables(container, schemaData, query = '') {
    if (!container || !schemaData?.tables) return;
    const term = query.trim().toLowerCase();
    const filtered = term
      ? schemaData.tables.filter(
          (t) =>
            t.label.toLowerCase().includes(term) ||
            t.key.toLowerCase().includes(term) ||
            t.group.toLowerCase().includes(term)
        )
      : schemaData.tables;

    if (filtered.length === 0) {
      container.innerHTML =
        '<div class="col-12 text-center text-muted py-3">Ninguna tabla coincide con la búsqueda.</div>';
      return;
    }

    const groups = new Map();
    filtered.forEach((t, idx) => {
      if (!groups.has(t.group)) groups.set(t.group, []);
      groups.get(t.group).push({ ...t, num: schemaData.tables.indexOf(t) + 1 });
    });

    container.innerHTML = Array.from(groups.entries())
      .map(
        ([groupName, items]) => `
        <div class="col-12 mb-3">
          <h3 class="h6 text-uppercase fw-bold text-navy border-bottom pb-1 mb-2">${escapeHtml(groupName)} (${items.length})</h3>
          <div class="row g-2">
            ${items
              .map(
                (t) => `
              <div class="col-6 col-md-4 col-lg-3 col-xl-2">
                <a href="admin/${escapeHtml(t.key)}.html" class="card h-100 border text-decoration-none p-2 shadow-sm screen-dir-card">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <span class="badge bg-light text-dark border">#${t.num}</span>
                    <span class="badge bg-navy text-white">${t.count} reg.</span>
                  </div>
                  <strong class="text-navy small d-block">${escapeHtml(t.label)}</strong>
                  <code class="small text-muted">${escapeHtml(t.key)}</code>
                </a>
              </div>`
              )
              .join('')}
          </div>
        </div>`
      )
      .join('');
  },

  renderPurchaseFlowSelects(providers, products) {
    const prvSel = document.getElementById('poProveedor');
    const prdSel = document.getElementById('poProducto');
    const krdFilter = document.getElementById('kardexProductFilter');

    if (prvSel && providers) {
      prvSel.innerHTML = providers
        .map(
          (p) =>
            `<option value="${escapeHtml(p.prv_ci_ruc)}">${escapeHtml(p.prv_nombre)} (${escapeHtml(p.prv_ci_ruc)})</option>`
        )
        .join('');
    }

    if (prdSel && products) {
      prdSel.innerHTML = products
        .map(
          (p) =>
            `<option value="${escapeHtml(p.codigo)}" data-cost="${Number(p.precioCompra || p.precio * 0.7).toFixed(2)}">${escapeHtml(p.codigo)} — ${escapeHtml(p.nombre)} (Stock: ${p.stock})</option>`
        )
        .join('');
    }

    if (krdFilter && products) {
      const current = krdFilter.value || 'ALL';
      krdFilter.innerHTML =
        '<option value="ALL">Todos los productos</option>' +
        products
          .map(
            (p) =>
              `<option value="${escapeHtml(p.codigo)}" ${p.codigo === current ? 'selected' : ''}>${escapeHtml(p.codigo)} — ${escapeHtml(p.nombre)}</option>`
          )
          .join('');
    }
  },

  renderPurchaseOrders(
    tbody,
    orders,
    { onReceive, page = 1, pageSize = 8, paginationEl = null, onPageChange = null }
  ) {
    if (!tbody) return;
    if (!orders || orders.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="6" class="text-center text-muted py-3">Sin órdenes de compra registradas.</td></tr>';
      if (paginationEl) renderTablePagination(paginationEl, { totalItems: 0 });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(orders.length / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const slice = orders.slice((safePage - 1) * pageSize, safePage * pageSize);

    tbody.innerHTML = slice
      .map((o) => {
        const isPending = o.estado !== 'R';
        const itemsTxt = (o.items || [])
          .map((i) => `${escapeHtml(i.productoCodigo)} × ${i.cantidad}`)
          .join(', ');
        const lotesTxt = (o.lotes || [])
          .map((l) => `Lote #${l.lotNumero} (Saldo: ${l.saldo})`)
          .join(', ');
        return `
        <tr>
          <td><strong>${escapeHtml(o.codigo)}</strong></td>
          <td>${escapeHtml(o.proveedorNombre)}</td>
          <td><small>${itemsTxt}</small></td>
          <td><span class="badge ${o.estado === 'R' ? 'bg-success' : 'bg-warning text-dark'}">${escapeHtml(o.estadoLabel)}</span></td>
          <td class="text-end fw-bold">$${Number(o.monto).toFixed(2)}</td>
          <td class="text-end">
            ${
              isPending
                ? `<button type="button" class="btn btn-sm btn-coral btn-receive-oc" data-id="${o.numero}">
                    <i class="bi bi-box-arrow-in-down me-1" aria-hidden="true"></i>Recibir en Bodega
                  </button>`
                : `<small class="text-success fw-bold">${lotesTxt || 'Ingresado en BOD1'}</small>`
            }
          </td>
        </tr>`;
      })
      .join('');

    tbody.querySelectorAll('.btn-receive-oc').forEach((btn) =>
      btn.addEventListener('click', () => onReceive(btn.getAttribute('data-id')))
    );

    if (paginationEl && onPageChange) {
      renderTablePagination(paginationEl, {
        page: safePage,
        pageSize,
        totalItems: orders.length,
        itemLabel: 'órdenes de compra',
        onPageChange,
      });
    }
  },

  renderKardexTable(
    tbody,
    movements,
    { page = 1, pageSize = 10, paginationEl = null, onPageChange = null } = {}
  ) {
    if (!tbody) return;
    if (!movements || movements.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="8" class="text-center text-muted py-3">Sin movimientos Kardex registrados.</td></tr>';
      if (paginationEl) renderTablePagination(paginationEl, { totalItems: 0 });
      return;
    }

    const totalPages = Math.max(1, Math.ceil(movements.length / pageSize));
    const safePage = Math.min(Math.max(1, page), totalPages);
    const slice = movements.slice((safePage - 1) * pageSize, safePage * pageSize);

    tbody.innerHTML = slice
      .map((m) => {
        const isIng = m.transaccionTipo === 'I';
        const docRef = m.facturaCodigo
          ? `Venta ${escapeHtml(m.facturaCodigo)}`
          : m.ordenCompraNumero
            ? `Compra OC-${String(m.ordenCompraNumero).padStart(4, '0')}`
            : 'Ajuste';
        return `
        <tr>
          <td><strong>#${m.numero}</strong></td>
          <td><small>${new Date(m.fecha).toLocaleString('es-EC')}</small></td>
          <td><code>${escapeHtml(m.productoCodigo)}</code> <small>${escapeHtml(m.productoNombre)}</small></td>
          <td>
            <span class="badge ${isIng ? 'bg-success' : 'bg-danger'}">
              ${escapeHtml(m.transaccionCodigo)} (${isIng ? 'INGRESO' : 'EGRESO'})
            </span>
          </td>
          <td>${escapeHtml(m.bodCodigo)}</td>
          <td>${m.loteNumero ? `<code>Lote #${m.loteNumero}</code>` : '—'}</td>
          <td><small>${docRef}</small></td>
          <td class="text-end fw-bold ${isIng ? 'text-success' : 'text-danger'}">${isIng ? '+' : '-'}${m.cantidad}</td>
        </tr>`;
      })
      .join('');

    if (paginationEl && onPageChange) {
      renderTablePagination(paginationEl, {
        page: safePage,
        pageSize,
        totalItems: movements.length,
        itemLabel: 'movimientos',
        onPageChange,
      });
    }
  },

  renderDatabaseTable(
    headEl,
    bodyEl,
    tabName,
    tablesData,
    { onOrderStatusChange, page = 1, pageSize = 10, paginationEl = null, onPageChange = null }
  ) {
    if (!headEl || !bodyEl) return;

    const getSlice = (rows, label) => {
      const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      const safePage = Math.min(Math.max(1, page), totalPages);
      if (paginationEl && onPageChange) {
        renderTablePagination(paginationEl, {
          page: safePage,
          pageSize,
          totalItems: rows.length,
          itemLabel: label,
          onPageChange,
        });
      }
      return rows.slice((safePage - 1) * pageSize, safePage * pageSize);
    };

    if (tabName === 'pedidos') {
      headEl.innerHTML = '<tr><th scope="col">N° Pedido</th><th scope="col">Cliente</th><th scope="col">Fecha</th><th scope="col">Pago / Entrega</th><th scope="col">Estado</th><th scope="col" class="text-end">Total</th></tr>';
      const slice = getSlice(tablesData.pedidos || [], 'pedidos');
      bodyEl.innerHTML = slice.length
        ? slice
            .map(
              (o) => `
          <tr>
            <td><strong>${escapeHtml(o.codigo)}</strong></td>
            <td>${escapeHtml(o.cliente)}</td>
            <td>${new Date(o.fecha).toLocaleString('es-EC')}</td>
            <td><small>${escapeHtml(o.metodoPago)} · ${escapeHtml(o.entrega)}</small></td>
            <td>
              <select class="form-select form-select-sm order-status-select" data-id="${o.numero}" aria-label="Cambiar estado de pedido ${escapeHtml(o.codigo)}">
                ${['PENDIENTE', 'PAGADO', 'EN_PREPARACION', 'ENVIADO', 'ENTREGADO', 'CANCELADO']
                  .map((st) => `<option value="${st}" ${o.estado === st ? 'selected' : ''}>${st}</option>`)
                  .join('')}
              </select>
            </td>
            <td class="text-end fw-bold text-navy">$${Number(o.total).toFixed(2)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="6" class="text-center text-muted py-3">Sin pedidos registrados.</td></tr>';

      bodyEl.querySelectorAll('.order-status-select').forEach((sel) =>
        sel.addEventListener('change', () => onOrderStatusChange(sel.getAttribute('data-id'), sel.value))
      );
      return;
    }

    if (tabName === 'usuarios') {
      headEl.innerHTML = '<tr><th scope="col">ID</th><th scope="col">Username</th><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Roles</th><th scope="col">Estado</th></tr>';
      const slice = getSlice(tablesData.usuarios || [], 'usuarios');
      bodyEl.innerHTML = slice
        .map(
          (u) => `
        <tr>
          <td>${u.id}</td>
          <td><strong>${escapeHtml(u.username)}</strong></td>
          <td>${escapeHtml(u.nombre)}</td>
          <td>${escapeHtml(u.correo)}</td>
          <td>${(u.roles || []).map((r) => `<span class="badge ${r === 'ADMIN' ? 'badge-role-admin' : 'badge-role-user'} me-1">${escapeHtml(r)}</span>`).join('')}</td>
          <td><span class="badge bg-success">${escapeHtml(u.estado)}</span></td>
        </tr>`
        )
        .join('');
      return;
    }

    if (tabName === 'stockBodega') {
      headEl.innerHTML = '<tr><th scope="col">Código</th><th scope="col">Producto</th><th scope="col">Bodega</th><th scope="col">Pasillo</th><th scope="col" class="text-end">Existencia</th></tr>';
      const slice = getSlice(tablesData.stockBodega || [], 'registros de bodega');
      bodyEl.innerHTML = slice
        .map(
          (s) => `
        <tr>
          <td><code>${escapeHtml(s.productoCodigo)}</code></td>
          <td>${escapeHtml(s.productoNombre)}</td>
          <td>${escapeHtml(s.bodega)}</td>
          <td>${escapeHtml(s.pasillo || 'General')}</td>
          <td class="text-end fw-bold">${s.existencia}</td>
        </tr>`
        )
        .join('');
      return;
    }

    if (tabName === 'categorias') {
      headEl.innerHTML = '<tr><th scope="col">Código</th><th scope="col">Nombre</th><th scope="col">Descripción</th><th scope="col">Estado</th></tr>';
      const slice = getSlice(tablesData.categorias || [], 'categorías');
      bodyEl.innerHTML = slice
        .map(
          (c) => `
        <tr>
          <td><code>${escapeHtml(c.cat_codigo)}</code></td>
          <td><strong>${escapeHtml(c.cat_nombre)}</strong></td>
          <td>${escapeHtml(c.cat_descripcion)}</td>
          <td><span class="badge bg-success">${escapeHtml(c.cat_estado)}</span></td>
        </tr>`
        )
        .join('');
      return;
    }

    if (tabName === 'marcas') {
      headEl.innerHTML = '<tr><th scope="col">Código</th><th scope="col">Marca</th><th scope="col">Garantía (Meses)</th><th scope="col">Estado</th></tr>';
      const slice = getSlice(tablesData.marcas || [], 'marcas');
      bodyEl.innerHTML = slice
        .map(
          (m) => `
        <tr>
          <td><code>${escapeHtml(m.mar_codigo)}</code></td>
          <td><strong>${escapeHtml(m.mar_nombre)}</strong></td>
          <td>${m.mar_garantia_meses} meses</td>
          <td><span class="badge bg-success">${escapeHtml(m.mar_estado)}</span></td>
        </tr>`
        )
        .join('');
      return;
    }

    if (tabName === 'cupones') {
      headEl.innerHTML = '<tr><th scope="col">Código</th><th scope="col">Descripción</th><th scope="col">Descuento</th><th scope="col">Estado</th></tr>';
      const slice = getSlice(tablesData.cupones || [], 'cupones');
      bodyEl.innerHTML = slice
        .map(
          (c) => `
        <tr>
          <td><code>${escapeHtml(c.codigo)}</code></td>
          <td>${escapeHtml(c.descripcion)}</td>
          <td class="fw-bold">${c.porcentaje}%</td>
          <td><span class="badge bg-success">${escapeHtml(c.estado)}</span></td>
        </tr>`
        )
        .join('');
      return;
    }

    if (tabName === 'clientes') {
      headEl.innerHTML = '<tr><th scope="col">Cédula / RUC</th><th scope="col">Nombre</th><th scope="col">Correo</th><th scope="col">Teléfono</th><th scope="col">Tipo</th></tr>';
      const slice = getSlice(tablesData.clientes || [], 'clientes');
      bodyEl.innerHTML = slice
        .map(
          (c) => `
        <tr>
          <td><code>${escapeHtml(c.cli_ci_ruc)}</code></td>
          <td><strong>${escapeHtml(c.cli_nombre)}</strong></td>
          <td>${escapeHtml(c.cli_correo)}</td>
          <td>${escapeHtml(c.cli_telefono)}</td>
          <td><span class="badge bg-secondary">${escapeHtml(c.cli_tipo_cliente)}</span></td>
        </tr>`
        )
        .join('');
    }
  },
};
