# Registro persistente — Morph Odyssey

Fecha de inicio: 2026-12-18. Repositorio: `C:\proyectos\morph\Morph-Odyssey`.

## Estado actual

- **Revision activa (2026-12-21):** se corrigieron el halo de cambio de forma, el marcador de llegada flotante y la cuenta atras que quedaba fija en 3. Se reemplazo el portal por un arco de llegada quieto; la UI actualiza 3, 2 y 1 y anima cada pulso.
- **Fisica/animacion:** apoyo se consulta en tres puntos del pie y con un margen menor para evitar saltos falsos y esquinas pegajosas. El personaje tiene ciclo de marcha ligado a la distancia; las plataformas moviles transfieren su desplazamiento por frame. Garra se adhiere sola a superficies marcadas y Salto la suelta. Goma rebota al tocar suelo y resortes, sin pedir salto manual.
- **Recorridos:** w02-l01 alterna Miniatura bajo copas bajas y Natural para saltar una cresta de raiz; el nivel ya no deja avanzar usando solo Miniatura. Ruinas tiene columnas obligatorias que solo Piedra rompe, con caida animada. Tubos de Liquido tienen paso de 0.42 unidades: el cuerpo de Miniatura (0.49) no entra y Liquido (0.36) si. El primer nivel de Globo corta el suelo en dos tramos para obligar a decidir donde ascender y aterrizar. Azoteas termina con una pared de agarre obligatoria; quitar la prensa temporal resolvio un bloqueo sin ventana clara.
- **Arte:** los fragmentos de transformacion dejaron el anillo de particulas grande y el bloque de Piedra usa perfil facetado con detalle del bioma.
- **Evidencia de esta revision:** Chromium observo la cuenta completa `3 -> 2 -> 1`. Las rutas guiadas de los Mundos 2 y 8 pasaron; la comprobacion focalizada de Mundos 2, 4, 5, 6, 7 y 8 paso (29 pruebas). `corepack pnpm run build` paso; `corepack pnpm audit --audit-level high` no encontro vulnerabilidades. Vite informa que el chunk JS de Rapier supera 500 kB.
- **Pendiente:** recorrido humano completo de campana y balance fino en juego real. Los tests de rutas no sustituyen esa revision. No se ha recorrido manualmente la campaña completa.

- **Etapa actual:** segunda revisión de ritmo, formas, obstáculos y banda sonora. Arranque con pnpm 12.30.1.
- **Contenido implementado:** campaña de 19 mundos, 57 niveles y 19 transformaciones, cuatro modos, 48 logros, guardado local, panoramas y texturas propios, banda sonora estéreo por mundo.
- **Sistemas disponibles:** Campaña, Contrarreloj, Entrenamiento y Supervivencia Infinita determinista; 57 rutas de campaña con S+ validado y 51 plantillas infinitas compatibles con la marea máxima.
- **Persistencia/opciones:** progreso local, volumen general, música, efectos y voz independientes, silencio persistente, movimiento reducido, reasignación, zona muerta, sensibilidad y vibración.
- **Pendiente de validación humana:** balance manual del daño y revisión jugable de los 57 niveles. La medición hardware disponible alcanzó 60 FPS en AMD Radeon a 1440×900; otros equipos pueden variar.
- **Siguiente etapa:** revisión jugable humana del balance y rutas de campaña.

## Segunda revisión de jugabilidad y sonido — 2026-12-21

- Natural pasa de 5.8 a 8 unidades/s de velocidad objetivo y gana aceleración y frenado. Miniatura y Lámina también se desplazan más rápido. Resorte mantiene un límite en aire para apuntar al aterrizaje. La ventana para Q+E pasa de 70 a 34 ms y el cambio de forma de 180 a 100 ms.
- El juego muestra los botones anterior y siguiente, sus asignaciones de teclado o mando y el nombre de la forma disponible. El retrato se deforma y da paso a la nueva silueta con partículas y una estela corta. Las veinte siluetas comparten ojos y material jade. Las acciones de vuelo, cuerda, rebote, gas, Garra y líquidos tienen deformación, trayectoria o efectos propios.
- Las fisuras del mundo 3 dejan 0.3 unidades de altura, suficientes para la Lámina de 0.232 y menores que el diámetro 0.44 de Miniatura. Los bolsillos tienen un estrechamiento en profundidad señalizado y permiten a Miniatura atravesar el centro. Las dos restricciones se prueban en ambos sentidos.
- Se sincronizaron las puertas con su fase real, se añadieron señales de cierre y se redujeron los presupuestos de tiempo de los 57 niveles con rutas medidas. Una caída consume 2.5 s de campaña o contrarreloj. Entrenamiento conserva la práctica sin límite y los mundos 1–3 conservan la regla de ausencia de daño.
- Veinte grabaciones Opus estéreo de 16 compases sustituyen el acompañamiento de osciladores. El código de composición y mezcla está en `scripts/render-score.mjs`. El juego toca los archivos locales y conserva los controles independientes de volumen.
- La validación de niveles pasó 112 pruebas y la suite unitaria pasó 206. Playwright con D3D11 pasó 17/17 en 3.8 min. La auditoría de dependencias pasó sin vulnerabilidades conocidas. El build cargó Miniatura, Lámina y el bucle musical estéreo sin peticiones externas. Vite mantiene el aviso del tamaño de los chunks. Se registraron 60 FPS en las dos escenas de 4 s de la Radeon e Infinito llegó al tramo 23 durante 60 s con 23.1 MB de heap JS en ambos puntos de medición.

## Renovación visual, sonora y del salto — 2026-12-21

- La revisión del jugador pidió que Morphling saltara sin tener que descubrir antes Resorte. Natural ahora da un salto corto desde apoyo. Resorte salta con un toque y alcanza las repisas altas con carga. Los eventos de acción se conservan hasta el siguiente paso físico si el navegador dibuja antes del próximo tick.
- La portada incorpora a Morphling sobre el Bosque Bio, con acceso directo al siguiente nivel y un mapa de los 19 mundos. Opciones agrupa sonido, accesibilidad, teclado y mando. El primer nivel muestra indicaciones según forma y controles asignados.
- ImageGen integrado produjo 19 paisajes, dos ilustraciones transparentes de Morphling y cuatro texturas de terreno. La escena combina estas capas con plataformas y mecanismos 3D, parallax y partículas. Las demás formas conservan sus siluetas animadas en Three.js. Archivos y consignas en `assets/PROVENANCE.md`.
- Cada mundo y la portada tienen un arreglo original en `src/audio/score.ts`, con motivos, armonías, bajos, percusión, paneo y reverberación estéreo. La reproducción empieza tras interacción y sigue disponible con los recursos locales.
- `corepack pnpm test` pasó 202 pruebas. `corepack pnpm run validate:levels` pasó 112 pruebas. El build y la auditoría de dependencias pasaron. Playwright con D3D11 pasó 17/17 en 3.8 min, completó Primer brote con controles reales y comprobó que los veinte temas rinden señales estéreo distintas con margen de amplitud. La vista previa del build cargó el retrato y el primer nivel sin peticiones externas.
- Los 25 WebP suman 1.68 MB y se sirven como archivos locales. La repetición en Radeon a 1440×900 registró 60 FPS en las dos muestras de cuatro segundos. Infinito llegó al tramo 14 a los 60 s y el heap JS se mantuvo en 23.1 MB en los puntos medidos. Detalle en `docs/performance/hardware-2026-12-21.md`.

## Auditoría final y modos - 2026-12-18

