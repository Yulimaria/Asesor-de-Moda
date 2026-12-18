# Bitácora de construcción — EdnaModa

## 24 de noviembre de 2026

1. **Lectura del brief.** Se organizaron los requisitos de identidad visual, navegación SPA, armario local, perfil, recomendaciones, chat, planificación semanal, accesibilidad y entrega.
2. **Sistema visual.** Se creó la paleta marfil/ciruela con superficies pastel, tema oscuro, tipografías editoriales y estructura responsive mobile-first.
3. **Navegación.** Se añadieron rutas hash y un wrapper común de View Transitions con fallback para movimiento reducido o falta de soporte.
4. **Persistencia.** Se implementó IndexedDB para prendas, perfil e imágenes; los fallos quedan registrados y se muestra un aviso cuando no se puede persistir.
5. **Armario.** Se conectaron creación, edición, detalle, eliminación, favoritos, búsqueda, filtros de categoría, carga de imagen con compresión y exportación/importación JSON.
6. **Asesoría.** Se incorporó un proveedor local y generación de conjuntos a partir de las prendas existentes, perfil y ocasión. El chat muestra la explicación de la recomendación.
7. **Vistas restantes.** Se añadieron inicio, onboarding/perfil, planificador semanal y controles para tema y datos locales.
8. **Entrega.** Se prepararon estas notas y el README; el proyecto se empaqueta como archivo ZIP.

## Alcance y decisiones

- El clima es una referencia indicada por la persona; no se consulta una API meteorológica. La estación se estima por fecha y por eso se trata como orientación general.
- El subtono y la paleta se basan en las respuestas autodeclaradas del perfil. No se infieren rasgos a partir de fotografías.
- La lectura automática de color de una foto es deliberadamente simple: se permite ajustar manualmente el color principal para corregirla.
- El proveedor de IA incluido es completamente local. No se envía el perfil ni el inventario a terceros.
- Las animaciones respetan `prefers-reduced-motion`; el movimiento decorativo se elimina cuando el sistema lo solicita.

## Revisión manual

- Se revisaron la estructura de archivos, navegación y operaciones de formularios.
- Pendiente de una sesión real en varios navegadores/dispositivos: contraste AA automatizado, comportamiento detallado a 360/768/1440 px y uso con lector de pantalla.

## 1 de diciembre de 2026

- Se añadió el probador virtual con selección de 2 a 4 prendas fotografiadas del armario y carga de una foto personal.
- Se integró el flujo asíncrono de Corlen mediante un servidor Node.js local; la clave API se lee desde `.env` y no se expone al navegador.
- Para habilitar la generación, hace falta crear la cuenta gratuita de Corlen, copiar la clave en `.env` y ejecutar `npm start`. La cuota anunciada es de 10 generaciones por 7 días.
- La integración no se pudo activar contra el proveedor porque todavía no hay una clave API configurada.
- se logra conectar la API corlen con exito.
## 14 de diciembre de 2026

- Se diseñó la maqueta navegable del asistente en HTML/CSS (`docs/maqueta-asistente.html`) con el recorrido consulta, respuesta, fuente, sin datos, error, límites y salida a una persona.
- Se definió la lista de decisiones de uso responsable y la matriz de selección de proveedor (`docs/decisiones-y-matriz.md`). Se eligió OpenRouter.
- Se conectó el asistente a OpenRouter mediante `POST /api/chat` en `server.js`. La clave va en `.env`; el modelo se elige con `OPENROUTER_MODEL`.
- El servidor descarta prendas que el modelo mencione y no estén en el armario, para no presentar datos inventados.
- El chat ahora muestra el aviso de IA, la etiqueta en cada respuesta, las fuentes, el error con reintento y el enlace a `#/persona`.
- Se añadieron `.env.example` y `.gitignore`.
- Se probó con un modelo simulado: respuesta con fuentes, prenda inventada descartada, error 429 con respaldo local y bloqueo de temas de salud. Falta probar con una clave real de OpenRouter.
- Se añadieron estados de carga (al abrir la app y mientras responde el asistente) y el service worker pasó a "red primero" para no mostrar versiones viejas desde la caché.

- 14 dic 2026: se integró el asistente con IA (OpenRouter con respaldo local, aviso de IA, fuentes, reintento, vista #/persona) sin perder el probador virtual, que ahora tiene enlace en el menú.

## Bitacoras del equipo

### Bitácora de Yuli
En el proyecto EdnaModa me encargué de la maquetación del asistente y de redactar los prompts que guían sus respuestas. El mayor reto fue conectar la API del modelo de IA y lo resolvi investigando y siguiendo tutoriales hasta lograr que el asistente respondiera con la IA real.
En estas dos semanas aprendí a usar los prompts de forma correcta y a tener criterio para decidir cuándo vale la pena hacer un cambio y cuándo no, pensando en la experiencia del usuario y en el uso responsable de la IA también trabajé con VS Code, OpenRouter, Claude, Gemini y Corlen. Si tuviera más tiempo, agregaría más módulos al asistente.

### Bitácora de Carlos
En el proyecto EdnaModa me encargue de los requisitos de la semana 1, mi mayor reto fue lograr que los estados de carga quedaran con la estructura que queria. Al principio no salían bien, hasta que me di cuenta de que el problema estaba en como redactaba el prompt y cuando aprendí a estructurarlo mejor, los estados funcionaron como pensaba.
Aprendí que los colores y el contraste de una pagina son muy importantes, tanto para que se lea bien como para que resulte agradable, use ChatGPT para estructurar los prompts y Claude para aplicar los cambios y organizar la semana 1. También tome como referencia los estados de carga de ChatGPT y Gemini y con más tiempo, mejoraria la estructura y mi habilidad para comunicarme con la IA, investigaría cómo deberían ser los estados de carga en un asistente de moda y, mas adelante le daría al asistente el estilo de hablar de Edna, que es el personaje de Los Increíbles.

### Bitácora de Dahiana
En el proyecto EdnaModa me encargue de los cambios de la semana 2, enfocados en el uso responsable de la IA, mi mayor reto fue entender bien como funcionaban los sesgos y asegurarme de que quedariab bien registrados en las reglas del chat.
Aprendí que la UX y la IA responsable se complementan muy bien para que un asistente sea funcional. No basta con la parte visual tambien hay que saber que esta haciendo el asistente en todo momento y cuáles son sus límites. Para el trabajo usé ChatGPT y la documentación entregada en Moodle. Si tuviera más tiempo, trabajaría en ser más organizada y no pasar al siguiente módulo hasta tener el actual completo y funcionando, porque después es más difícil revisar el trabajo.

### Bitácora de David
Bitácora de David

En el proyecto EdnaModa trabajé en el diseño de usuario y la experiencia visual, especialmente en la estructura de la página. Lo más complejo fue lograr un diseño agradable que no saturara al usuario con tanta información, escoger la paleta de colores y conseguir que Gemini entendiera la idea que yo tenía.

De UX aprendí a pensar en cómo se siente el usuario al interactuar con la app, y en que la navegación y los apartados, sobre todo el armario, sean fluidos, fáciles de usar y agradables. Entiendo la IA responsable como la forma en que la IA responde al usuario sin cerrarse a una única idea, y reconociendo que hay temas que no le corresponde atender, como la asesoría médica o los asuntos emocionales. Usé Gemini para crear la interfaz y el logo de Edna, y Coolors.co para definir la paleta de colores.
