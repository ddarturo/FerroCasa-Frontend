import { CartModel } from '../models/CartModel.js';
import { AuthModel } from '../models/AuthModel.js';
import { OrderModel } from '../models/OrderModel.js';
import { ConfirmationView } from '../views/ConfirmationView.js';
import { LayoutView } from '../views/LayoutView.js';

/**
 * ConfirmationController - Carga la factura confirmada desde localStorage o desde la API
 */
document.addEventListener('DOMContentLoaded', async () => {
  let order = CartModel.getLastOrder();
  const orderParam = new URLSearchParams(window.location.search).get('order');

  if ((!order || (orderParam && order.orderNumber !== orderParam)) && AuthModel.isAuthenticated()) {
    try {
      const myOrders = await OrderModel.getMyOrders();
      if (orderParam) {
        order = myOrders.find((o) => o.orderNumber === orderParam) || myOrders[0];
      } else {
        order = myOrders[0];
      }
    } catch (err) {
      LayoutView.showToast(err.message, 'error');
    }
  }

  if (order) {
    ConfirmationView.renderReceipt(order);
  }
});