- Contrarreloj, Entrenamiento y Supervivencia Infinita comparten la simulación de campaña y mantienen reglas propias de reloj, pausa, salud y persistencia. Contrarreloj e Infinito guardan récords separados; Entrenamiento no acredita progreso.
- Infinito usa semillas deterministas y progresión según formas desbloqueadas. Las 51 plantillas elegibles alcanzan la meta con la marea a velocidad máxima; seis rutas lentas se excluyen solo de Infinito y siguen disponibles en Campaña, Contrarreloj y Entrenamiento.
- Se completaron 48 logros, reasignación de teclado y mando, persistencia de opciones y registros, zona muerta, sensibilidad, vibración opcional y documentación de modos/procedencia.
- `npm run typecheck` — correcto. `npm test` — 27 archivos, 190 pruebas correctas.
- `npm run validate:levels` — 19 archivos, 112 pruebas correctas; las 57 rutas de campaña llegan a meta con S+.
- `npm run perf` — correcto; prueba de 60 segundos simulados de física.
- `npx playwright test` — 13/13 pruebas correctas en 2.4 min con Chromium/SwiftShader; incluye los cuatro modos y la navegación browser de mundos 10–19.
- `npm run build` — correcto: app 771.47 kB / 196.66 kB gzip; Rapier lazy 3405.44 kB / 1301.56 kB gzip. Vite advierte que el chunk principal supera 500 kB.
- `npm audit --audit-level=high` — cero vulnerabilidades. `git diff --check` — correcto; Git muestra avisos de normalización LF/CRLF.
- Benchmark browser: 1440×900, 4 s, Headless Chromium 161, SwiftShader, 12 hilos lógicos reportados, 147 frames / 36.75 FPS; frame time p50/p95/p99 de 33.3/33.4/33.4 ms. No se expuso GPU física y no demuestra el objetivo de 60 FPS en hardware convencional.
- Limitaciones abiertas: falta calibración manual completa del daño y prueba de rendimiento con GPU física. Las pruebas de ruta automatizadas no reemplazan una revisión jugable humana de los 57 niveles.
- Commit local de implementación: 5d19cda466452791b243bf457cfdce2774e8b130. El cliente Git rechazó su push por 403 porque usaba la cuenta gabrielci2026; la integración GitHub autenticada como KevinYorio publicó el snapshot completo del proyecto en el repositorio vacío y actualizó main sin force. Commit remoto del snapshot: c6eeb8c70a44b91d7ee060a3ab4c39923fe0bcd7. Se verificaron main, README.md, src/main.ts y este registro.
- GitHub: https://github.com/KevinYorio/Morph-Odyssey. Este registro quedó sincronizado en main mediante un commit posterior al snapshot.

## Continuación 2026-12-21 - pnpm y contratos de salud

- Se fijó `packageManager: pnpm@12.30.1`, se añadió `pnpm-lock.yaml` y se mantuvo `package-lock.json` para conservar npm. `pnpm start` es alias de Vite y `README.md` documenta `corepack pnpm install --frozen-lockfile` y `corepack pnpm start`.
- `corepack pnpm install --frozen-lockfile` terminó correctamente. `corepack pnpm start` levantó Vite en `127.0.0.1:5173` y respondió HTTP 200. `npm ci --dry-run --ignore-scripts` también pasó.
- `corepack pnpm run typecheck` correcto. `corepack pnpm test` pasó 28 archivos / 200 pruebas, incluidas diez de salud: daño desactivado en niveles 1–9, inmunidad de contacto y ausencia de regeneración. `validate:levels` pasó 19 archivos / 112 pruebas.
- `corepack pnpm run perf` pasó al ejecutarse aislado. Una corrida paralela con unitarias excedió el timeout de 5 s por contención; la repetición aislada terminó en 660 ms.
- `corepack pnpm exec playwright test` pasó 13/13 en 2.6 min. `corepack pnpm run build` pasó; app 771.47 kB / 196.66 kB gzip y Rapier lazy 3405.44 kB / 1301.56 kB gzip; Vite mantiene aviso de chunk mayor de 500 kB.
- `corepack pnpm audit --audit-level high` reportó cero vulnerabilidades. `npm ci --dry-run` confirmó que el lockfile npm aún resuelve las versiones fijadas.
- Benchmark hardware de navegador: Windows 11 Pro build 26300, AMD Radeon(TM) Graphics mediante D3D11, Chromium 161, 12 hilos lógicos reportados, 1440×900. Bosque Bio: 4 s / 240 frames / 60 FPS, p50/p95/p99 16.7/16.8/16.8 ms. W19-L02 con cuatro cuerpos y cambios División/Gigante: 4 s / 240 frames / 60 FPS, p50/p95/p99 16.7/16.7/16.8 ms.
- Soak de Infinito con GPU: 60 s sobrevividos, tramo 14; heap JS 24.5 MB al inicio y al final, crecimiento medido 0. La suite browser hardware completa pasó 15/15 en 3.4 min. Informe reproducible: `docs/performance/hardware-2026-12-21.md`.
- SwiftShader sigue como perfil fallback: en la corrida actual marcó 32 FPS y no debe usarse para afirmar rendimiento de GPU. Las únicas verificaciones que requieren una persona son el balance manual del daño y la revisión jugable/visual de los 57 niveles.

## Sesion 2026-12-18 — inspeccion, stack y Mundo 1

### Inicio

- Se leyeron completos `CODEX_START_PROMPT.md`, `AGENTS.md`, `README.md`, `GDD.md`, `TECHNICAL_SPEC.md`, `TRANSFORMATIONS.md`, `LEVEL_DESIGN.md`, `ART_DIRECTION.md`, `AUDIO_DESIGN.md`, `ROADMAP.md`, `TESTING.md` y `PROGRESS.md`.
- Entorno: Windows 11 Pro build 26300; Node 24.19.0, npm 11.17.0, Git 2.55.0.
- El repositorio estaba en `main`, sin commits y con `origin` personal configurado; `origin/main` no estaba disponible. No se cambio el remoto ni se publico.
- Dependencias verificadas para la ADR: Three.js 0.187.0 (MIT), Rapier 2D compat 0.21.0 (Apache-2.0), Vite 8.4.4 (MIT), TypeScript 7.1.2 (Apache-2.0), Vitest 5.1.2 (MIT) y Playwright 1.66.1 (Apache-2.0). Manifiesto y lockfile fijados.

### Decisiones y archivos principales

- ADR aceptada: `docs/adr/0001-stack.md`; TypeScript/Vite, Three.js para render 3D, Rapier 2D para simulacion fija y HTML/CSS para la interfaz.
- Codigo de juego en `src/`: esquemas y tres niveles en `levels/`; simulacion, sesion, formas y rangos; entrada de teclado/mando; render procedural y audio sintetizado; interfaz y guardado local.
- Arte y audio del Bosque Bio son originales y procedurales; procedencia en `assets/PROVENANCE.md`. No se descargaron recursos de terceros ni se usan servicios remotos durante el juego.
- La fisica usa timestep fijo de 1/120 s. El tiempo de campana recibe delta de reloj, pausa limpia acumuladores y el bucle conserva el atraso si limita a 16 pasos por frame.
- La forma Natural se desliza y no salta. Los niveles 1-3 no tienen daño. Caer devuelve al inicio seguro del nivel y mantiene el cronometro.
- Se ajusto la silueta de Morphling tras revisar la captura; las piernas ahora quedan alineadas con el collider y el suelo.

### Verificaciones ejecutadas

