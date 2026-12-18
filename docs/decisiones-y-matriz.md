# EdnaModa · Evidencias de uso responsable y selección de proveedor

Maqueta navegable: `maqueta-asistente.html` (abrir en el navegador; el menú superior recorre el flujo).

## Flujo de interacción (maqueta)

1. **Aviso** de IA y límites antes de empezar → 2. **Consulta** → 3. **Respuesta con fuente** (prendas y perfil usados) → 4. **Sin datos**: el asistente dice que no sabe en vez de inventar → 5. **Error** técnico con reintento y modo básico sin IA → 6. **Fuera de alcance** (salud) → 7. **Salida a una persona** desde cualquier pantalla. Extra: selector de **perfiles** para varios usuarios.

## Lista de decisiones de uso responsable

| # | Riesgo | Decisión aplicada | Dónde se ve |
|---|---|---|---|
| 1 | Creer que se habla con una persona | Aviso de IA al inicio, etiqueta "Generado con IA" en cada respuesta y pie fijo | Pantallas 1, 3 y pie |
| 2 | Datos inventados presentados como hechos | El modelo solo recibe el armario y perfil del usuario; cada respuesta muestra su fuente; si no hay datos, responde "no encontré" | Pantallas 3 y 4 |
| 3 | Información no verificada (clima, temporada) | Se marca como "Orientativo" y se aclara que no se consultó un pronóstico | Pantalla 3 |
| 4 | Consejos de salud | Se rechazan y se remite a un profesional | Pantalla 6 |
| 5 | Datos sensibles (contraseñas, tarjetas) | Aviso de no compartirlos y filtro que detiene el mensaje | Pantalla 1 y motor local |
| 6 | Varios usuarios | Cada persona guarda sus datos en su propio navegador; el servidor no guarda conversaciones y limita 10 consultas por minuto por usuario. La maqueta propone perfiles por dispositivo como mejora | Pantalla Perfiles, server.js |
| 7 | Privacidad | Datos en el dispositivo (IndexedDB); solo se envía al modelo lo necesario para la consulta; la clave API queda en el servidor | README, server.js |
| 8 | Fallas del servicio | Mensaje claro, reintento y modo básico con el motor local | Pantalla 5 |
| 9 | Respuesta que no sirve | Botón "No me sirvió" y salida a una asesora humana con consentimiento | Pantallas 3 y 7 |
| 10 | Sesgos de imagen | El subtono es autodeclarado; no se infieren rasgos de fotos | Perfil, Bitácora |

## Matriz de selección de proveedor

Puntaje de 1 a 5 (5 = mejor), según criterio del equipo. Peso entre paréntesis.

| Criterio (peso) | OpenRouter | OpenAI directo | Google Gemini directo | Anthropic directo | Motor local (actual) |
|---|---|---|---|---|---|
| Costo / plan gratis (25%) | 5 | 2 | 4 | 2 | 5 |
| Calidad en español (20%) | 4 | 5 | 4 | 5 | 2 |
| Facilidad con Lovable (20%) | 5 | 4 | 4 | 4 | 1 |
| Cambiar de modelo sin reescribir (15%) | 5 | 2 | 2 | 2 | 1 |
| Privacidad y control (10%) | 3 | 3 | 3 | 3 | 5 |
| Disponibilidad / límites (10%) | 3 | 4 | 4 | 4 | 5 |
| **Total ponderado** | **4,4** | **3,3** | **3,6** | **3,3** | **3,0** |

**Decisión:** OpenRouter. Una sola API (compatible con el formato de OpenAI) da acceso a varios modelos, tiene modelos gratuitos para el prototipo y permite cambiar de modelo desde la configuración. Tipo de modelo: LLM de texto conversacional, pequeño o mediano, rápido y barato.

**Riesgos y mitigación:** los modelos `:free` tienen límites de uso (en la documentación de OpenRouter: unas 20 solicitudes por minuto y un tope diario que sube si la cuenta tiene créditos; verificar al entregar). Si se alcanza el límite, se muestra la pantalla de error y se usa el motor local como respaldo. La clave de OpenRouter va en el servidor o en los secretos de Lovable, nunca en el navegador.

Fuentes: [OpenRouter, límites](https://openrouter.ai/docs/api/reference/limits.md) · [OpenRouter, modelos gratuitos](https://openrouter.ai/collections/free-models)
