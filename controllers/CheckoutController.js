import { CartModel } from '../models/CartModel.js';
import { AuthModel } from '../models/AuthModel.js';
import { OrderModel } from '../models/OrderModel.js';
import { CheckoutView } from '../views/CheckoutView.js';
import { LayoutView } from '../views/LayoutView.js';

/**
 * CheckoutController - Exige autenticación JWT, valida formulario y registra pedido vía POST /api/pedidos
 */
document.addEventListener('DOMContentLoaded', () => {
  if (!AuthModel.isAuthenticated()) {
    CheckoutView.showAuthRequiredBanner();
    return;
  }

  const items = CartModel.getItems();
  if (items.length === 0) {
    LayoutView.showToast('Tu carrito está vacío. Te redirigimos al catálogo.', 'warning');
    setTimeout(() => {
      window.location.href = 'catalogo.html';
    }, 900);
    return;
  }

  const totals = CartModel.getTotals();
  CheckoutView.renderSummary(items, totals);
  CheckoutView.prefillUser(AuthModel.getUser());

  const payRadios = document.querySelectorAll('input[name="paymentMethod"]');
  const cardBlock = document.getElementById('cardDetailsBlock');
  payRadios.forEach((r) => {
    r.addEventListener('change', () => {
      if (cardBlock) {
        cardBlock.style.display = document.getElementById('payCard')?.checked ? 'block' : 'none';
      }
    });
  });

  const form = document.getElementById('checkoutForm');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();

    let isValid = true;
    let firstInvalidField = null;

    const validateField = (inputId, errorId, checkFn) => {
      const field = document.getElementById(inputId);
      const err = document.getElementById(errorId);
      if (!field) return true;
      const ok = checkFn(field.value);
      if (!ok) {
        field.classList.add('is-invalid');
        field.setAttribute('aria-invalid', 'true');
        if (err) err.style.display = 'flex';
        isValid = false;
        if (!firstInvalidField) firstInvalidField = field;
      } else {
        field.classList.remove('is-invalid');
        field.setAttribute('aria-invalid', 'false');
        if (err) err.style.display = 'none';
      }
      return ok;
    };

    validateField('custName', 'custNameError', (v) => v.trim().length >= 3);
    validateField('custId', 'custIdError', (v) => {
      const digits = v.trim().replace(/\D/g, '');
      return digits.length === 10 || digits.length === 13;
    });
    validateField('custEmail', 'custEmailError', (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()));
    validateField('custPhone', 'custPhoneError', (v) => v.trim().replace(/\D/g, '').length >= 9);
    validateField('shippingAddress', 'shippingAddressError', (v) => v.trim().length >= 4);

    const termsField = document.getElementById('acceptTerms');
    const termsError = document.getElementById('termsError');
    if (termsField && !termsField.checked) {
      if (termsError) termsError.style.display = 'flex';
      isValid = false;
      if (!firstInvalidField) firstInvalidField = termsField;
    } else if (termsError) {
      termsError.style.display = 'none';
    }

    if (!isValid) {
      firstInvalidField?.focus();
      return;
    }

    const paymentMethodMap = {
      card: 'TARJETA',
      transfer: 'TRANSFERENCIA',
      cash: 'CONTRAENTREGA',
      cod: 'CONTRAENTREGA',
    };
    const rawPay = document.querySelector('input[name="paymentMethod"]:checked')?.value || 'card';
    const coupon = CartModel.getAppliedCoupon();

    CheckoutView.setSubmitting(true);

    try {
      const deliveryType = document.getElementById('deliveryType')?.value || 'DOMICILIO';
      const shippingNotesVal = document.getElementById('shippingNotes')?.value.trim() || undefined;
      const orderPayload = {
        items: items.map((i) => ({
          productoId: i.id,
          cantidad: i.quantity,
        })),
        tipoEntrega: deliveryType,
        metodoPago: paymentMethodMap[rawPay] || 'TARJETA',
        cupon: coupon?.code || null,
        ciudad: document.getElementById('shippingCity')?.value || 'Quito, Pichincha',
        direccion: document.getElementById('shippingAddress')?.value.trim(),
        notas: shippingNotesVal,
      };

      const createdOrder = await OrderModel.createOrder(orderPayload);
      CartModel.saveLastOrder(createdOrder);
      CartModel.clearCart();

      window.location.href = `confirmacion.html?order=${encodeURIComponent(createdOrder.orderNumber)}`;
    } catch (err) {
      CheckoutView.setSubmitting(false);
      LayoutView.showToast(err.message, 'error');
      const alertBox = document.getElementById('checkoutApiAlert');
      if (alertBox) {
        alertBox.textContent = err.message;
        alertBox.style.display = 'block';
        alertBox.focus();
      }
    }
  });
});
