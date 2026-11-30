import { escapeHtml } from './LayoutView.js';

/**
 * AuthView - Renderizado de feedback de autenticación y perfil + historial de pedidos
 */
export const AuthView = {
  showAlert(el, message, isError = true) {
    if (!el) return;
    el.className = `alert ${isError ? 'alert-danger' : 'alert-success'} mt-3`;
    el.setAttribute('role', 'alert');
    el.textContent = message;
    el.style.display = 'block';
  },

  hideAlert(el) {
    if (el) el.style.display = 'none';
  },

  renderAccountDashboard(container, user, orders, { onLogout }) {
    if (!container) return;
    const isAdmin = user.role === 'admin' || user.roles?.includes('admin');

    const ordersHtml =
      orders && orders.length > 0
        ? orders
            .map(
              (o) => `
          <tr>
            <td><strong>${escapeHtml(o.orderNumber)}</strong></td>
            <td>${new Date(o.fecha).toLocaleDateString('es-EC')}</td>
            <td><span class="badge bg-info text-dark">${escapeHtml(o.estadoPedido)}</span></td>
            <td>${o.items?.length || 0} ítem(s)</td>
            <td class="text-end fw-bold text-navy">$${Number(o.total).toFixed(2)}</td>
          </tr>`
            )
            .join('')
        : '<tr><td colspan="5" class="text-center text-muted py-4">Aún no has realizado pedidos en la plataforma.</td></tr>';

    container.innerHTML = `
      <div class="row g-4">
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm p-4" style="border-top: 5px solid var(--navy);">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold" style="width:52px; height:52px; background:var(--navy); font-size:1.3rem;">
                ${escapeHtml(user.username.charAt(0).toUpperCase())}
              </div>
              <div>
                <h1 class="h5 mb-0 text-navy">${escapeHtml(user.nombre || user.username)}</h1>
                <span class="badge ${isAdmin ? 'badge-role-admin' : 'badge-role-user'}">${isAdmin ? 'ADMINISTRADOR' : 'CLIENTE'}</span>
              </div>
            </div>
            <ul class="list-unstyled small text-muted mb-4">
              <li class="mb-1"><strong>Usuario:</strong> ${escapeHtml(user.username)}</li>
              <li class="mb-1"><strong>Correo:</strong> ${escapeHtml(user.email)}</li>
              <li><strong>CI/RUC:</strong> ${escapeHtml(user.cedula || 'N/A')}</li>
            </ul>
            <div class="d-grid gap-2">
              ${isAdmin ? '<a href="admin.html" class="btn btn-coral"><i class="bi bi-shield-lock-fill me-2" aria-hidden="true"></i>Ir al Panel Admin</a>' : ''}
              <a href="catalogo.html" class="btn btn-outline-navy"><i class="bi bi-grid-fill me-2" aria-hidden="true"></i>Ir al Catálogo</a>
              <button type="button" class="btn btn-outline-danger" id="btnProfileLogout">
                <i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>Cerrar Sesión
              </button>
            </div>
          </div>
        </div>

        <div class="col-lg-8">
          <div class="card border-0 shadow-sm p-4">
            <h2 class="h4 text-navy mb-3"><i class="bi bi-receipt me-2" style="color:var(--coral);" aria-hidden="true"></i>Mis Pedidos Confirmados (PostgreSQL)</h2>
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="table-light">
                  <tr>
                    <th scope="col">N° Pedido</th>
                    <th scope="col">Fecha</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Artículos</th>
                    <th scope="col" class="text-end">Total</th>
                  </tr>
                </thead>
                <tbody>${ordersHtml}</tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btnProfileLogout')?.addEventListener('click', onLogout);
  },
};
