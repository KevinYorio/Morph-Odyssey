# Estrategia de pruebas y definición de terminado

## Casos mínimos
| Área | Casos exigidos |
|---|---|
| Input | Presets y reasignación; mantener tecla no repite cambios; chord normal emite una sola acción; mando hotplug, deadzone, sensibilidad; navegación teclado/mando; vibración no soportada no crashea |
| FSM | 19 formas y natural; disponibilidad por nivel, unlock, cooldown exacto al salir, rechazo mantiene estado, animación no cancelable, transformación aérea, collider inválido al inicio/final, conservación de impulso, cambios rápidos |
| Físicas | Resolución de contactos, rampas, caída, penetración, CCD de bola y circuitos, estabilidad con FPS distintos, triggers únicos, fricción/restitución por forma, gravedad, puertas, moving platforms |
| Habilidades | Fixture positivo y negativo por cada forma, acciones activas/pasivas, orientación lámina, flujo, globo, garra techo, goma rebote, hielo/fuego, polaridad, circuitos, gigante, poros, balanceo, frenado, división 2–4 copias/controles/reunión |
| Salud | Daño cero 1–9, primer peligro 10, daño e inmunidad correctamente, sin curación durante nivel, muerte reset inmediato y restore, caídas seguras de tutorial |
| Tiempo | 3 segundos exactos antes de inicio, límites, victoria justo en umbral, derrota, pausa autorizada congela, modo competitivo sin pausa, foco/visibilidad y delta anómalo, replay determinista, sin ventaja por FPS |
| Rangos | D/C/B/A/S/S+ en umbral y ambos lados, récord mejor reemplaza y peor no, empate, entrenamiento excluido, guardado separado según modo |
| Niveles | Esquema completo, 57 IDs únicos, 3 por cada 19 mundos, unlock y formas válidos, ausencia de daño primeros 9, 18 categorías presentes en campaña; fixture de ruta real por nivel, pasos obligatorios, meta y tiempo, S+ alcanzable; final usa 19 |
| Modos | Progresión campaña, bloqueo de mundos, repetir; time trial competitivo; entrenamiento sin progreso; infinito reproducible, segmentos compatibles, dificultad, limpieza de memoria, resultado/record |
| Persistencia | Recarga navegador, JSON corrupto/almacenamiento bloqueado, migración, duplicados, logros idempotentes, ajustes de audio y control |
| UI/arte | Menú y HUD completos, timer legible al cambiar cámara, indicadores de recarga, selección anterior/siguiente, resultados/pistas; navegación teclado/mando, resolución PC; reducción de movimiento, volumen independiente y persistencia |
| Audio | 19 pistas diferenciadas, sonidos por forma/peligro/cuenta, autoplay seguro, ausencia de clipping evidente, controles/mute/fallback |
| Rendimiento | Medición documentada en equipo real disponible, 60 FPS objetivo en mundo representativo y denso, cambios frecuentes, infinito prolongado, memoria estable razonable |
 
## Validación de niveles
Tres capas: lint/esquema estático; análisis semántico de conectividad, formas, obstáculos, ventanas y referencias; ejecución de fixtures sobre simulación real con input y reloj controlados. El fixture debe completar sin trampas ni teletransporte de test, con triggers requeridos y S+ alcanzable; no sustituir el gameplay con mocks en la prueba de ruta. Además, revisión manual o navegador automatizado de jugabilidad/soluciones; registrar lo que no pudo revisarse. Modo infinito prueba combinaciones/semillas representativas, compatibilidad de puertos, transiciones, cooldown, memoria y resultados; no afirmar prueba exhaustiva de secuencia infinita.
Pruebas del navegador (ej. Playwright o equivalente) con build real: arrancar, iniciar niveles, controles, victoria/derrota, persistencia tras reload, opciones, regresiones y consola. Si navegador/headless no soporta GPU adecuada, reportar limitación y ejecutar alternativa disponible. No desactivar tests para hacerlos pasar.

## Definición de terminado
- Instalación y arranque local reproducibles, build de producción exitoso, sin dependencias pagas/obligatorias online durante juego.
- 57 niveles distintos completos y verificados, 19 mundos y 19 transformaciones + natural, cuatro modos funcionales, 18 familias de obstáculos, sin enemigos.
- Campaña completa con final y progresión, daño secundario desde 10, reloj/rangos/records según GDD.
- Recursos visuales originales con volumen 3D, UI final y audio original de cada mundo; procedencia documentada; no assets críticos placeholder.
- Controles teclado/mando, ajustes, HUD, logros, guardado, menú y pantallas completas.
- Unit/integration/browser/validación/rendimiento ejecutados con resultado real; defectos críticos corregidos; límites de verificación explícitos. Si no se alcanzó 60 FPS en equipo disponible, optimizar y reportar métricas/limitación.
- README de ejecución, ADR, PROGRESS.md final y registro de evidencias. No declarar completitud si algún criterio queda pendiente.