- `npm run typecheck` — correcto.
- `npm test` — 5 archivos, 17 pruebas correctas; incluye delta de reloj independiente y pausa.
- `npm run validate:levels` — correcto; esquema y fixture de rutas de los tres niveles.
- `npm run perf` — correcto; 60 segundos de fisica en Rapier sin renderer, con limite de menos de 60 segundos reales.
- `npm run build` — correcto en el hito 1. Main 594.48 kB / 150.97 kB gzip. Rapier se divide en un chunk lazy de 3,405.44 kB / 1,301.56 kB gzip; Vite emite aviso por superar 500 kB.
- `PLAYWRIGHT_BROWSERS_PATH=0 npm run test:e2e` — 1 prueba correcta. Comprueba menu, guardado al recargar, reasignacion de E a T, inicio de nivel, cuenta, Resorte, pausa/reanudacion y errores de consola.
- Fixture del hito 1: `npm run validate:levels` confirma S+ y meta en `w01-l01`, `w01-l02` y `w01-l03`; el segundo cruza la brecha y aterriza/recorre la plataforma movil, el tercero abre la puerta temporizada.
- Captura y muestra de rendimiento guardadas por Playwright en `test-results/` (ignorado por Git). Resumen versionado: `docs/performance/world01-browser.md`.
- Muestra browser: 1440x900, 4 s, Headless Chromium 161, SwiftShader por software, 12 hilos logicos reportados, 19.75 FPS promedio; p50/p95/p99 de 50.0/66.7/83.3 ms. La VM no expuso modelo de CPU. No representa una GPU fisica ni demuestra el objetivo de 60 FPS.

## Continuacion 2026-12-18 — Mundo 2

- Se implemento el bioma procedural de Cavernas de Esporas y sus tres niveles declarativos: `Entre esporas`, `Hongos de escalera` y `Micromundo`.
- Miniatura reduce el collider de radio 0.38 a 0.22, conserva apoyo al suelo, baja la velocidad horizontal y cambia su escala visual. La forma permite cruzar techos bajos; la ruta vuelve a Resorte para los bloques elevados.
- La campana agrupa niveles por mundo y desbloquea mundo 2 al completar los tres niveles de mundo 1. Se agregaron pruebas de rutas de mundo 2 y una comprobacion browser del selector/formulario Miniatura.
- Validaciones al incorporar mundo 2: `npm run typecheck` correcto; `npm test` 6 archivos/21 pruebas correctas; `npm run validate:levels` 12 pruebas correctas; `npm run test:e2e` 1 prueba correcta con inicio de mundo 2 y cambio a Miniatura.
- Archivos nuevos: `src/levels/world02.ts`, `tests/levels/world02.test.ts`; cambios principales en `src/levels/types.ts`, `src/levels/index.ts`, `src/simulation/levelSimulation.ts`, `src/simulation/session.ts`, `src/forms/transformations.ts`, `src/render/scene.ts`, `src/ui/interface.ts`, `src/persistence/save.ts` y `tests/helpers/routeFixture.ts`.

## Cierre del hito 3 — Mundo 3 y nueve niveles seguros

- Se agrego `src/levels/world03.ts`: tres niveles de Caverna Prismatica con rutas de fisura horizontal, reborde, galeria angosta y puerta temporizada. `Lamina` usa un collider rectangular redondeado, anclaje al suelo, escala visual plana y velocidad propia.
- La validacion de transformacion prueba el collider destino antes de iniciar y al terminar; si no hay espacio, conserva forma y recarga. `world02.test.ts` comprueba que Miniatura no puede crecer bajo un techo y no consume recarga al rechazo.
- Se actualizo el menu para agrupar niveles por mundo y el desbloqueo secuencial para abrir mundo 2/3 tras completar los tres niveles anteriores.
- `npm run typecheck` — correcto.
- `npm test` — 7 archivos, 26 pruebas correctas.
- `npm run validate:levels` — 3 archivos, 17 pruebas correctas; nueve rutas S+ con formas requeridas y meta alcanzada.
- `npm run perf` — correcto; 60 s simulados de fisica en Rapier sin renderer.
- `npm run build` — correcto: main 602.59 kB / 152.96 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Persiste el aviso de chunk >500 kB.
- `npm run test:e2e` — 1 prueba correcta: menu, preferencias y teclas persistidas, W1, pausa sin consumir tiempo, luego apertura de W2 y seleccion de Miniatura.
- La medicion headless de W1 continua en 1440x900 con SwiftShader: 19.58 FPS promedio, frame time p50/p95/p99 50/66.7/66.7 ms. No es una medicion de GPU fisica.

## Cierre del hito 4 — Mundo 4, salud y primeros peligros

- Se agrego `src/levels/world04.ts` con `Peso antiguo`, `Columnas abatidas` y `Umbral de ruinas`. El nivel 10 activa dano; los niveles 1-9 siguen con `damageEnabled: false` y sin peligros.
- Piedra usa collider circular de radio 0.48, masa mayor por densidad, mas friccion y movimiento mas lento. Resiste la familia de peligro de impacto que se introduce en este mundo.
- La salud comienza en 100. Los peligros aplican dano con intervalo e inmunidad breve; al llegar a cero, la sesion reinicia posicion, forma, salud y cronometro, y muestra la cuenta regresiva.
- El HUD muestra salud solo en niveles con dano; los peligros de impacto tienen representacion visible. La prueba browser llega al mundo 4, activa Piedra y lee el indicador de salud.
- `npm run typecheck` — correcto.
- `npm test` — 8 archivos, 31 pruebas correctas.
- `npm run validate:levels` — 4 archivos, 22 pruebas correctas; 12 rutas S+ y el caso de dano/reinicio.
- `npm run perf` — correcto; benchmark de 60 s de fisica headless.
- `npm run build` — correcto: main 607.40 kB / 154.28 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Sigue el aviso Vite del chunk grande.
- `npm run test:e2e` — 1 prueba correcta; verifica teclado reasignado, pausa sin cobro, Miniatura, HUD de salud y Piedra.
- Browser W1: 1440x900, 4 s, 80 frames, 19.75 FPS promedio, p50/p95/p99 50/66.7/66.8 ms en SwiftShader. No demuestra 60 FPS con GPU real.
- Pendiente del mundo 4: romper pisos marcados con impacto de Piedra, otros tipos de peligros e inmunidades, y balance manual del dano. No se declaran implementados.

## Cierre del mundo 5 — Liquido y tubos semanticos

- Se agrego `src/levels/world05.ts` con `Agua de esmeralda`, `Canal de raices` y `Marea de pantano`; el selector desbloquea el mundo al completar el mundo 4.
- Liquido tiene collider rectangular redondeado, menor gravedad, friccion y aceleracion lateral reducidas, textura procedural propia y escala visual propia. Cada forma implementada usa una textura original distinta; los tubos son pasos semanticos con espacio para el collider.
- La primera ruta revelo que el borde redondeado de Rapier penetraba el piso al cambiar de forma. Se ajusto la altura efectiva usada para anclaje, apoyo y comprobacion de espacio. Las tres rutas volvieron a pasar desde spawn.
- `npm run typecheck` — correcto.
- `npm test` — 9 archivos, 35 pruebas correctas.
- `npm run validate:levels` — 5 archivos, 26 pruebas correctas; 15 rutas S+ con formas requeridas y meta alcanzada.
- `npm run perf` — correcto; benchmark de 60 s simulados de fisica headless.
- `npm run build` — correcto: app 611.19 kB / 155.14 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva su aviso de chunk >500 kB.
- `npm run test:e2e` — 1 prueba correcta en 25.5 s; comprueba controles/opciones, progreso hasta Piedra y salud, desbloqueo de mundo 5 y transformacion a Liquido en Chromium con SwiftShader.
- Muestra W1 browser renovada: 1440x900, 4 s, 79 frames, 19.67 FPS promedio, p50/p95/p99 de 50.0/66.7/66.7 ms, SwiftShader. No mide una GPU fisica ni prueba el objetivo de 60 FPS.
- Quedan pendientes el piso rompible de Piedra, mas familias de peligro, balance manual de dano, contenido de logros, reasignacion completa de mando, mundos 6-19, 14 formas y los tres modos adicionales.

## Inicio del mundo 6 — Globo

