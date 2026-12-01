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