import { escapeHtml } from './LayoutView.js';

/**
 * CheckoutView - Renderiza resumen en checkout, autocompleta cliente autenticado y muestra alertas
 */
export const CheckoutView = {
  renderSummary(items, totals) {
    const itemsList = document.getElementById('checkoutItemsList');
    if (itemsList) {
      itemsList.innerHTML = items
        .map(
          (item) => `
          <div class="d-flex align-items-center gap-2 mb-2 pb-2 border-bottom">
            <img src="${escapeHtml(item.imagen)}" alt="" style="width:48px; height:48px; object-fit:cover; border-radius:4px;">
            <div class="flex-grow-1 small">
              <strong class="d-block text-navy text-truncate" style="max-width:200px;">${escapeHtml(item.nombre)}</strong>
              <span class="text-muted">${item.quantity} ${escapeHtml(item.unmCodigo || 'und')} x $${Number(item.precio).toFixed(2)}</span>
            </div>
            <strong class="text-navy small">$${(item.quantity * item.precio).toFixed(2)}</strong>
          </div>
        `
        )
        .join('');
    }

    document.getElementById('chkSubtotal').textContent = `$${totals.subtotal.toFixed(2)}`;
    if (totals.discount > 0) {
      document.getElementById('chkDiscountRow').style.display = 'flex';
      document.getElementById('chkDiscount').textContent = `-$${totals.discount.toFixed(2)}`;
    }
    document.getElementById('chkIva').textContent = `$${totals.iva.toFixed(2)}`;
    document.getElementById('chkShipping').textContent =
      totals.shipping === 0 ? 'Gratis' : `$${totals.shipping.toFixed(2)}`;
    document.getElementById('chkTotal').textContent = `$${totals.total.toFixed(2)}`;
  },

  prefillUser(user) {
    if (!user) return;
    const nameField = document.getElementById('custName');
    const idField = document.getElementById('custId');
    const emailField = document.getElementById('custEmail');
    const phoneField = document.getElementById('custPhone');
    const addrField = document.getElementById('shippingAddress');

    if (nameField && !nameField.value && user.nombre) nameField.value = user.nombre;
    if (idField && !idField.value && user.cedula) idField.value = user.cedula;
    if (emailField && !emailField.value && user.email) emailField.value = user.email;
    if (phoneField && !phoneField.value && user.telefono) phoneField.value = user.telefono;
    if (addrField && !addrField.value && user.direccion) addrField.value = user.direccion;
  },

  populatePickupStores(stores, selectedCode) {
    const select = document.getElementById('pickupStore');
    if (!select || !Array.isArray(stores)) return;
    select.innerHTML = stores
      .map(
        (s) =>
          `<option value="${escapeHtml(s.codigo)}">${escapeHtml(s.descripcion)} (${escapeHtml(s.ciudad)})</option>`
      )
      .join('');
    if (selectedCode && stores.some((s) => s.codigo === selectedCode)) {
      select.value = selectedCode;
    }
  },

  populateCities(cities, preferredCity = '') {
    const citySelect = document.getElementById('shippingCity');
    if (!citySelect || !Array.isArray(cities) || cities.length === 0) return;

    const currentVal = preferredCity || citySelect.value || 'Quito';
    const seen = new Set();
    const options = [];

    cities.forEach((c) => {
      const fullName = String(c.nombre || '').trim();
      if (!fullName) return;
      const shortVal = fullName.split(',')[0].trim() || fullName;
      if (seen.has(shortVal.toLowerCase())) return;
      seen.add(shortVal.toLowerCase());
      options.push({
        value: shortVal,
        label: c.provincia && !fullName.includes(c.provincia) ? `${fullName} (${c.provincia})` : fullName,
      });
    });

    if (!seen.has('santo domingo')) {
      options.push({ value: 'Santo Domingo', label: 'Santo Domingo' });
    }

    citySelect.innerHTML = options
      .map((o) => `<option value="${escapeHtml(o.value)}">${escapeHtml(o.label)}</option>`)
      .join('');

    this.setCitySelection(currentVal);
  },

  setCitySelection(cityStr) {
    const citySelect = document.getElementById('shippingCity');
    if (!citySelect || !cityStr) return;
    const prefix = String(cityStr).split(',')[0].trim().toLowerCase();
    const match = Array.from(citySelect.options).find(
      (opt) =>
        opt.value.toLowerCase() === prefix ||
        opt.value.toLowerCase().includes(prefix) ||
        prefix.includes(opt.value.toLowerCase())
    );
    if (match) {
      citySelect.value = match.value;
    } else {
      const opt = document.createElement('option');
      opt.value = String(cityStr).split(',')[0].trim() || cityStr;
      opt.textContent = cityStr;
      citySelect.appendChild(opt);
      citySelect.value = opt.value;
    }
  },

  applyDeliveryMode({ deliveryType, store, savedDelivery }) {
    const storeGroup = document.getElementById('pickupStoreGroup');
    const storeSelect = document.getElementById('pickupStore');
    const storeDetails = document.getElementById('pickupStoreDetails');
    const cityLabel = document.getElementById('shippingCityLabel');
    const addrLabel = document.getElementById('shippingAddressLabel');
    const notesLabel = document.getElementById('shippingNotesLabel');
    const addrField = document.getElementById('shippingAddress');
    const addrErr = document.getElementById('shippingAddressError');
    const notesField = document.getElementById('shippingNotes');

    if (deliveryType === 'RETIRO_TIENDA' && store) {
      if (storeGroup) storeGroup.style.display = 'block';
      if (storeSelect && store.codigo) storeSelect.value = store.codigo;
      if (storeDetails) {
        storeDetails.innerHTML = `
          <div class="fw-bold text-dark">
            ${escapeHtml(store.descripcion)}
            <span class="badge bg-success ms-1">Tienda seleccionada</span>
          </div>
          <div><i class="bi bi-geo-alt me-1" aria-hidden="true"></i>${escapeHtml(store.direccion)} · ${escapeHtml(store.ciudad)}</div>
          <div class="text-muted"><i class="bi bi-clock me-1" aria-hidden="true"></i>${escapeHtml(store.horario || 'Lun-Sáb 08:30 - 18:30')} · Tel: ${escapeHtml(store.telefono || '(02) 299-8800')}</div>
        `;
      }

      if (cityLabel) {
        cityLabel.innerHTML = 'Ciudad de la Tienda <span class="required-mark" aria-hidden="true">*</span>';
      }
      if (addrLabel) {
        addrLabel.innerHTML = 'Dirección de la Tienda Seleccionada <span class="required-mark" aria-hidden="true">*</span>';
      }
      if (notesLabel) {
        notesLabel.textContent = 'Indicaciones para Retiro en Tienda';
      }

      this.setCitySelection(store.ciudad);

      if (addrField) {
        addrField.value = `${store.descripcion} - ${store.direccion}`;
        addrField.readOnly = true;
        addrField.classList.add('bg-light');
        addrField.classList.remove('is-invalid');
        addrField.setAttribute('aria-invalid', 'false');
      }
      if (addrErr) addrErr.style.display = 'none';

      if (notesField && (!notesField.value.trim() || notesField.dataset.autoPickup === '1')) {
        notesField.value = `Retiro en tienda: ${store.descripcion} (${store.horario || 'Horario comercial'})`;
        notesField.dataset.autoPickup = '1';
      }
    } else {
      if (storeGroup) storeGroup.style.display = 'none';
      if (cityLabel) {
        cityLabel.innerHTML = 'Ciudad de Destino <span class="required-mark" aria-hidden="true">*</span>';
      }
      if (addrLabel) {
        addrLabel.innerHTML = 'Calle Principal y Número <span class="required-mark" aria-hidden="true">*</span>';
      }
      if (notesLabel) {
        notesLabel.textContent = 'Referencia u Horario de Recepción en Obra';
      }

      if (addrField) {
        addrField.readOnly = false;
        addrField.classList.remove('bg-light');
        addrField.value = savedDelivery?.direccion ?? '';
      }
      if (notesField && notesField.dataset.autoPickup === '1') {
        notesField.value = savedDelivery?.notas ?? '';
        delete notesField.dataset.autoPickup;
      }
    }
  },

  showAuthRequiredBanner() {
    const main = document.getElementById('main-content');
    if (!main) return;
    main.innerHTML = `
      <div class="container py-5">
        <div class="card border-0 shadow-sm p-5 text-center mx-auto" style="max-width: 620px; border-top: 6px solid var(--coral);">
          <i class="bi bi-shield-lock-fill fs-1 mb-3" style="color: var(--coral);" aria-hidden="true"></i>
          <h1 class="h3 text-navy mb-2">Inicio de Sesión Obligatorio</h1>
          <p class="text-muted mb-4" role="alert">
            Por seguridad y facturación electrónica, debes iniciar sesión o registrarte antes de confirmar tu pedido. Tu carrito se mantendrá guardado automáticamente.
          </p>
          <div class="d-flex justify-content-center gap-3 flex-wrap">
            <a href="login.html?redirect=checkout.html" class="btn btn-coral btn-lg">
              <i class="bi bi-box-arrow-in-right me-2" aria-hidden="true"></i>Iniciar Sesión / Registrarme
            </a>
            <a href="carrito.html" class="btn btn-outline-navy btn-lg">Volver al Carrito</a>
          </div>
        </div>
      </div>
    `;
  },

  setSubmitting(isSubmitting) {
    const btn = document.getElementById('btnSubmitOrder');
    if (!btn) return;
    btn.disabled = isSubmitting;
    btn.innerHTML = isSubmitting
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Procesando en PostgreSQL...'
      : '<i class="bi bi-check-circle-fill me-2" aria-hidden="true"></i> Confirmar Pedido y Procesar Pago';
  },
};