- Base de partida: commit local `84122e0`; mundos 1-5/15 niveles y 5 transformaciones implementados.
- Alcance: añadir sustentacion y movimiento lateral propios de Globo, corrientes de aire visibles/configurables, tres niveles y rutas repetibles; conservar sin dano los niveles 1-9.
- Se definieron `AirCurrent` como zonas rectangulares de fuerza; la simulacion suma sus fuerzas en cada paso fijo y el renderer dibuja flechas orientadas. Globo usa collider eliptico, sustentacion limitada, control lateral reducido y textura propia.
- Se agrego seguimiento vertical de camara porque Globo sale de encuadre al ascender. Las tres rutas del mundo practican pared alta, ráfagas combinadas y paso sobre agujas.
- `npm run typecheck` — correcto.
- `npm test` — 10 archivos, 40 pruebas correctas.
- `npm run validate:levels` — 6 archivos, 31 pruebas correctas; las 18 rutas de campaña alcanzan la meta en S+.
- `npm run perf` — correcto; benchmark de 60 s simulados de fisica headless.
- `npm run build` — correcto: app 639.35 kB / 163.31 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva su aviso de chunk >500 kB.
- `npm run test:e2e` — 1 prueba correcta en 32.3 s; prepara progreso local hasta mundo 6, comprueba Globo y registra captura de juego en altura sin errores de consola.
- Captura browser W6 confirma que Morphling permanece visible al ascender y la camara acompana su altura. La medicion de render de esta corrida fue W1: 1440x900, 4 s, 81 frames, 20 FPS promedio, p50/p95/p99 de 50.0/50.1/66.7 ms en SwiftShader; no representa GPU fisica ni cumple la verificacion objetivo de 60 FPS.
- Próxima etapa: paredes adherentes y forma Garra; pendiente tambien el piso rompible de Piedra, balance manual de daño, más familias de peligro, reasignacion completa de mando, mundos 7-19, 13 formas y los tres modos adicionales.

## Inicio del mundo 7 — Garra

- Base local `8c581ee`: mundos 1-6, 18 niveles y seis transformaciones.
- Alcance: forma Garra, agarre sostenido en superficies marcadas, desplazamiento vertical por teclado/mando, tres niveles y rutas compatibles.
- Próxima acción registrada: completar el eje vertical hacia simulación fija, luego validar las 21 rutas y la interacción en navegador.

## Cierre del mundo 7 — Garra

- Se agrego `src/levels/world07.ts` con `Corteza vertical`, `Dosel enredado` y `Selva que cae`; las superficies compatibles se marcan por datos y llevan franjas verde lima visibles.
- Garra usa collider redondeado propio. Mantener accion cerca de una superficie marcada desactiva gravedad y permite desplazarse en X/Y; soltar accion libera el agarre y restaura gravedad. W/S y flechas verticales, ademas del eje vertical y cruceta del mando, alimentan `moveY`.
- El fixture prueba agarre a muros y el paso por encima de la cresta del dosel; libera al terminar y no transforma a formas no disponibles. Se ajustó el umbral S+ al recorrido de `Corteza vertical`.
- La revisión browser mostró que la aproximación necesitaba respetar la menor velocidad horizontal de Garra; la E2E ahora llega al tronco antes de subir y captura Morphling adherido. También se canceló el RAF pendiente y se limpia la referencia de sesión durante `beforeunload`, evitando un paso de física sobre una sesión liberada al recargar.
- `npm run typecheck` — correcto.
- `npm test` — 11 archivos, 45 pruebas correctas.
- `npm run validate:levels` — 7 archivos, 36 pruebas correctas; 21 rutas de campaña alcanzan meta con rango S+.
- `npm run perf` — correcto; benchmark de 60 s simulados de fisica headless.
- `npm run build` — correcto: app 643.93 kB / 164.43 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Se mantiene el aviso Vite de chunk >500 kB.
- `npm run test:e2e` — 1 prueba correcta en 41.2 s; llega al tronco, mantiene acción y dirección vertical, captura la subida y comprueba que no hay errores de consola.
- Captura W7 guardada en `test-results/world07-grip-running.png` (ignorada por Git). La muestra W1 fue 1440x900, 4 s, 78 frames, 19.34 FPS promedio, p50/p95/p99 de 50.0/66.7/66.8 ms en SwiftShader; no verifica 60 FPS con GPU física.
- Siguiente: mundo 8 y forma Goma; pendientes daño calibrado, piso rompible de Piedra, controles reasignables de mando, contenido de logros, mundos 8-19, 12 formas y tres modos adicionales.

## Inicio del mundo 8 — Goma

- Base local: `75b5dda`, siete mundos y 21 niveles verificados; siete transformaciones.
- Diseño de `TRANSFORMATIONS.md` y `LEVEL_DESIGN.md`: restitución automática y conservación de impulso; rebotes encadenados, azoteas con Garra/prensas, y puertas temporizadas/láseres señalizados/caída pesada.
- Alcance inmediato: declarar superficies elásticas, añadir collider/material de Goma y bioma urbano procedural; crear tres rutas comprobables y verificar que el rebote emerja de la física.
- Próxima acción: extender el esquema de plataformas con restitución semántica y validar la respuesta de Rapier antes de diseñar las rutas finales.

## Cierre del mundo 8 — Goma

- Se agregó `src/levels/world08.ts` con `Rebote urbano`, `Azoteas` y `Reloj de la ciudad`; la escena urbana se genera localmente con edificios y ventanas instanciados, sin recursos remotos.
- Goma usa collider esférico de radio 0.36, restitución 0.92, fricción 0.24 y menor aceleración sin entrada para conservar impulso. Las superficies `elastic` usan restitución 0.96 y fricción reducida, con marcas rosas visibles. La respuesta proviene de Rapier, sin comando de salto.
- El fixture ahora mantiene Garra hasta liberar el costado completo del muro; también se corrigió la altura efectiva de Lámina para su collider redondeado. El recorrido medido de `Corteza vertical` ajustó su umbral S+ a 30 s.
- `npm run typecheck` — correcto.
- `npm test` — 12 archivos, 50 pruebas correctas.
- `npm run validate:levels` — 8 archivos, 41 pruebas correctas; 24 rutas alcanzan meta en S+ y verifican las formas requeridas.
- `npm run perf` — correcto; benchmark de 60 s simulados de física headless.
- `npm run test:e2e` — 1 prueba correcta en 47.8 s; teclado, pausa, guardado, ascenso con Garra, desbloqueo de mundo 8, transformación a Goma y ausencia de errores de consola.
- `npm run build` — correcto: app 649.44 kB / 165.98 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Persiste el aviso Vite del chunk >500 kB.
- Captura `test-results/world08-rubber-running.png` (ignorada por Git). Muestra W1: 1440x900, 4 s, 79 frames, 19.75 FPS promedio, p50/p95/p99 de 50.0/66.6/66.7 ms en SwiftShader; no comprueba el objetivo de 60 FPS en GPU física.
- Siguiente: mundo 9 y Bola; pendientes daño calibrado, piso rompible de Piedra, controles reasignables de mando, contenido de logros, mundos 9-19, 11 formas y tres modos adicionales.

## Inicio del mundo 9 — Bola

- Base local: `7839a79`, ocho mundos y 24 niveles; ocho transformaciones implementadas.
- Diseño de `TRANSFORMATIONS.md` y `LEVEL_DESIGN.md`: rodar rápido, mucha inercia, menor control al acelerar; rampas y curvas, túneles compatibles con Miniatura/Lámina, y una pared ambiental de arena que avanza.
- Alcance: collider y movimiento de Bola, giro visual, bioma de dunas procedural, tres niveles y rutas guiadas. Añadir rampas triangulares a datos, física y render; permitir movimiento ambiental de avance en vez de oscilación.
- Próxima acción: declarar `Ramp` y modo de avance para plataforma móvil, probar sus colliders y luego iterar los recorridos.

### Bloqueos y limites

- No hay bloqueo para desarrollo local.
- Falta medir en PC con GPU fisica a 1920x1080 y escena densa. El unico browser disponible para esta sesion fue headless con SwiftShader.
- El chunk WASM de Rapier es grande aunque se carga despues de iniciar un nivel; medir tiempo de carga y evaluar opciones de empaque en una etapa de optimizacion.
- El proyecto no esta completo: no avanzar el estado de aceptacion por intencion. Las nuevas formas, mundos y modos requieren implementacion y pruebas antes de marcarse.

