/**
 * Mini-Checkout — mock de API de pedidos.
 * Simula el envío con 1 segundo de retraso.
 *
 * Fallo de red simulado si:
 *  - el correo del cliente es NETWORK_ERROR_EMAIL, o
 *  - se pasa la opción { forceNetworkError: true }.
 */
(function (root) {
  'use strict';

  const DEFAULT_DELAY_MS = 1000;
  const NETWORK_ERROR_EMAIL = 'error@test.com';

  class NetworkError extends Error {
    constructor(message) {
      super(message);
      this.name = 'NetworkError';
    }
  }

  /**
   * Envía el pedido al mock de API.
   * @param {object} order { planId, quantity, discountCode, summary, customer: { name, email, document } }
   * @param {object} [options] { delayMs?: number, forceNetworkError?: boolean }
   * @returns {Promise<{ ok: true, orderId: string, status: string }>}
   *   Rechaza con NetworkError si hay fallo de red simulado.
   */
  function submitOrder(order, options = {}) {
    const delayMs = typeof options.delayMs === 'number' ? options.delayMs : DEFAULT_DELAY_MS;
    const forceNetworkError = options.forceNetworkError === true;

    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const email = String(order && order.customer && order.customer.email || '')
          .trim()
          .toLowerCase();

        if (forceNetworkError || email === NETWORK_ERROR_EMAIL) {
          reject(new NetworkError('Error de red simulado. No se pudo enviar la solicitud. Intenta de nuevo.'));
          return;
        }

        const orderId = 'ORD-' + Date.now().toString(36).toUpperCase();
        resolve({ ok: true, orderId, status: 'CONFIRMED' });
      }, delayMs);
    });
  }

  const ApiMock = Object.freeze({
    submitOrder,
    NetworkError,
    NETWORK_ERROR_EMAIL,
    DEFAULT_DELAY_MS,
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = ApiMock;
  }
  root.ApiMock = ApiMock;
})(typeof window !== 'undefined' ? window : globalThis);
