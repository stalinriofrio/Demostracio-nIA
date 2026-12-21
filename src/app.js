/**
 * Mini-Checkout — capa DOM. Conecta el formulario con business-rules.js y api-mock.js.
 */
(function () {
  'use strict';

  const {
    PLANS,
    PHONE_COUNTRIES,
    DEFAULT_PHONE_COUNTRY_CODE,
    getDiscountRate,
    calculateSummary,
    validateOrder,
    IVA_RATE,
  } = window.BusinessRules;
  const { submitOrder, NetworkError } = window.ApiMock;

  const form = document.getElementById('checkout-form');
  const planSelect = document.getElementById('plan');
  const phoneCountrySelect = document.getElementById('phoneCountry');
  const submitBtn = document.getElementById('submit-btn');
  const messageEl = document.getElementById('message');
  const discountHint = document.getElementById('discount-hint');

  const summaryEls = {
    subtotal: document.getElementById('summary-subtotal'),
    discount: document.getElementById('summary-discount'),
    iva: document.getElementById('summary-iva'),
    total: document.getElementById('summary-total'),
  };

  const FIELD_NAMES = ['planId', 'quantity', 'discountCode', 'name', 'email', 'phoneCountryCode', 'phone', 'document'];

  const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

  function readForm() {
    const data = new FormData(form);
    return {
      planId: data.get('planId') || '',
      quantity: data.get('quantity'),
      discountCode: (data.get('discountCode') || '').trim(),
      name: (data.get('name') || '').trim(),
      email: (data.get('email') || '').trim(),
      phoneCountryCode: data.get('phoneCountryCode') || '',
      phone: (data.get('phone') || '').trim(),
      document: (data.get('document') || '').trim(),
    };
  }

  function populatePlans() {
    Object.values(PLANS).forEach((plan) => {
      const option = document.createElement('option');
      option.value = plan.id;
      option.textContent = `${plan.name} (${currency.format(plan.price)})`;
      planSelect.appendChild(option);
    });
  }

  function populatePhoneCountries() {
    PHONE_COUNTRIES.forEach((country) => {
      const option = document.createElement('option');
      const isDefault = country.code === DEFAULT_PHONE_COUNTRY_CODE;
      option.value = country.code;
      option.textContent = `${country.name} (${country.dialCode})`;
      option.defaultSelected = isDefault;
      option.selected = isDefault;
      phoneCountrySelect.appendChild(option);
    });
  }

  function renderSummary() {
    const values = readForm();
    const s = calculateSummary(values);

    summaryEls.subtotal.textContent = currency.format(s.subtotal);
    summaryEls.discount.textContent = s.discount > 0
      ? `-${currency.format(s.discount)}`
      : currency.format(0);
    summaryEls.iva.textContent = currency.format(s.iva);
    summaryEls.total.textContent = currency.format(s.total);

    if (values.discountCode && getDiscountRate(values.discountCode) === null) {
      discountHint.textContent = 'Código no válido: no se aplica descuento.';
    } else if (s.discountRate > 0) {
      discountHint.textContent = `Descuento del ${Math.round(s.discountRate * 100)} % aplicado.`;
    } else {
      discountHint.textContent = '';
    }
  }

  function showFieldErrors(errors) {
    FIELD_NAMES.forEach((field) => {
      const el = form.querySelector(`[data-error-for="${field}"]`);
      const input = form.elements[field];
      const message = errors[field] || '';
      if (el) el.textContent = message;
      if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
    });
  }

  function showMessage(type, text) {
    messageEl.hidden = false;
    messageEl.className = `message message-${type}`;
    messageEl.textContent = text;
  }

  function clearMessage() {
    messageEl.hidden = true;
    messageEl.className = 'message';
    messageEl.textContent = '';
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? 'Enviando…' : 'Confirmar solicitud';
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessage();

    const values = readForm();
    const { valid, errors } = validateOrder(values);
    showFieldErrors(errors);

    if (!valid) {
      showMessage('error', 'Revisa los campos marcados antes de continuar.');
      return;
    }

    const order = {
      planId: values.planId,
      quantity: Number(values.quantity),
      discountCode: values.discountCode,
      summary: calculateSummary(values),
      customer: {
        name: values.name,
        email: values.email,
        phoneCountryCode: values.phoneCountryCode,
        phone: values.phone,
        document: values.document,
      },
    };

    setLoading(true);
    try {
      const result = await submitOrder(order);
      showMessage('success', `Solicitud confirmada. Número de orden: ${result.orderId}.`);
      form.reset();
      planSelect.value = '';
      form.elements.quantity.value = '1';
      renderSummary();
    } catch (err) {
      if (err instanceof NetworkError) {
        showMessage('error', err.message);
      } else {
        showMessage('error', 'Ocurrió un error inesperado. Intenta de nuevo.');
      }
    } finally {
      setLoading(false);
    }
  }

  function init() {
    populatePlans();
    populatePhoneCountries();
    form.addEventListener('input', () => {
      renderSummary();
    });
    form.addEventListener('change', renderSummary);
    form.addEventListener('submit', handleSubmit);
    renderSummary();
  }

  init();
})();