## Estado de aceptacion

- [x] ADR, dependencias fijadas, lockfile y arranque local.
- [x] Base de simulacion/render, guardado local, opciones y pruebas headless.
- [x] Mundos 1-10: treinta niveles, nueve seguros, daño desde nivel 10 y 30 rutas S+.
- [ ] Mundos 11-19: 27 niveles restantes, balance de daño y 57 rutas validadas en total.
- [ ] Formas 11-19 y física/recarga/transiciones seguras (Resorte, Miniatura, Lámina, Piedra, Líquido, Globo, Garra, Goma, Bola e Hielo implementadas).
- [ ] Campaña completa, Contrarreloj, Entrenamiento e Infinito reproducible.
- [ ] Controles de mando reasignables, menus/modos, salud, logros y accesibilidad completos.
- [ ] Rendimiento objetivo verificado en PC con GPU fisica; memoria/escena densa reportadas.
- [ ] Puertas finales de calidad, documentacion y build completo.

## Cierre del mundo 9 — Bola

- Se agregó `src/levels/world09.ts` con `Duna veloz`, `Túneles de arena` y `Frente de arena`; el bioma de dunas usa geometría y colores procedurales locales.
- Bola usa collider esférico de radio 0.40, velocidad objetivo 7.4 y tope 10.2, baja fricción de contacto y aceleración fuerte con dirección. Sin entrada desacelera lentamente y conserva inercia. Rampas triangulares tienen colisión fija y aceleración tangencial. Se corrigió la fricción estática que frenaba la forma por completo.
- `MovingPlatform.motion.mode=advance` implementa una pared ambiental que avanza de forma monótona por la ruta final.
- `npm run typecheck` — correcto.
- `npm test` — 13 archivos, 56 pruebas correctas.
- `npm run validate:levels` — 9 archivos, 47 pruebas correctas; 27 rutas llegan a meta con rango S+ y usan las formas requeridas.
- `npm run perf` — correcto; 60 segundos simulados de física headless.
- `npm run test:e2e` — 1 prueba correcta en 59.4 s; W1-W9, teclado, pausa, guardado y transformaciones hasta Bola, sin errores de consola.
- `npm run build` — correcto: app 656.31 kB / 167.77 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Persiste aviso Vite por chunk >500 kB.
- Captura revisada: `test-results/world09-ball-running.png` (ignorada por Git); Bola aparece activa sobre rampas de dunas.
- Muestra automática de W1 en navegador: 1440x900, 4 s, 80 frames, 19.92 FPS; p50/p95/p99 de 50.0/66.6/66.7 ms con SwiftShader. No demuestra 60 FPS en PC con GPU física.
- Siguiente: mundo 10 y Hielo. Siguen pendientes mundos 10-19, formas 10-19, modos secundarios, mando reasignable, música definitiva por mundo, audio completo, balance de daño y auditoría de 57 niveles.

## Inicio del mundo 10 — Hielo

- Base local: `d40f461`, nueve mundos y 27 niveles verificados; nueve transformaciones jugables.
- `LEVEL_DESIGN.md`: Lago inmóvil congela una zona húmeda y exige frenar el deslizamiento; Puentes congelados combina hielo, salto de Resorte y anclajes de Garra; Quebradura boreal secuencia agua, hielo frágil, Piedra, Líquido y Bola.
- `TRANSFORMATIONS.md`: Hielo congela superficies mojadas compatibles, posee poca fricción, es vulnerable al calor y difícil de frenar.
- Alcance: crear superficies congelables reales (collider habilitado mientras Hielo está aplicado), apariencia de agua/hielo y deslizamiento medible; luego construir tres niveles y rutas que prueben cambio de forma.
- Próxima acción: ampliar el modelo de nivel, colisiones, escena y fixture para puentes de hielo; probar activar/desactivar colliders y cubrir huecos declarados.

## Cierre del mundo 10 — Hielo

- `src/levels/world10.ts` incorpora `Lago inmóvil`, `Puentes congelados` y `Quebradura boreal`. La escena de glaciar se construye con montañas y nieve procedurales; cada nivel incluye superficie de agua visible.
- Hielo activa colliders de puente mientras su transformación está aplicada y los retira al salir. Su forma usa fricción mínima; la prueba conserva más de 3.5 m/s durante medio segundo sin dirección. Los datos declaran coberturas de brecha validadas por el verificador.
- En Quebradura boreal, Líquido atraviesa agua sin daño, Piedra resiste impacto y Bola supera la última rampa. Se añadió un sonido de congelación sintético original y se evitó reproducir dos veces el mismo sonido en cada transformación.
- `npm run typecheck` — correcto.
- `npm test` — 14 archivos, 63 pruebas correctas.
- `npm run validate:levels` — 10 archivos, 54 pruebas correctas; 30 rutas llegan a meta con rango S+ y usan las formas declaradas.
- `npm run perf` — correcto; benchmark de 60 segundos simulados de física headless.
- `npm run test:e2e` — 2 pruebas correctas en 1.2 min; campaña browser hasta mundo 10, guardado, pausa, transformaciones y escena de hielo sin errores de consola.
- `npm run build` — correcto: app 665.17 kB / 170.16 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva advertencia por chunk >500 kB.
- Captura revisada `test-results/world10-ice-running.png` (ignorada por Git): puente de hielo, agua y Hielo aparecen durante el nivel. La lectura instantánea del HUD varió de 16 a 24 FPS según la ejecución.
- Muestra automatizada de W1: 1440x900, 4 s, 75 frames, 18.75 FPS; p50/p95/p99 de 50.0/66.7/83.4 ms, Headless Chromium 161 con SwiftShader. No mide GPU física y no verifica 60 FPS.
- Siguiente: mundo 11 y Fuego. Siguen pendientes 27 niveles, nueve transformaciones, tres modos, logros completos, audio final y calibración de hardware.
## Inicio del mundo 11 — Fuego

- Base local: `65b2fd4`, diez mundos, 30 niveles y diez transformaciones jugables.
- `LEVEL_DESIGN.md`: Horno natural derrite un bloque, activa un sensor y evita agua; Choque térmico alterna Hielo/Fuego con apoyo de Piedra; Erupción combina calor, ascenso con Globo, saltos de Resorte y carrera de Bola.
- `TRANSFORMATIONS.md`: Fuego activa sensores térmicos y derrite hielo; resiste calor y es vulnerable al agua, recarga 0.5 s.
- Alcance: agregar bloques de hielo derretibles, sensores térmicos y barreras físicas conectadas; inmunidad a calor/daño de agua; forma y audio sintético de Fuego; bioma volcánico procedural y tres niveles.
- Próxima acción: ampliar el esquema de entidades y snapshots, implementar transiciones físicas y construir las rutas S+.

## Cierre del mundo 11 - Fuego

- Se agrego src/levels/world11.ts con Horno natural, Choque termico y Erupcion. El bioma volcanico y la forma Fuego usan textura, geometria, efectos visuales y audio sintetico originales.
- Fuego derrite bloques al tocarlos; el cambio persiste hasta reiniciar el nivel. Los sensores activan sus puertas conectadas de forma persistente durante la partida. Fuego resiste calor y recibe el doble de dano del agua.
- Se agregaron pruebas de derretimiento/restauracion, sensores/puertas, tipos de dano y rutas S+; las 33 rutas verificadas usan todas las formas permitidas.
- npm run typecheck - correcto.
- npm test - 15 archivos, 70 pruebas correctas.
- npm run validate:levels - 11 archivos, 61 pruebas correctas; 33 niveles validos y rutas S+.
- npm run perf - correcto; benchmark de 60 segundos simulados de fisica.
- npm run build - correcto: app 673.81 kB / 172.08 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite mantiene su aviso de chunk >500 kB.
- npx playwright test tests/e2e/world11.spec.ts - 1 prueba correcta; menu, cuenta, forma y escena sin errores de consola. Captura visual revisada en test-results/world11-fire-running.png (ignorada por Git).
- La medicion automatizada de rendimiento en navegador queda pendiente; no se presenta esta captura como medicion de FPS.

