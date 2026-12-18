# Informe completo: tokens, precios y costos del asistente EdnaModa

**Fecha del análisis:** 15/12/2026
**Base:** el código de `server.js` (función `askOpenRouter`) y la lista oficial de precios de OpenRouter (https://openrouter.ai/api/v1/models), consultada el 15/12/2026.

> ⚠️ **Todos los valores de este documento son ESTIMACIONES, no consumos reales.**
> - No hay datos reales de consumo: la clave `OPENROUTER_API_KEY` todavía no está configurada, así que el asistente no ha hecho ninguna consulta real al modelo.
> - El servidor tampoco guarda el campo `usage` que devuelve OpenRouter con los tokens reales.
> - Los tokens se contaron con un tokenizador estándar (`gpt-tokenizer`, codificación o200k) sobre la petición exacta que arma `server.js`, con un armario y un perfil de ejemplo. Cada modelo tiene su propio tokenizador, así que las cifras reales pueden variar más o menos un 20 %.

---

## 1. Tokens de entrada y de salida

### Modelo que utiliza
- **`openrouter/free`** (Free Models Router), definido por defecto en `server.js` (`OPENROUTER_MODEL`). Es un enrutador: en cada consulta elige **al azar** uno de los modelos gratuitos disponibles. Hoy hay 13, por ejemplo Gemma 4, GLM 5.3 o Nemotron 3.5.
- Si `.env` define otro `OPENROUTER_MODEL`, se usaría ese. No lo he comprobado porque no abro `.env`.

### ENTRADA (lo que se envía al modelo en cada consulta)

| Elemento | Qué es | Tokens aprox. |
|---|---|---|
| Instrucciones del sistema (`SYSTEM_PROMPT`) | Reglas: hablar en español, recomendar solo prendas del armario, no dar consejos de salud, responder en JSON | **229** |
| Armario (`ARMARIO`) | Cada prenda en JSON: id (UUID), nombre, categoría, color, formalidad, favorita. **Unos 58 tokens por prenda** | 3 prendas: **178**. 14 prendas: **817**. 80 prendas (máximo): **4.692** |
| Perfil (`PERFIL`) | Subtono, estilo, ciudad u ocasión habitual | **48** |
| Historial | Hasta los **6 últimos mensajes** de la conversación (máx. 1.500 caracteres cada uno) | 0 en la primera pregunta. Unos **261** con 6 mensajes |
| Pregunta del usuario | Por ejemplo "¿Qué me pongo para una cita esta noche?" | **11 a 30** |
| Formato del chat | Unos 4 tokens extra por mensaje | ~15 a 40 |

**Total de entrada por consulta (estimado):**

| Escenario | Tokens de entrada |
|---|---|
| 3 prendas, primera pregunta | **~480** |
| 14 prendas, primera pregunta | **~1.130** |
| **14 prendas, con historial de 6 mensajes (consulta típica)** | **~1.390** |
| 80 prendas, con historial de 6 mensajes (peor caso) | **~5.220** |

👉 **El armario es lo que más pesa.** Casi la mitad de cada prenda son los 36 caracteres del id (UUID).

### SALIDA (lo que genera el modelo)

| Elemento | Tokens aprox. |
|---|---|
| Respuesta en JSON `{"message": "...", "garmentIds": [...], "noData": false}` con un texto de 50 a 60 palabras y 3 prendas | **~150** (unos 70 son el texto y unos 80 la estructura JSON con los ids) |
| Límite máximo configurado (`max_tokens: 500`) | **500** como tope |

**Promedio de salida que uso para los cálculos: 150 tokens por consulta.**
Nota: algunos modelos gratuitos "razonan" antes de responder y esos tokens de razonamiento también cuentan como salida. Con `openrouter/free` no cuesta nada, pero con un modelo de pago podría subir la salida.

### Valores promedio usados en los cálculos
- **Entrada: 1.400 tokens por consulta** (consulta típica: 14 prendas con historial).
- **Salida: 150 tokens por consulta.**

---

## 2. Precios vigentes: fuente y fecha

**EdnaModa no tiene productos con precio registrados**: las prendas no llevan precio y el asistente tiene prohibido inventarlos. Los "servicios registrados" son las dos APIs que usa la app. Ninguna página oficial muestra **fecha de publicación o actualización** del precio, así que esa columna dice "No indicada".

### 2.1 Precio por token del modelo de IA (OpenRouter)
| Producto o servicio | Precio actual | Moneda | Fuente | Fecha publicación/actualización | Fecha de consulta |
|---|---|---|---|---|---|
| `openrouter/free`: token de **entrada** | 0 por token | USD | https://openrouter.ai/api/v1/models | No indicada (modelo dado de alta el 01/02/2026) | 15/12/2026 |
| `openrouter/free`: token de **salida** | 0 por token | USD | https://openrouter.ai/api/v1/models | No indicada (modelo dado de alta el 01/02/2026) | 15/12/2026 |
| `anthropic/claude-haiku-5.5` (solo referencia, no configurado) | 0,10 entrada / 0,50 salida por millón de tokens | USD | https://openrouter.ai/api/v1/models | No indicada | 15/12/2026 |
| `deepseek/deepseek-v4.1-flash` (solo referencia) | 0,05 entrada / 0,48 salida por millón | USD | https://openrouter.ai/api/v1/models | No indicada | 15/12/2026 |
| `google/gemini-3.8-flash` (solo referencia) | 0,825 entrada / 4,125 salida por millón | USD | https://openrouter.ai/api/v1/models | No indicada | 15/12/2026 |

### 2.2 Tarifas de la plataforma OpenRouter
| Producto o servicio | Precio actual | Moneda | Fuente | Fecha publicación/actualización | Fecha de consulta |
|---|---|---|---|---|---|
| Plan Free (50 solicitudes al día; 1.000 al día con 10 USD comprados) | 0 | USD | https://openrouter.ai/pricing.md | No indicada | 15/12/2026 |
| Compra de créditos con tarjeta (plan Standard) | 5,5 % (mínimo 0,80) | USD | https://openrouter.ai/docs/faq.md | No indicada | 15/12/2026 |
| Compra de créditos con cripto (plan Standard) | 5 % (sin mínimo) | USD | https://openrouter.ai/docs/faq.md | No indicada | 15/12/2026 |
| Plan Business: tarifa de plataforma | 8 % | USD | https://openrouter.ai/pricing.md | No indicada | 15/12/2026 |

### 2.3 Corlen (probador virtual, API para desarrolladores)
| Producto o servicio | Precio actual | Moneda | Fuente | Fecha publicación/actualización | Fecha de consulta |
|---|---|---|---|---|---|
| Prueba gratuita (7 días, 10 imágenes) | 0 | ⚠️ No indicada | https://corlen.io/developers | No indicada | 15/12/2026 |
| Plan Starter | 49,99 al mes + 0,20 por imagen extra | ⚠️ No indicada ("$") | https://corlen.io/developers | No indicada | 15/12/2026 |
| Plan Growth | 149,00 al mes + 0,16 por imagen extra | ⚠️ No indicada ("$") | https://corlen.io/developers | No indicada | 15/12/2026 |
| Plan Scale | 399,00 al mes + 0,12 por imagen extra | ⚠️ No indicada ("$") | https://corlen.io/developers | No indicada | 15/12/2026 |

### Lo que no pude verificar
- **Fechas de actualización de precios:** ninguna fuente oficial las publica.
- **Moneda de Corlen:** solo muestra "$", sin decir el país.
- **Imágenes incluidas en Starter y Growth de Corlen:** la página da dos cifras distintas (250 o 100; 1.000 o 500).
- **Precio de los paquetes extra de Corlen:** no está publicado.
- Los precios de sitios de terceros no se incluyen porque no son oficiales y no coinciden entre sí.

---

## 3. Costos para 100, 1.000 y 10.000 consultas

### Fórmula utilizada
```
Costo de entrada = consultas × tokens de entrada × (precio por millón de tokens de entrada ÷ 1.000.000)
Costo de salida  = consultas × tokens de salida  × (precio por millón de tokens de salida  ÷ 1.000.000)
Costo total      = costo de entrada + costo de salida
```

### 3.1 Con el modelo que usa hoy: `openrouter/free`
Precio oficial: **0 USD** por token de entrada y **0 USD** por token de salida.

| Consultas | Tokens de entrada | Costo de entrada | Tokens de salida | Costo de salida | **Total** |
|---|---|---|---|---|---|
| 100 | 140.000 | 100 × 1.400 × 0 = **0 USD** | 15.000 | 100 × 150 × 0 = **0 USD** | **0 USD** |
| 1.000 | 1.400.000 | **0 USD** | 150.000 | **0 USD** | **0 USD** |
| 10.000 | 14.000.000 | **0 USD** | 1.500.000 | **0 USD** | **0 USD** |

⚠️ **Ojo con los límites:** el plan gratis permite **50 consultas al día**, o 1.000 al día si la cuenta ha comprado al menos 10 USD en créditos. Así que 10.000 consultas llevarían como mínimo 200 días con el límite de 50, o 10 días con el de 1.000.

### 3.2 Comparación: si cambiaras a un modelo de pago (precios oficiales de OpenRouter, 15/12/2026)
Estos modelos **no** están configurados en la app. Los incluyo solo como referencia.

| Modelo | Entrada (USD por millón) | Salida (USD por millón) |
|---|---|---|
| `deepseek/deepseek-v4.1-flash` | 0,05 | 0,48 |
| `anthropic/claude-haiku-5.5` | 0,10 | 0,50 |
| `google/gemini-3.8-flash` | 0,825 | 4,125 |

**Ejemplo de cálculo, `anthropic/claude-haiku-5.5` con 1.000 consultas:**
- Entrada: 1.000 × 1.400 = 1.400.000 tokens → 1.400.000 × 0,10 ÷ 1.000.000 = **0,14 USD**
- Salida: 1.000 × 150 = 150.000 tokens → 150.000 × 0,50 ÷ 1.000.000 = **0,075 USD**
- Total: 0,14 + 0,075 = **0,215 USD**

| Modelo | Consultas | Costo de entrada | Costo de salida | **Total** |
|---|---|---|---|---|
| DeepSeek V4.1 Flash | 100 | 0,007 | 0,0072 | **0,014 USD** |
| | 1.000 | 0,070 | 0,072 | **0,142 USD** |
| | 10.000 | 0,700 | 0,720 | **1,42 USD** |
| Claude Haiku 5.5 | 100 | 0,014 | 0,0075 | **0,022 USD** |
| | 1.000 | 0,140 | 0,075 | **0,215 USD** |
| | 10.000 | 1,400 | 0,750 | **2,15 USD** |
| Gemini 3.8 Flash | 100 | 0,116 | 0,062 | **0,177 USD** |
| | 1.000 | 1,155 | 0,619 | **1,77 USD** |
| | 10.000 | 11,550 | 6,188 | **17,74 USD** |

Además, OpenRouter cobra un **5,5 % (mínimo 0,80 USD)** al comprar créditos con tarjeta. Por ejemplo, 10 USD de créditos cuestan 10,80 USD.

**Todos estos resultados son estimaciones**, calculadas con el consumo promedio estimado, no con consumos reales.

---

## 4. Límite de gasto mensual recomendado

### Con el modelo actual (`openrouter/free`)
- **Presupuesto mensual recomendado: 0 USD.** Los tokens no cuestan nada.
- **Consultas que permite:** unas **1.500 al mes** (50 al día × 30). Si haces **una sola compra de 10 USD en créditos** (10,80 USD con tarjeta), el límite sube a 1.000 al día, unas 30.000 al mes. Esos créditos no se gastan con modelos gratuitos.
- **Qué pasa al llegar al límite:** OpenRouter responde con error 429. Tu app ya lo maneja: muestra "El modelo alcanzó su límite de uso. Inténtalo en un momento." y responde en **modo básico sin IA**. La app no se cae.

### Si pasas a un modelo de pago (por ejemplo Claude Haiku 5.5)
- **Presupuesto mensual recomendado: 5 USD al mes.**
- **Consultas que permite:** 5 ÷ 0,000215 USD por consulta ≈ **23.000 consultas al mes**, unas 770 al día. Es margen de sobra para un proyecto escolar o un piloto.
- **Qué pasa al llegar al límite:** OpenRouter responde con error 402 (sin créditos). Tu app muestra "Se agotaron los créditos de OpenRouter." y sigue funcionando en modo básico sin IA.

### Cómo controlar los gastos
1. **Límite en la clave:** en https://openrouter.ai/settings/keys, al crear o editar la clave, pon un **límite de crédito** (por ejemplo 5 USD). La clave deja de gastar al llegar ahí.
2. **No activar la recarga automática** (auto top-up), para que nunca se cobre más de lo que cargaste.
3. **Revisar el consumo** en https://openrouter.ai/activity, que muestra tokens y costo por consulta.
4. **Límites que ya tiene la app:** máximo 10 consultas por minuto por usuario (`tooManyChats` en `server.js`), respuestas de máximo 500 tokens y armario de máximo 80 prendas.
5. **Usar siempre un modelo concreto y barato** en `OPENROUTER_MODEL` si pasas a pago, en vez de dejar que se elija uno solo.

---

## 5. Estrategia para recortar el contexto

### Qué información podría eliminarse
| Cambio | Ahorro estimado |
|---|---|
| **Ids cortos en vez de UUID.** Enviar `p1`, `p2`… y traducirlos a los ids reales en el servidor. El UUID ocupa casi la mitad de cada prenda | ~25 tokens por prenda |
| **Quitar campos inútiles:** `favorita: false` (enviar solo si es `true`) y nombres de campo largos repetidos en cada prenda | ~8 tokens por prenda |
| **Formato compacto en vez de JSON**: una línea por prenda, `p1\|Camisa lino marfil\|superior\|#e9dfcb\|3` | Con 14 prendas: **817 → ~330 tokens (−60 %)** |
| **Enviar solo las prendas relevantes**: por ejemplo, para "cita" o "trabajo", filtrar por formalidad y limitar a unas 30 prendas en vez de 80 | En armarios grandes: 4.692 → ~1.000 tokens |

### Cómo resumir el historial
- Enviar **4 mensajes** en vez de 6.
- **Recortar las respuestas del asistente** a unos 300 caracteres (la idea principal y las prendas que eligió), porque son la parte larga del historial.
- Cuando la conversación sea larga, convertir los turnos antiguos en **una sola línea de resumen** ("Antes se habló de: cita, oficina; prendas sugeridas: p3, p8").
- Ahorro estimado: **261 → ~130 tokens (−50 %)**.

### Cómo reducir el contexto enviado
- Juntar las dos instrucciones de sistema en un solo mensaje, que ahorra el formato extra.
- No enviar el perfil completo si la pregunta no trata de colores. Enviar solo el subtono cuando se pregunte por la paleta.

### Qué instrucciones podrían optimizarse
- El `SYSTEM_PROMPT` (229 tokens) se puede dejar en **~120 tokens** manteniendo todas las reglas, con frases más cortas y sin repetir ideas.
- Pedir respuestas de **máximo 60 palabras** y bajar `max_tokens` de 500 a **300**. La salida suele ser más cara que la entrada en los modelos de pago.
- Pedir en la respuesta los ids cortos (`p1`, `p3`) en vez de UUID, lo que ahorra ~20 tokens de salida por prenda sugerida.

### Ahorro aproximado (consulta típica: 14 prendas con historial)
| | Antes | Después | Ahorro |
|---|---|---|---|
| Entrada | ~1.390 tokens | ~650 tokens | **~53 %** |
| Salida | ~150 tokens | ~90 tokens | **~40 %** |

Con un modelo de pago, eso **reduce el costo a menos de la mitad**. Con Claude Haiku 5.5, por ejemplo, pasaría de 0,215 a ~0,11 USD por cada 1.000 consultas. Con `openrouter/free` el costo sigue siendo 0, pero las respuestas serían más rápidas.

**Sobre la calidad:** estos recortes no quitan información que el modelo necesite para recomendar, porque nombre, categoría, color y formalidad se mantienen. Antes de aplicarlos conviene comparar 10 a 20 respuestas antes y después.
