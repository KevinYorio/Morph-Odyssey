# AGENTS.md — Morph Odyssey

## Misión
Construir de punta a punta un videojuego web original 2.5D, completo y jugable, con gráficos 3D y simulación en un plano 2D; proyecto personal de Kevin, sin gastos, ejecutable localmente. No entregar solamente una maqueta. La campaña contiene 19 mundos x 3 niveles (57), 19 transformaciones más estado natural, cuatro modos de juego, arte y sonido completos, guardado local y pruebas.

## Autoridad operativa
- Implementar, ejecutar, probar, corregir, refactorizar y documentar autónomamente dentro del repositorio. Desarrollar mundo por mundo, empezando por el primero.
- Leer README.md, GDD.md, TECHNICAL_SPEC.md, TRANSFORMATIONS.md, LEVEL_DESIGN.md, ART_DIRECTION.md, AUDIO_DESIGN.md, ROADMAP.md, TESTING.md y PROGRESS.md antes de comenzar.
- No pedir aprobaciones rutinarias. Resolver decisiones de implementación y balance documentándolas. Si una limitación real impide una función esencial, registrar evidencias y buscar una alternativa gratuita que conserve la experiencia; no declarar completada una tarea pendiente.
- No gastar dinero, crear suscripciones, publicar, enviar información privada, usar credenciales laborales, subir a repositorios ajenos, modificar archivos fuera del proyecto ni ejecutar acciones destructivas. Si una operación necesita permiso externo o pago, detener solo esa operación, seguir con trabajo independiente y reportar el bloqueo.
- Git: comprobar directorio y remoto; commits locales pequeños si el repositorio está habilitado. Nunca push, publicación ni cambios de remoto sin orden explícita. No reescribir historia ni borrar trabajo del usuario.
- No reproducir personajes, niveles, música, arte o interfaz exacta de videojuegos existentes. Usar geometría y recursos originales; registrar origen, licencia y procedimiento de generación. No utilizar servicios de IA pagos ni depender de endpoints privados o claves. Si herramientas de generación gratuitas no están disponibles, emplear producción procedural original local como alternativa documentada, no recursos de terceros sin licencia.
- No introducir enemigos, combate, tiendas, monetización, cuentas, backend obligatorio, multijugador, editor visual, telemetría, anuncios ni dependencia online para jugar. Mantener progreso local.
- No modificar objetivos esenciales por conveniencia técnica. Los parámetros y detalles no fijados son ajustables y deben tener valores configurables.
- No falsear pruebas ni afirmar que algo funciona sin ejecutarlo. El modo infinito debe generar segmentos compatibles y resolubles; la campaña debe probarse con scripts más revisión jugable.

## Flujo
1. Inspeccionar el repositorio/entorno y dependencias disponibles; comparar opciones tecnológicas y registrar ADR en docs/adr/0001-stack.md. Verificar documentación oficial y licencias de dependencias cuando sea posible. Elegir versión estable compatible, fijar dependencias y lockfile.
2. Crear esquema de datos, simulación, render y pruebas base. No construir los 57 niveles antes de validar mundo 1.
3. Iterar cada mundo: forma, obstáculos, 3 niveles, arte/sonido, pruebas de ruta y tiempos. Corregir regresiones antes de seguir.
4. Implementar modos secundarios, interfaz, opciones, guardado y pulido sin duplicar simulación.
5. Ejecutar todas las puertas de calidad; documentar resultados reales, instrucciones de arranque, restricciones y próximos pasos.
6. Actualizar PROGRESS.md al inicio y cierre de cada etapa: estado, decisiones, archivos, comandos/resultados, próximos pasos y bloqueos; nunca marcar terminado por intención. Si hay límites de sesión, dejar estado consistente y retomar a partir de ese registro.

## Criterios no negociables
- Forma natural verde con extremidades elásticas, ojos y sonidos. Se desliza y puede dar un salto corto desde apoyo. Resorte permite saltar más alto. Una forma a la vez, rápida, textura propia, usable en aire.
- Disponibilidad de formas definida por nivel; alternar anterior/siguiente y volver a natural al pulsar ambas. Recarga individual al abandonar forma. Transformación inválida o en recarga conserva estado. No cancelar animación; movimiento continúa, nuevas propiedades al finalizar.
- Sin daño en niveles 1–9; daño secundario a partir de nivel 10. Salud sin regeneración durante nivel; muerte reinicia inmediatamente; tiempo agotado muestra derrota. Obstáculos no lesivos y acertijos son centro del juego.
- Cuenta regresiva 3 segundos; tiempo límite fijo por nivel; pausa no altera tiempo de campaña y entrenamiento, no permitida en contrarreloj competitiva. Clasificación exclusivamente tiempo; D a S+; récords locales.
- PC teclado y mando con reasignación, sensibilidad, zona muerta, vibración opcional y detección automática.
- 60 FPS objetivo en PC convencional; medir y reportar equipo, resolución, escena, duración y percentiles. No garantizar rendimiento universal.