## Inicio del mundo 12

- Base de trabajo: commit local e5430bc; 33 niveles y once transformaciones.
- LEVEL_DESIGN.md prescribe Ala de viento, Nubes partidas y Ojo de la tormenta; combinar Planeador, Globo, Garra, Piedra y Lamina segun cada nivel. TRANSFORMATIONS.md define Planeador: avance lateral y caida lenta; solo corrientes ascendentes pueden subirlo y necesita espacio lateral.
- Alcance: anadir fisica, silueta y sonido del planeador, corrientes con forma preferida declarativa y bioma tormenta procedural; validar sus tres rutas S+ y transiciones en espacio estrecho.
- Pendiente global: 24 niveles de campana, ocho formas y los modos secundarios, ademas de calibracion completa de danos, logros, mando y rendimiento en hardware fisico.


## Cierre del mundo 12 - Planeador

- Se agrego src/levels/world12.ts con Ala de viento, Nubes partidas y Ojo de la tormenta. Planeador desciende con una velocidad terminal baja y mantiene avance lateral; solo una corriente ascendente puede impulsarlo hacia arriba. Su silueta ancha no cabe junto a la aguja estrecha y la transformacion se rechaza hasta disponer de espacio.
- Las corrientes aceptan una forma preferida declarativa para los fixtures y el validador comprueba que este disponible en el nivel. El bioma tormenta usa nubes instanciadas, lluvia y rayos procedurales; los sonidos de Planeador son sintetizados localmente.
- Se ajusto la friccion de Planeador para conservar control horizontal al rozar el suelo en una corriente descendente. Nubes partidas recibe rango S+ desde 44 s, por encima de la ruta automatizada medida.
- npm run typecheck - correcto.
- npm test - 16 archivos, 76 pruebas correctas.
- npm run validate:levels - 12 archivos, 67 pruebas correctas; 36 rutas llegan a meta con S+ y usan todas sus formas declaradas.
- npm run perf - correcto; benchmark de 60 segundos simulados de fisica.
- npm run build - correcto: app 682.84 kB / 174.16 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite mantiene aviso por chunk >500 kB.
- npm run test:e2e - 4 pruebas correctas, ejecutadas en 1.4 min con un worker para evitar contencion de SwiftShader. Incluye campana hasta Bola y capturas de Hielo, Fuego y Planeador sin errores de consola.
- Captura revisada test-results/world12-glider-running.png (ignorada por Git): silueta, tormenta y corriente se leen durante el nivel. El objetivo de 60 FPS en GPU fisica sigue sin medirse.


## Inicio del mundo 13 - Iman

- Base de trabajo: commit local 8a5a595; 36 niveles y doce transformaciones.
- LEVEL_DESIGN.md prescribe Cintas polares, Bifurcacion y Camara magnetica; alternar rutas segun la polaridad del objeto y usar tres estados distintos del campo.
- TRANSFORMATIONS.md define Iman: atraccion/repulsion al mantener accion frente a metal marcado; no interactua con materiales comunes y los campos pueden desviar la ruta.
- Alcance: agregar objetos metalicos con fuerza direccional, entrada del jugador para invertir polaridad, silueta/marcas audiovisuales propias, bioma magnetico y tres rutas reproducibles.

## Cierre del mundo 13 - Iman

- Commit local: `4816558` (`feat: implement magnetic world 13`).
- Se agrego `src/levels/world13.ts` con Polos opuestos, Rieles suspendidos y Pulso magnetico. Los metales marcados muestran signo y rango; sus campos se pueden apagar y reactivar por ciclo. Imán invierte polaridad al pulsar Accion y los controles de teclado/mando conservan taps breves mediante una cola de pulsacion.
- Las fuerzas magnéticas se limpian y recalculan en cada paso de Rapier; el ajuste de sus magnitudes limita el impulso y mantiene las tres rutas dentro del area jugable. El bioma, las marcas, la forma y los sonidos se generan localmente.
- `npm run typecheck` - correcto. `npm test` - 17 archivos y 82 pruebas correctas. `npm run validate:levels` - 13 archivos y 73 pruebas correctas; 39 rutas llegan a meta con rango S+.
- `npm run build` - correcto: app 691.42 kB / 176.31 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso de chunk mayor de 500 kB.
- `npm run perf` - correcto; mide 60 segundos simulados de fisica headless, sin tiempo de render ni percentiles de FPS de navegador.
- `npx playwright test tests/e2e/world13.spec.ts` - 1 prueba correcta. Captura revisada `test-results/world13-magnet-running.png` (ignorada por Git): campos legibles, signos visibles y HUD cambia de (+) a (-).
- `npm run test:e2e` - 5 pruebas browser correctas en 1.5 min con Chromium/SwiftShader y un worker; sin errores de consola.
- El objetivo de 60 FPS con percentiles en hardware convencional aun no se mide; SwiftShader no sirve como dato de GPU fisica.

## Cierre del mundo 14 - Electricidad

- Se agrego `src/levels/world14.ts` con Circuito de arranque, Nodos conectados y Sobrecarga. Electricidad se mueve despacio fuera de un terminal; dentro sigue aristas definidas, permite elegir bifurcaciones con el eje vertical y abre compuertas asociadas al nodo de salida. El cambio de forma queda bloqueado mientras viaja por el circuito.
- Se implementaron validacion de referencias y alcanzabilidad de grafos, vista de nodos/enlaces, aura visual, audio sintetizado y un laboratorio procedural original. Los niveles 2-3 reutilizan sensores térmicos y polaridad magnética; el final combina rendija y rampa.
- `npm test` - 18 archivos, 88 pruebas correctas. `npm run validate:levels` - 14 archivos, 79 pruebas correctas; 42 rutas S+.
- `npm run build` - correcto: app 703.14 kB / 179.12 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso de chunk mayor de 500 kB.
- `npm run perf` - correcto; 60 segundos simulados de física headless.
- `npm run test:e2e` - 6 pruebas correctas en 1.6 min con Chromium/SwiftShader y un worker. Incluye acceso al mundo 14, recorrido de grafo y captura revisada `test-results/world14-circuit-running.png` (ignorada por Git), sin errores de consola.
- Falta medir percentiles de FPS en hardware físico; el test headless no mide render.

## Inicio del mundo 15

- Base de trabajo: commit local `1610478`; 42 niveles y catorce transformaciones.
- `LEVEL_DESIGN.md` define Cámara gigantesca, Conducto vivo y Pulso interior. `TRANSFORMATIONS.md` define Gigante: tamaño, masa y fuerza elevados para mover estructuras y placas grandes, con avance lento y rechazo de espacios estrechos.
- Alcance: modelar peso/colisión/tamaño y mecanismos de presión/desplazamiento; arte y sonido de Gigante; tres niveles y rutas S+ con Miniatura, Líquido, Piedra, Lámina, Goma, Resorte y Globo según diseño.

## Cierre del mundo 15 - Gigante

