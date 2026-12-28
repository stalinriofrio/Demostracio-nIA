/**
 * Mini-Checkout — reglas de negocio (v1.0)
 * Lógica pura: sin acceso al DOM. Compatible con navegador (global
 * `BusinessRules`) y con Node (module.exports) para pruebas.
 */
(function (root) {
  'use strict';

  /** Tasa de IVA aplicada sobre la base imponible (subtotal - descuento). */
  const IVA_RATE = 0.15;

  /** Catálogo de planes. Precios en USD, sin IVA. */
  const PLANS = Object.freeze({
    basico: Object.freeze({ id: 'basico', name: 'Plan Básico', price: 25 }),
    pro: Object.freeze({ id: 'pro', name: 'Plan Pro', price: 50 }),
    empresa: Object.freeze({ id: 'empresa', name: 'Plan Empresa', price: 100 }),
  });

  /** Códigos de descuento válidos: código -> porcentaje (0.10 = 10 %). */
  const DISCOUNT_CODES = Object.freeze({
    DESC10: 0.10,
    PRO20: 0.20,
  });

  /**
   * Países disponibles para el prefijo telefónico.
   * phoneLength: dígitos del número nacional (sin prefijo).
   */
  const PHONE_COUNTRIES = Object.freeze([
    Object.freeze({ code: 'EC', name: 'Ecuador', dialCode: '+593', phoneLength: 10 }),
    Object.freeze({ code: 'CO', name: 'Colombia', dialCode: '+57', phoneLength: 10 }),
    Object.freeze({ code: 'MX', name: 'México', dialCode: '+52', phoneLength: 10 }),
    Object.freeze({ code: 'PE', name: 'Perú', dialCode: '+51', phoneLength: 9 }),
    Object.freeze({ code: 'US', name: 'Estados Unidos', dialCode: '+1', phoneLength: 10 }),
    Object.freeze({ code: 'ES', name: 'España', dialCode: '+34', phoneLength: 9 }),
  ]);

  const DEFAULT_PHONE_COUNTRY_CODE = 'EC';

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const DOCUMENT_REGEX = /^[A-Za-z0-9]{5,20}$/;

  /** Redondea a 2 decimales (centavos). */
  function round2(value) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }

  /** Devuelve el plan por id o null si no existe. */
  function getPlan(planId) {
    return Object.prototype.hasOwnProperty.call(PLANS, planId) ? PLANS[planId] : null;
  }

  /** Devuelve el país de teléfono por código (ej. 'EC') o null si no existe. */
  function getPhoneCountry(code) {
    return PHONE_COUNTRIES.find((country) => country.code === code) || null;
  }

  /**
   * Devuelve la tasa de descuento del código.
   * - Código vacío  -> 0 (sin descuento, no es error).
   * - Código válido -> porcentaje (ej. 0.10).
   * - Código inválido -> null.
   */
  function getDiscountRate(code) {
    const normalized = typeof code === 'string' ? code.trim().toUpperCase() : '';
    if (normalized === '') return 0;
    return Object.prototype.hasOwnProperty.call(DISCOUNT_CODES, normalized)
      ? DISCOUNT_CODES[normalized]
      : null;
  }

  /**
   * Calcula el resumen económico del pedido.
   * Orden: subtotal -> descuento sobre subtotal -> base imponible -> IVA -> total.
   * Entradas inválidas producen importes en 0 (la validación se hace en validateOrder).
   */
  function calculateSummary({ planId, quantity, discountCode } = {}) {
    const plan = getPlan(planId);
    const qty = Number(quantity);
    const validQty = Number.isInteger(qty) && qty >= 1 ? qty : 0;
    const price = plan ? plan.price : 0;

    const subtotal = round2(price * validQty);
    const rateOrNull = getDiscountRate(discountCode);
    const discountRate = rateOrNull === null ? 0 : rateOrNull;
    const discount = round2(subtotal * discountRate);
    const taxableBase = round2(subtotal - discount);
    const iva = round2(taxableBase * IVA_RATE);
    const total = round2(taxableBase + iva);

    return {
      subtotal,
      discountRate,
      discount,
      taxableBase,
      iva,
      total,
    };
  }

  /**
   * Valida los datos del formulario.
   * @param {object} form { planId, quantity, discountCode, name, email, document }
   * @returns {{ valid: boolean, errors: Object<string,string> }}
   */
  function validateOrder(form = {}) {
    const errors = {};

    if (!getPlan(form.planId)) {
      errors.planId = 'Selecciona un plan.';
    }

    const qty = Number(form.quantity);
    if (form.quantity === '' || form.quantity === null || form.quantity === undefined ||
        !Number.isInteger(qty) || qty < 1) {
      errors.quantity = 'La cantidad debe ser un número entero mayor o igual a 1.';
    }

    if (typeof form.discountCode === 'string' && form.discountCode.trim() !== '' &&
        getDiscountRate(form.discountCode) === null) {
      errors.discountCode = 'El código de descuento no es válido.';
    }

    const name = typeof form.name === 'string' ? form.name.trim() : '';
    if (name === '') {
      errors.name = 'El nombre es obligatorio.';
    }

    const email = typeof form.email === 'string' ? form.email.trim() : '';
    if (email === '') {
      errors.email = 'El correo es obligatorio.';
    } else if (!EMAIL_REGEX.test(email)) {
      errors.email = 'El correo no tiene un formato válido.';
    }

    const phoneCountry = getPhoneCountry(form.phoneCountryCode);
    if (!phoneCountry) {
      errors.phoneCountryCode = 'Selecciona un prefijo de país válido.';
    }

    const phone = typeof form.phone === 'string' ? form.phone.trim() : '';
    if (phone === '') {
      errors.phone = 'El teléfono es obligatorio.';
    } else if (phoneCountry && !new RegExp(`^\\d{${phoneCountry.phoneLength}}$`).test(phone)) {
      errors.phone = `El teléfono debe tener exactamente ${phoneCountry.phoneLength} dígitos numéricos.`;
    }

    const document = typeof form.document === 'string' ? form.document.trim() : '';
    if (document === '') {
      errors.document = 'El documento es obligatorio.';
    } else if (!DOCUMENT_REGEX.test(document)) {
      errors.document = 'El documento debe tener entre 5 y 20 letras o números.';
    }

    return { valid: Object.keys(errors).length === 0, errors };
  }

  const BusinessRules = Object.freeze({
    IVA_RATE,
    PLANS,
    DISCOUNT_CODES,
    PHONE_COUNTRIES,
    DEFAULT_PHONE_COUNTRY_CODE,
    getPlan,
    getPhoneCountry,
    getDiscountRate,
    calculateSummary,
    validateOrder,
    round2,
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = BusinessRules;
  }
  root.BusinessRules = BusinessRules;
})(typeof window !== 'undefined' ? window : globalThis);
