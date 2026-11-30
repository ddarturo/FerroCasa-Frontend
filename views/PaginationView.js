/**
 * PaginationView - Renderizado de paginación adaptativa (imitando Clase16Nov + WCAG 2.2 AA)
 */
export const PaginationView = {
  render(container, pagination, onPageChange) {
    if (!container) return;
    const { currentPage, totalPages } = pagination || { currentPage: 1, totalPages: 1 };

    if (totalPages <= 1) {
      container.innerHTML = '';
      return;
    }

    // Ajuste dinámico según el ancho de ventana (igual que Clase16Nov)
    const isSmallScreen = window.innerWidth < 640;
    const delta = isSmallScreen ? 1 : 2;
    const start = Math.max(1, currentPage - delta);
    const end = Math.min(totalPages, currentPage + delta);

    let html = `
      <button type="button" class="p-btn" data-page="1" ${currentPage === 1 ? 'disabled' : ''} title="Primera página" aria-label="Primera página">
        <i class="bi bi-chevron-double-left" aria-hidden="true"></i>
      </button>
      <button type="button" class="p-btn" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} title="Página anterior" aria-label="Página anterior">
        <i class="bi bi-chevron-left" aria-hidden="true"></i>
      </button>
    `;

    for (let i = start; i <= end; i++) {
      const isActive = i === currentPage;
      html += `
        <button type="button" class="p-btn ${isActive ? 'active' : ''}" data-page="${i}" ${isActive ? 'aria-current="page"' : ''} aria-label="Página ${i}">
          ${i}
        </button>
      `;
    }

    html += `
      <button type="button" class="p-btn" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} title="Página siguiente" aria-label="Página siguiente">
        <i class="bi bi-chevron-right" aria-hidden="true"></i>
      </button>
      <button type="button" class="p-btn" data-page="${totalPages}" ${currentPage === totalPages ? 'disabled' : ''} title="Última página (${totalPages})" aria-label="Última página (${totalPages})">
        <i class="bi bi-chevron-double-right" aria-hidden="true"></i>
      </button>
    `;

    container.innerHTML = html;

    container.querySelectorAll('.p-btn:not([disabled])').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const targetPage = parseInt(btn.getAttribute('data-page'), 10);
        if (!isNaN(targetPage) && targetPage !== currentPage) {
          onPageChange(targetPage, e.detail === 0);
        }
      });
    });
  },
};
