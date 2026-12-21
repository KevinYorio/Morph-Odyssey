# Morph Odyssey

## Estado jugable

La campaña contiene 19 mundos (57 niveles), 19 transformaciones y el estado Natural. Los cuatro modos comparten la simulación 2D fija y la presentación 3D procedural. Contrarreloj conserva récords separados y no permite pausa; Entrenamiento no tiene límite ni acredita progreso; Supervivencia Infinita genera tramos validados con semilla reproducible y una marea ambiental que acelera. El modo Infinito respeta las formas desbloqueadas y nunca avanza la campaña. El estado, las verificaciones y las limitaciones pendientes están en PROGRESS.md.

## Controles

- A/D o flechas: moverse; W/S: dirección vertical para las formas que la admiten.
- Espacio: mantener para cargar Resorte y soltar para saltar; con Imán, pulsar para cambiar el signo; con Cuerda, enganchar y soltar anclajes.
- Paracaídas: deriva lateralmente con control fino; las corrientes ascendentes y la gravedad invertida pueden elevarlo.
- Q/E: cambiar forma; pulsar ambas dentro de la ventana breve vuelve a Natural.
- Electricidad y División: arriba/abajo elige el ramal eléctrico o alterna el cuerpo enfocado.
- R: reiniciar. Escape: pausar en campaña y entrenamiento; Contrarreloj no permite pausa.
- El mando estándar usa stick/cruceta, A para acción, LB/RB para cambiar forma y Start para pausa. Todas las teclas y botones se pueden reasignar; Opciones también guarda zona muerta, sensibilidad y vibración opcional.

## Modos

- **Campaña:** 57 niveles con desbloqueo secuencial, tiempos y rangos D a S+.
- **Contrarreloj:** niveles ya desbloqueados, mismos límites que campaña y récord local separado. No pausa; perder el foco o sufrir una detención prolongada invalida el intento.
- **Entrenamiento:** niveles y formas desbloqueados, reloj ilimitado, pausa y reinicio; no guarda progreso, rango ni récord.
- **Supervivencia Infinita:** segmentos de campaña validados seleccionados con semilla reproducible, transición segura y dificultad ambiental progresiva. La puntuación depende del tiempo sobrevivido; el récord local guarda también la semilla y los tramos superados.

Videojuego web 2.5D original: puzzle-platformer contrarreloj con física 2D, presentación 3D y progreso local.

## Ejecutar

Requiere Node.js 24 o posterior. Tras instalar dependencias una vez:

```powershell
npm install
npm run dev
```

Abrir la URL local que imprime Vite (por defecto `http://127.0.0.1:5173`). La aplicación no usa backend, cuenta, API, CDN o conexión en tiempo de juego.

Con pnpm 12.30.1, fijado por el campo `packageManager`:

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm start
```

`pnpm start` y `pnpm run dev` inician el mismo servidor local. Si pnpm ya está instalado y respeta la versión fijada, también puedes omitir `corepack`.

## Comprobaciones disponibles

```powershell
npm test
npm run typecheck
npm run build
npm run validate:levels
npm run test:e2e
npm run perf
```

Para las pruebas browser, instalar Chromium localmente la primera vez:

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = '0'
npx playwright install chromium --only-shell
npm run test:e2e
```

En Windows, para habilitar el perfil D3D11 de hardware y sus pruebas de rendimiento de cuatro segundos/soak de un minuto:

```powershell
$env:MORPH_HARDWARE_GPU = '1'
corepack pnpm exec playwright test
```

El perfil predeterminado mantiene SwiftShader para pruebas reproducibles en máquinas sin GPU expuesta. Las métricas de Radeon de este equipo están en `docs/performance/hardware-2026-12-21.md`.

El progreso, decisiones del stack, procedencia y evidencia están en `PROGRESS.md`, `docs/adr/0001-stack.md` y `assets/PROVENANCE.md`.