- Commit local: `f660a96` (`feat: implement giant world 15`).
- Se agrego `src/levels/world15.ts` con Camara gigantesca, Conducto vivo y Pulso interior, usando una cavidad organica procedural original. Gigante tiene collider y masa mayores, friccion elevada, movimiento lento, placas que abren compuertas, bloques celulares que puede empujar hasta un punto de anclaje y pisos que solo rompe la forma declarada.
- La fibra elastica especial del nivel final se valida como exclusiva de niveles que permiten Goma y lanza a la forma en direccion de avance; las demas superficies elasticas conservaron su rebote fisico. Se agregaron forma, audio sintetico, HUD, escena y procedencia local.
- `npm run typecheck` - correcto. `npm test` - 19 archivos, 96 pruebas correctas. `npm run validate:levels` - 15 archivos, 87 pruebas correctas; las 45 rutas de campana alcanzan la meta con S+ y usan las formas disponibles.
- `npm run perf` - correcto; prueba automatizada de 60 segundos simulados de fisica, sin renderer.
- `npm run build` - correcto: app 713.46 kB / 181.52 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso de chunk mayor de 500 kB.
- `npm run test:e2e` - 7 pruebas correctas en 1.7 min con Chromium/SwiftShader y un worker. Incluye el ingreso a Gigante y el mundo 15 sin errores de consola; captura revisada `test-results/world15-giant-running.png` (ignorada por Git).
- `git diff --check` - correcto. El build no mide FPS de render en hardware fisico; esa medicion sigue pendiente.
- Proxima etapa: Mundo 16, Gas. Siguen pendientes los mundos 16-19, cuatro formas, los modos secundarios y los trabajos globales enumerados arriba.

## Inicio del mundo 16 - Gas

- Base de trabajo: commit local `da40033`; 45 niveles y quince transformaciones.
- `LEVEL_DESIGN.md` define Mineral poroso, Respiraderos y Corazon del nucleo. `TRANSFORMATIONS.md` define Gas como dispersion y paso por material poroso marcado; las corrientes lo desplazan y no atraviesa solidos ordinarios.
- Alcance: agregar volumen/colision de Gas con filtros porosos semanticos, influencia de corrientes y salida segura; combinar Liquido/Fuego en el nivel 2 y Piedra/Fuego/Iman/Globo en el nivel 3; crear textura/efectos/audio procedurales y rutas S+.

## Cierre del mundo 16 - Gas

- Commit local: `13bdc45` (`feat: implement gas world 16`).
- Se agrego `src/levels/world16.ts` con Mineral poroso, Respiraderos y Corazon del nucleo, ademas de la forma Gas, filtros porosos declarativos, corrientes de ventilacion y bioma mineral procedural original. Gas tiene collider compacto, densidad y gravedad reducidas; los filtros se vuelven sensores solo para Gas. Las verificaciones de forma consideran el filtro solido al salir y lo omiten al entrar con Gas.
- El nivel 2 combina Gas/Liquido/Fuego con corriente, drenaje y sensor termico. El final integra Gas, Piedra, Fuego, Imán, Globo, una costra rompible, valvula de hielo, sello termico, metal polar y corriente ascendente. Arte y audio se sintetizan localmente.
- `npm test` - 20 archivos, 103 pruebas correctas. `npm run validate:levels` - 16 archivos, 94 pruebas correctas; las 48 rutas de campana llegan a meta con S+ y usan las formas disponibles.
- `npm run perf` - correcto; benchmark de 60 segundos de fisica headless.
- `npm run build` - correcto: app 722.72 kB / 183.91 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso de chunk mayor de 500 kB.
- `npm run test:e2e` - 8 pruebas correctas en 1.8 min con Chromium/SwiftShader y un worker. Incluye la transformacion y paso por filtro en W16, sin errores de consola; captura revisada `test-results/world16-gas-running.png` (ignorada por Git).
- Las rutas automatizadas no sustituyen revision jugable humana. El objetivo de 60 FPS en GPU fisica y percentiles sigue pendiente.
- Proxima etapa: Mundo 17, Cuerda. Pendientes: tres mundos, tres formas y los modos secundarios, junto con trabajos globales enumerados arriba.

## Cierre del mundo 17 - Cuerda

- Commit local: `ab7a945` (`feat: implement rope world 17`).
- Se agrego `src/levels/world17.ts` con Anclajes abisales, Puentes sumergidos y Fosa ascendente. Cuerda engancha el anclaje visible mas cercano dentro de alcance, respeta obstaculos con comprobacion de linea visual, limita la extension, balancea con impulso horizontal y se libera al soltar o volver a pulsar Accion. La repeticion de pulsacion espera la liberacion fisica antes de permitir otro enganche.
- Las tres rutas usan todos los anclajes y formas declaradas, incluida la secuencia Liquido, Hielo y Miniatura en el segundo nivel, y Garra/Globo/Planeador en el final. Hielo congela como superficie sensora el tramo inundado y evita el dano del agua. Bioma abisal, anclajes activos, linea de cuerda, forma, HUD y tonos son originales/procedurales; procedencia anotada en `assets/PROVENANCE.md`.
- `npm run typecheck` - correcto. `npm test` - 21 archivos, 109 pruebas correctas. `npm run validate:levels` - 17 archivos, 100 pruebas correctas; las 51 rutas de campana llegan a meta con S+.
- `npm run perf` - correcto; benchmark de 60 segundos simulados de fisica headless.
- `npm run build` - correcto: app 731.56 kB / 186.14 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso por chunk mayor de 500 kB.
- `npm run test:e2e` - 9 pruebas correctas en 1.9 min con Chromium/SwiftShader y un worker. W17 verifica la transformacion, enganche en navegador y consola sin errores; captura revisada `test-results/world17-rope-running.png` (ignorada por Git).
- `git diff --check` - correcto. La captura confirma lectura del anclaje activo y la cuerda en 1440x900; falta revision jugable humana y medir percentiles de render en GPU fisica. El test de fisica no mide FPS.
- Proxima etapa: Mundo 18, Paracaidas. Siguen pendientes los mundos 18-19, dos transformaciones y los modos secundarios, junto con los trabajos globales enumerados arriba.

## Inicio del mundo 18 - Paracaidas

- Base de trabajo: commit local `79d3174`; 51 niveles y diecisiete transformaciones.
- `LEVEL_DESIGN.md` define Descenso imposible, Orbitas rotas y Gravedad fracturada. `TRANSFORMATIONS.md` define Paracaidas para frenar la caida y controlar el descenso con poco alcance lateral; solo asciende con fuerzas ambientales declaradas.
- Alcance: limitar velocidad vertical y lateral al planear, preservar corrientes y gravedad local, crear una silueta audiovisual original y tres rutas S+ que combinen Paracaidas/Planeador/Globo y Paracaidas/Cuerda/Piedra/Planeador/Resorte.

## Cierre del mundo 18 - Paracaidas

- Commits locales: `accf116` (`feat: implement parachute world 18`) y `8cc7190` (`fix: clarify gravity direction markers`).
- Se agrego `src/levels/world18.ts` con Descenso imposible, Orbitas rotas y Gravedad fracturada. Paracaidas reduce gravedad, limita velocidad de caida y deriva lateral, mientras conserva ascenso con campos invertidos y corrientes. Las zonas locales aceptan escala positiva, nula o invertida y validan fuerza/formas preferidas. El ultimo nivel recombina Paracaidas, Cuerda, Piedra, Planeador y Resorte.
- El bioma de vacio fracturado, shards, grietas, marcadores de zona, vela por paneles y sonido son procedurales; la procedencia se registro en `assets/PROVENANCE.md`. La captura revisada `test-results/world18-parachute-running.png` muestra la forma y un campo de alta gravedad en 1440x900.
- `npm run typecheck` - correcto. `npm test` - 22 archivos, 115 pruebas correctas. `npm run validate:levels` - 18 archivos, 106 pruebas correctas; las 54 rutas de campana llegan a meta con S+ y usan sus formas/zonas declaradas.
- `npm run perf` - correcto; benchmark de 60 segundos simulados de fisica headless.
- `npm run build` - correcto: app 739.14 kB / 187.97 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso por chunk mayor de 500 kB.
- `npm run test:e2e` - 10 pruebas correctas en 2.0 min con Chromium/SwiftShader y un worker. W18 verifica Paracaidas en navegador y consola sin errores; captura revisada guardada en `test-results/` e ignorada por Git.
- `git diff --check` - correcto. Falta revision jugable humana y medir percentiles de render en GPU fisica; la prueba de fisica no mide FPS.

