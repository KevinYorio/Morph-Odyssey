# Plan incremental de ejecución autónoma

No estimar duración garantizada. Los hitos son verificables, no porcentajes ficticios. Todo local, sin costo.

| Hito | Entregable | Puerta de salida |
|---|---|---|
| 0 | Auditar carpeta, elegir stack/ADR, scripts, repositorio y dependencias fijadas | Instalación/build/test base ejecutados; ubicación segura |
| 1 | Núcleo: input, sim 2D, cámara/render 3D, timer, FSM, HUD, guardado básico | Pruebas de unidad e integración de cambios, input/chord, tiempo y guardado |
| 2 | Mundo 1 completo, resorte, tutorial y 3 niveles, estética/música guía | 3 rutas válidas, rangos calibrados, navegador jugable, revisión rendimiento |
| 3 | Mundos 2–3 completos, miniatura/lámina y seis niveles seguros | Total 9 niveles sin daño ni softlocks conocidos |
| 4 | Mundo 4: piedra y primer daño; luego mundo 5 líquido | 15 niveles acumulados, salud/muerte/reset validados |
| 5 | Mundos 6–9: globo, garra, goma, bola | 27 niveles, corrientes/rebotes/CCD/cámara verificados |
| 6 | Mundos 10–13: hielo, fuego, planeador, imán | 39 niveles, interacciones y recargas combinadas validadas |
| 7 | Mundos 14–16: electricidad, gigante, gas | 48 niveles, grafos de circuitos y pasos semánticos validados |
| 8 | Mundos 17–19: cuerda, paracaídas, división y final | 57 niveles, final con 19 formas y pantalla de regreso |
| 9 | Contrarreloj, entrenamiento e infinito, logros, configuración completa | Cuatro modos, récords separados, semilla y segmentos validados |
| 10 | Arte/audio final, UX, opciones, rendimiento y pruebas completas | Todos los criterios de TESTING.md, build reproducible, documentación de uso |
 
Cada mundo se termina y prueba como incremento completo antes del siguiente, aunque existan hitos agrupados. No construir campañas con clones repetidos. El trabajo en sistemas transversales puede anticiparse si es necesario, pero se prueba con contenido real. Al cerrar mundo: revisar archivos declarativos, ruta esperada, fixture, límite/rangos, peligros, tutorial, recursos originales, bugs abiertos y regresiones.

## Sesiones de Codex
Al iniciar: leer PROGRESS.md y ejecutar una comprobación corta del estado actual. Al cerrar: registrar hitos terminados, evidencia y pendientes, commit local si procede. Si escasea contexto o tiempo, no dejar cambios críticos a medias; guardar estado y una instrucción concreta de reanudación. La autonomía solicitada no garantiza ejecución infinita ni permisos del sistema: el usuario puede tener que iniciar una nueva sesión para continuar. No usar gastos ni crear cuentas para desbloquear tareas.
