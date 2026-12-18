# Especificación técnica

## 1. Selección de stack (delegada)
Codex compara al menos TypeScript + Vite + Three.js (render) y un motor integrado como Babylon.js u otra alternativa libre apropiada para web; elige mediante ADR, no por costumbre. Criterios: render WebGL 3D, físicas bidimensionales deterministas/estables, teclado/mando, tooling local, instalación simple, licencias compatibles, ejecución offline después de instalar dependencias, pruebas unitarias y browser, capacidad de datos declarativos. Un motor 2D de colisiones probado o simulador propio acotado son opciones; justificar coste y casos de alta velocidad. No depender de un servicio remoto. Verificar versiones y documentación oficial al implementar; este documento no fija versiones no comprobadas. Fijarlas en manifiesto y lockfile; incluir atribuciones.
No utilizar GUI de editor de niveles como obligación ni implementar uno. No crear backend.

## 2. Arquitectura y límites
Separar simulación lógica 2D en coordenadas x/y y render 3D en x/y/z: z decorativo, nunca modifica colisiones. Render muestra volumen, luces, actividad, deformaciones, parallax y cámara; núcleo de gameplay no depende de GPU. Unidades coherentes (recomendación: metros/unidades del mundo, segundos). Eje y positivo arriba internamente o documentar la convención.
Estructura orientativa:
```
src/
  core/           # clock, state machine, event bus, seeded RNG
  input/          # action mapping, keyboard, gamepad, chord
  simulation/     # physics adapter, player, damage, collision
  forms/          # registry, transition controller, abilities
  entities/       # obstacle/machine components
  levels/         # schema, loader, validation, progression
  modes/          # campaign, timeTrial, training, endless
  render/         # scene bridge, camera, meshes, particles, materials
  audio/          # cues, mixer, music
  ui/             # menus, accessible HUD, options, results
  persistence/    # versioned local storage
  content/        # worlds, 57 level configs, endless segments
tests/           # unit, integration, browser, route fixtures
tools/           # level validation, route runner, perf harness
assets/          # original assets, provenance/licenses
docs/adr/
```
En TypeScript usar strict, módulos con contratos, IDs estables y evitar acoplar entidades al DOM. Si otro stack, mantener separación equivalente.
Pipeline fijo: leer acciones → aplicar intents → FSM de transformaciones → actualizar mecanismos/peligros → física → colisiones y eventos → progreso/cronómetro → snapshot → interpolar render/audio/UI. Timestep fijo configurable (propuesta 1/120 s o 1/60 con substeps), acumulador y límite anti espiral; usar swept collision/CCD para esfera veloz/electricidad, no permitir tunneling ni saltar triggers. Semilla explícita para patrones, no Math.random implícito. La prueba headless avanza ticks sin render.
Separar reloj competitivo de FPS: tiempo medido mediante reloj monótono, con simulación estable y compensación de pausas autorizadas. Si tab oculta, se pierde foco o hay frame stall prolongado, contrarreloj sigue contando o invalida intento (mostrar razón); nunca obtener récord artificialmente por throttling. Pruebas con reloj inyectable y definición de empate en meta/límite. Campaña pausa congela sim y reloj; reanudación no añade delta gigante.

## 3. Máquinas de estado y entradas
Estado app: boot/menu/worldSelect/levelSelect/settings/achievements/playing/results/campaignComplete. Sesión: loading/countdown(3s)/running/paused/levelComplete/timeout/dead. Muerte en running → reset íntegro del nivel → countdown; timeout → resultados. Input bloqueado para mover durante cuenta, menú/reinicio según política.
Estado forma: stable → validating → transition → commit (o reject); cooldown mapa por ID al salir, calculado por ticks de juego. Intent(action prev/next/normal/ability/restart/pause), eventos por flanco; reedición de mapeo impide conflictos y ofrece restaurar. Chord anterior+siguiente ventana breve (~50ms propuesta) sin duplicación; si ambos se mantienen solo una orden. Durante transición el collider y masa anteriores siguen, al commit revalidar solape; límite de impulso por forma.
Mando: polling a cada frame, deadzone configurable, sensibilidad, soportar conexión/desconexión y reconexión, no producir entradas fantasma; opcional vibración segura con fallback si API no soportada. Menús navegables con teclado y mando. No requerir Web APIs no disponibles sin fallback.