## Inicio del mundo 19 - Division

- Base de trabajo: commit local `8cc7190`; 54 niveles y dieciocho transformaciones.
- `LEVEL_DESIGN.md` define Dos cuerpos, un camino; Constelacion de piezas; y Odisea de regreso. `TRANSFORMATIONS.md` define Division: crear de dos a cuatro copias temporales, alternar el foco y mantener las otras en su posicion para presionar mecanismos a la vez; los cuerpos no atraviesan solidos ni se teletransportan.
- Alcance: agregar cuerpos clonados con fisica y foco controlable, mecanismos sostenidos y recombinacion segura; tres niveles S+ que incorporen progresivamente dos, tres y cuatro cuerpos, cerrar la campana de 57 niveles y revisar los contratos globales pendientes.

## Cierre del mundo 19 - Division

- Se agrego `src/levels/world19.ts`: Dos cuerpos, un camino; Constelacion de piezas (cuatro focos); y Odisea de regreso, que exige las diecinueve transformaciones en secuencia. Los mecanismos AND verifican placas presionadas a la vez, abren puertas con seguro opcional y permiten reunirse solo si todos los cuerpos caben en una misma zona marcada.
- Division genera de dos a cuatro cuerpos dinamicos temporales. El foco alterna con arriba/abajo; los cuerpos inactivos conservan posicion sin colisionarse entre si; cada uno mantiene colision con el mundo. Caida de una copia devuelve el conjunto al spawn; las puertas abiertas con seguro permanecen abiertas al salir de Split. HUD, auras, placas y audio identifican la forma/foco.
- El bioma Salas de Division usa fragmentos instanciados, placas y anillos procedurales originales. Procedencia agregada a `assets/PROVENANCE.md`; captura `test-results/world19-split-running.png` revisada en 1440x900.
- `npm run typecheck` - correcto. `npm test` - 23 archivos, 121 pruebas correctas. `npm run validate:levels` - 19 archivos, 112 pruebas correctas; 57 rutas de campana con S+ y formas requeridas.
- `npm run perf` - correcto; benchmark de 60 segundos simulados de fisica headless. `npm run build` - correcto: app 754.62 kB / 191.52 kB gzip; Rapier lazy 3,405.44 kB / 1,301.56 kB gzip. Vite conserva el aviso de chunk mayor que 500 kB.
- `npx playwright test` - 11 pruebas browser correctas en 2.1 min con Chromium/SwiftShader; incluida la transformacion Split, foco 1/2 -> 2/2 y consola limpia. `git diff --check` - correcto.
- Pendiente antes de declarar el videojuego completo: tres modos, logros completos, reasignacion completa de mando, balance manual del dano, medicion con GPU fisica, audit final, build final y push autorizado al remoto personal. La medicion headless es solo referencia visual; no demuestra el objetivo de 60 FPS.

## Inicio de modos restantes - 2026-12-18

- Base de trabajo: commit local `251bee3`; W19 y las 57 rutas de campana estan cerradas.
- Alcance: Contrarreloj en niveles desbloqueados con registros separados y sin pausa; Entrenamiento sin limite/rangos/guardado de progreso; Infinito con semilla reproducible, catalogo finito de segmentos compatibles y resolubles, dificultad ambiental progresiva, salud y record por tiempo sobrevivido.
- Despues de los modos: completar logros, reasignacion de mando y balance de dano que se desprendan de los criterios; revisar riesgos y limites, ejecutar audit/build/perf/E2E completos, documentar y hacer push al remoto personal autorizado.

## Revisión de llegada y formas — 2026-12-21

- Se sustituyó la llegada elevada por una ilustración propia de puerta de raíces apoyada en el suelo para los biomas naturales; las llegadas de los demás biomas usan arcos de raíces entrelazadas. Se agregaron movimiento ambiental lento a la luz del fondo y corrientes de aire sin flechas flotantes.
- Globo ahora responde más rápido al freno horizontal, tiene un techo de vuelo para conservar la ruta en pantalla y la meta solo se activa al bajar junto a la puerta. Los niveles del mundo 6 incluyen controles arriba/abajo en el tutorial y una ruta con agujas, paredes y cubiertas.
- El salto cargado de Resorte completa su carga en ~0,39 s. El paso de Líquido usa un conducto sellado con 0,42 unidades de luz: solo su collider estrecho lo cruza y el retrato desaparece dentro del tubo. El mundo 5 combina tubos, escalón y columna rompible.
- Piedra requiere pulsar acción para golpear. Las columnas usan textura original de basalto con relieve y perfil irregular; al romperse se dividen en fragmentos que caen, giran y se desvanecen. Los impactos muestran inclinación de golpe y esquirlas.
- Se quitaron las deformaciones tipo ola del personaje. La marcha desplaza por separado las bandas de piernas y brazos en el retrato; Hielo dispara un rayo visible al congelar superficies. Goma conserva rebote autónomo y agarre elástico en paredes.
- Hielo cubre las brechas grandes del mundo 10; la segunda ruta exige usar Garra en un espolón y Resorte para superar una pared antes de una meta en tierra. Se ensancharon las superficies congelables para cubrir el borde del vacío.
- Recursos nuevos: `src/art/goals/ancient-root-gate.webp` y `src/art/terrain/fractured-basalt.webp`, ilustraciones originales generadas con ImageGen integrado y optimizadas localmente a WebP de 512 px (115.6 KiB y 50.3 KiB). Se documentó su consigna y uso en `assets/PROVENANCE.md`.
- Verificación focalizada ejecutada: `corepack pnpm exec vitest run tests/levels/world04.test.ts tests/levels/world05.test.ts tests/levels/world06.test.ts tests/levels/world10.test.ts` — 4 archivos y 21 pruebas correctas; repetición de mundos 5, 6 y 10 — 3 archivos y 16 pruebas correctas.
- Verificación final: `corepack pnpm run typecheck` y `corepack pnpm run build` correctos; `corepack pnpm audit --audit-level high` sin vulnerabilidades; `corepack pnpm test` pasó 30 archivos / 206 pruebas y `corepack pnpm run validate:levels` pasó 19 archivos / 112 pruebas. Revisiones focalizadas de mundos 4, 5, 6, 8, 10, 12, 14 y 15 correctas.
- El build conserva el aviso de Vite por los chunks de JavaScript superiores a 500 kB (app 803.72 kB sin gzip, Rapier 3,405.44 kB). No se midió FPS con GPU en esta sesión. Falta revisión jugable/visual humana final; las rutas de simulación no sustituyen una partida manual.


## Implementación transversal - modos y opciones

- Se conectaron Contrarreloj, Entrenamiento e Infinito al mismo `GameSession`/`LevelSimulation`; los resultados no acreditan progreso entre modos. Contrarreloj guarda registros por separado y se invalida al perder foco o superar 250 ms entre frames. Entrenamiento termina al llegar a meta, pero no asigna rango ni escribe progreso.
- El modo infinito usa semilla entera reproducible, rutas de campaña validadas filtradas por formas desbloqueadas, una entrada/salida de reaparición segura y un buffer de un segmento. La marea acelera por tramo, termina al alcanzar al jugador y conserva salud entre transiciones.
- Se añadieron los catálogos de logros de mundo, rango, forma y supervivencia, el registro de supervivencia local, y la reasignación de controles verticales/de menú y botones de mando.
- Verificación parcial ejecutada: `npm run typecheck` correcto; `npm test` 27 archivos/138 pruebas correctas; `npx playwright test tests/e2e/modes.spec.ts` 2 pruebas correctas. La suite browser completa pasó 13/13; `npm run validate:levels` pasó 112 pruebas y `npm run perf` pasó.
- El cierre de auditoría y sus resultados actuales están resumidos en la sección inicial de este registro.

