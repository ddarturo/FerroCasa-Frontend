import { escapeHtml } from './LayoutView.js';

/**
 * ConfirmationView - Renderiza factura oficial generada desde PostgreSQL
 */
export const ConfirmationView = {
  renderReceipt(order) {
    if (!order) return;

    document.getElementById('displayOrderNumber').textContent = order.orderNumber;
    const firstName = (order.cliente?.nombre || 'Cliente').split(' ')[0];
    document.getElementById('orderSuccessTitle').textContent = `¡Gracias por tu compra, ${firstName}!`;

    document.getElementById('recName').textContent = order.cliente?.nombre || '';
    document.getElementById('recId').textContent = order.cliente?.cedula || '';
    document.getElementById('recEmail').textContent = order.cliente?.correo || '';
    document.getElementById('recPhone').textContent = order.cliente?.telefono || '';
    document.getElementById('recCity').textContent =
      order.tipoEntrega === 'RETIRO_TIENDA'
        ? `${order.sucursal || 'Matriz Quito Norte'} (Retiro en Tienda)`
        : order.sucursal || 'Matriz Quito';
    document.getElementById('recAddress').textContent =
      order.cliente?.direccion || order.sucursalDireccion || '';
    document.getElementById('recDate').textContent = new Date(order.fecha).toLocaleString('es-EC');
    document.getElementById('recPayment').textContent = order.metodoPago || 'TARJETA';

    const tbody = document.getElementById('receiptTableBody');
    tbody.innerHTML = (order.items || [])
      .map(
        (it) => `
        <tr>
          <td><strong>${escapeHtml(it.nombre)}</strong></td>
          <td class="text-center">${it.cantidad}</td>
          <td class="text-end">$${Number(it.precioUnitario).toFixed(2)}</td>
          <td class="text-end">$${Number(it.subtotalLinea).toFixed(2)}</td>
        </tr>
      `
      )
      .join('');

    document.getElementById('recSubtotal').textContent = `$${Number(order.subtotal).toFixed(2)}`;
    if (order.descuento > 0) {
      document.getElementById('recDiscountRow').style.display = 'table-row';
      document.getElementById('recDiscount').textContent = `-$${Number(order.descuento).toFixed(2)}`;
    }
    document.getElementById('recIva').textContent = `$${Number(order.iva).toFixed(2)}`;
    document.getElementById('recShipping').textContent =
      order.costoEnvio === 0 ? 'Gratis ($0.00)' : `$${Number(order.costoEnvio).toFixed(2)}`;
    document.getElementById('recTotal').textContent = `$${Number(order.total).toFixed(2)}`;
  },
};