## 4. Contratos declarativos (adaptar al stack)
Ejemplo conceptual JSON, no nivel final:
```json
{
  "schemaVersion": 1,
  "id": "w01-l01",
  "worldId": "w01",
  "stage": "learn",
  "newForm": "spring",
  "allowedForms": ["normal", "spring"],
  "spawn": {"x": 0, "y": 1},
  "goal": {"x": 20, "y": 2, "width": 1, "height": 2},
  "timeLimitMs": 45000,
  "rankThresholdsMs": {"S+": 15000, "S": 19000, "A": 25000, "B": 31000, "C": 38000, "D": 45000},
  "damageEnabled": false,
  "cameraZones": [],
  "safeReturnZones": [],
  "objects": [],
  "intendedRoute": [{"requireForm": "spring", "triggerId": "ledge-01"}],
  "seed": 101
}
```
Ejemplo ilustra estructura y cifras provisionales; debe rellenarse terreno, posiciones y triggers, no usarlo como nivel listo. Objeto: id, tipo, posición, geometría/colisión, material semántico, parámetros, vínculos, eventos, restricciones de forma, daño/periodicidad, patrón de movimiento, señalización, estado inicial/determinismo. Catálogo tipos para las 18 categorías + checkpoints seguros no persistentes 1–9, spawn/goal, anclajes, terminales, zonas de recombinación y hints. Grafo de circuitos con nodos/edges, tiempos de viaje, entradas/salidas; presión/interruptores con grupos AND/OR según puzzle y estado reversible. Validar referencias, unidades, números finitos, spawn/goal seguros, tamaños, umbrales, formas desbloqueadas y ausencia de peligros dañinos en 1–9.
Niveles 3 por mundo, IDs únicos; desbloqueo automática al entrar al mundo 1er nivel; transición/guardado idempotente.
La ruta prevista especifica secuencia de formas, acciones, mecanismos, ventanas temporales, puntos de comprobación y fixtures de input. El validador estático por sí solo no demuestra solucionabilidad. Combinar análisis de conectividad y compatibilidad, ejecución determinista desde fixture o solver por segmentos, verificación meta dentro de límite y prueba jugable; detectar softlocks mediante rollback/reset y reportar límites de validación. El final w19-l03 contiene 19 formas en secuencia (no simultáneas).
Infinito: segmentos declarativos con puertos compatibles (posición, altura, dirección, estado, formas requeridas, recargas mínimas, salida), prevalidación fuerte y transiciones que garantizan disponibilidad; semilla reproducible; buffer limitado y garbage collection, no crecimiento ilimitado de memoria. No combinar arbitrariamente segmentos incompatibles. Aumentar dificultad sin volverlos insolubles.

## 5. Persistencia local
Clave estable versionada, ejemplo morph-odyssey.save.v1. Estado: schemaVersion, mundos/niveles completados, desbloqueos, mejor tiempo/rango campaña y contrarreloj (por separado), logros únicos, récord infinito y opciones de controles/audio/cámara. Derivar accesos de completados y no confiar en campos inconsistentes. Entrenamiento no toca progreso. Guardar al completar/ajustar. Leer con validación; fallback seguro si JSON inválido o almacenamiento deshabilitado, mostrar advertencia, evitar crashear y conservar dato corrupto si posible; migrar versiones sin borrar datos válidos. No guardar claves, nombres reales ni telemetría. No backend ni sincronización. Récord local modificable por usuario; no presentarlo como antitrampas ni ranking global.

## 6. Gráficos y rendimiento
Objetivo 60 FPS en PC convencional; medición reproducible a resolución declarada (propuesta 1920x1080), incluyendo escenario denso, cambios rápidos y modo infinito. Separar simulación del render. Instancing, pooling, LOD, materiales compartidos, texturas comprimidas cuando compatible, límite de partículas y sombras, culling, carga de assets por mundo y liberación de recursos. Calidad adaptativa o presets si necesario sin cambiar colisión/tiempo. Fallback de efectos no esenciales si hardware limitado. Evitar bloquear main thread con carga; mostrar progreso. Medir fps/percentiles de frame time, memoria y evolución tras sesiones; informar configuración real.
Sonido desacoplado con WebAudio o equivalente, iniciar tras acción del jugador, no forzar autoplay, mixer, volumen, mute y fallback silencioso sin romper juego.

## 7. Calidad de proyecto
Scripts equivalentes a dev/build/test/test:e2e/validate:levels/perf y lint/typecheck; documentar nombres reales. Build local de producción sin errores ni dependencias de CDN. Tests no requieren servicios de pago. Registrar comandos, salida y límites. CI opcional local o futura, sin publicar. No dejar recursos placeholder críticos, errores de consola, rutas rotas, TODO esencial ni hacks de niveles. Ver TESTING.md para aceptación.
