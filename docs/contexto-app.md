# Mini-Checkout v1.0 — Contexto para QA

Documento de referencia de las reglas de negocio actuales. Describe el comportamiento esperado de la v1.0.

## 1. Alcance

Formulario de solicitud de plan con resumen dinámico y envío simulado a una API (mock). No hay pagos reales, ni persistencia, ni autenticación.

Archivos principales:

- `src/index.html`: estructura del formulario y del resumen.
- `src/styles.css`: estilos.
- `src/business-rules.js`: precios, descuentos, IVA y validaciones (sin DOM).
- `src/api-mock.js`: mock del envío del pedido.
- `src/app.js`: conexión entre el DOM y las reglas.

## 2. Planes y precios

| Plan | Precio (USD, sin IVA) |
|---|---|
| Plan Básico | $25 |
| Plan Pro | $50 |
| Plan Empresa | $100 |

- El usuario debe seleccionar un plan. Sin plan seleccionado no hay envío.
- La cantidad debe ser un entero mayor o igual a 1. Por defecto es 1.
- Subtotal = precio del plan × cantidad.

## 3. Código de descuento (opcional)

Códigos válidos (no distinguen mayúsculas/minúsculas; se ignoran espacios al inicio y al final):

| Código | Descuento |
|---|---|
| `DESC10` | 10 % |
| `PRO20` | 20 % |

- Campo vacío: no hay descuento y no es error.
- Código inválido: el campo muestra error al confirmar, el resumen no aplica descuento y se muestra un aviso informativo.
- El descuento se calcula sobre el subtotal.

## 4. Cálculo del resumen

Orden de cálculo (cada importe se redondea a 2 decimales):

1. `subtotal = precio × cantidad`
2. `descuento = subtotal × tasa_descuento`
3. `base_imponible = subtotal − descuento`
4. `IVA = base_imponible × 15 %`
5. `total = base_imponible + IVA`

Ejemplo: Plan Pro, cantidad 2, código `DESC10`
- Subtotal: $100.00
- Descuento: −$10.00
- Base imponible: $90.00
- IVA (15 %): $13.50
- Total: $103.50

El descuento se muestra en el resumen como valor negativo. Sin descuento, se muestra $0.00.

## 5. Validaciones

Se ejecutan al pulsar **Confirmar solicitud**. Si hay errores, no se llama a la API, se muestra el error bajo cada campo y un mensaje general de revisión.

| Campo | Regla | Mensaje |
|---|---|---|
| Plan | Obligatorio, debe existir en el catálogo | "Selecciona un plan." |
| Cantidad | Entero ≥ 1 | "La cantidad debe ser un número entero mayor o igual a 1." |
| Código de descuento | Vacío o válido | "El código de descuento no es válido." |
| Nombre | Obligatorio (sin contar espacios) | "El nombre es obligatorio." |
| Correo | Obligatorio; formato `texto@texto.texto` sin espacios | "El correo es obligatorio." / "El correo no tiene un formato válido." |
| Prefijo de país | Obligatorio; debe existir en el catálogo (Ecuador +593 por defecto, Colombia +57, México +52, Perú +51, Estados Unidos +1, España +34) | "Selecciona un prefijo de país válido." |
| Teléfono | Obligatorio; solo dígitos, sin espacios ni guiones. Longitud según país: 10 dígitos (Ecuador, Colombia, México, Estados Unidos) o 9 (Perú, España) | "El teléfono es obligatorio." / "El teléfono debe tener exactamente N dígitos numéricos." (N según país) |
| Documento | Obligatorio; entre 5 y 20 caracteres alfanuméricos (letras y números, sin guiones ni espacios) | "El documento es obligatorio." / "El documento debe tener entre 5 y 20 letras o números." |

Mensaje general de validación: "Revisa los campos marcados antes de continuar."

## 6. Mock de API de pedidos

Función `submitOrder(order)` en `src/api-mock.js`:

- Simula latencia de **1 segundo** antes de responder.
- **Éxito**: resuelve `{ ok: true, orderId: "ORD-XXXX", status: "CONFIRMED" }`. El `orderId` es único por envío. La UI muestra "Solicitud confirmada. Número de orden: ORD-XXXX." y limpia el formulario.
- **Fallo de red simulado**: rechaza con `NetworkError` cuando:
  - el correo es exactamente `error@test.com` (sin distinguir mayúsculas), o
  - se llama con la opción `forceNetworkError: true` (uso interno de pruebas).
  
  La UI muestra: "Error de red simulado. No se pudo enviar la solicitud. Intenta de nuevo." Los datos del formulario se conservan.
- Cualquier otro error inesperado muestra: "Ocurrió un error inesperado. Intenta de nuevo."
- Durante el envío, el botón se deshabilita y su texto cambia a "Enviando…".

## 7. Mensajes de interfaz

| Situación | Tipo | Texto |
|---|---|---|
| Validación fallida | Error | Revisa los campos marcados antes de continuar. |
| Éxito | Éxito | Solicitud confirmada. Número de orden: ORD-XXXX. |
| Fallo de red | Error | Error de red simulado. No se pudo enviar la solicitud. Intenta de nuevo. |

## 8. Fuera de alcance en v1.0

- Procesamiento de pagos y facturación real.
- Persistencia de pedidos y llamadas HTTP reales.
- Cálculo de IVA distinto de 15 %, o descuentos combinables.
- Internacionalización (el texto está en español; los importes usan formato USD).
