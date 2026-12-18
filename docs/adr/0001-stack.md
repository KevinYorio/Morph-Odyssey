# ADR 0001: Stack de juego web y simulación

- **Estado:** aceptado para el hito 0; reevaluable si las pruebas reales muestran un bloqueo.
- **Fecha:** 2026-12-18.

## Contexto

Morph Odyssey necesita gráficos 3D originales con colisiones estrictamente 2D, simulación que pueda avanzar sin GPU, controles web, contenido declarativo, pruebas automatizables y ejecución local sin conexión después de instalar las dependencias. El equipo disponible usa Windows y Node 24.19.0. El repositorio solo contenía el paquete de diseño.

## Opciones comparadas

| Opción | Ventajas | Costes para este juego |
|---|---|---|
| Three.js + simulador propio | Render 3D flexible; lógica sin dependencia de motor | Habría que mantener contactos, CCD, sensores, masa, fricción y resolución de penetraciones antes de contenido avanzado. Alto riesgo para plataformas rápidas y transformaciones. |
| Babylon.js + Havok | Motor integrado, GUI, cámaras, animación y render; WebGL y WebGPU | La física integrada está orientada a 3D y no reemplaza una simulación 2D; agrega conceptos/APIs que no se requieren para el render, mientras la UI accesible sigue conveniendo en HTML. |
| **Three.js + Rapier 2D + lógica/DOM propios** | Puente pequeño entre escena 3D y mundo XY; Rapier aporta colisiones, sensores y detección continua; la simulación se puede probar en Node sin crear renderer | Dos dependencias de ejecución; Rapier se carga como WASM asíncrono. Three.js actual requiere WebGL 2; se documentará esta condición para PC. |

## Decisión

Usar TypeScript estricto y módulos ESM. Vite sirve y empaqueta el proyecto. Three.js representa la profundidad, cámara, meshes, iluminación y partículas; el eje Z queda fuera del gameplay. `@dimforge/rapier2d-compat` implementa física 2D fija, con timestep de 1/120 s y eventos consultables; este paquete embebe el módulo WASM como base64 y permite inicializarlo explícitamente tanto en navegador como en Node. Los niveles se validan con el mismo motor en Node. HTML/CSS aloja menús/HUD por accesibilidad y control de foco. Web Audio produce música y efectos originales en tiempo de ejecución. Vitest cubre unidad/rutas y Playwright cubre navegador.

Al crear y validar el mundo 1 se comprobarán el puente cuerpo-mesh, plataformas, rebote elástico, sensores, tiempo/rangos, y el costo de cargar WASM. No se añadirán otros paquetes de render, físicas, audio, UI ni assets sin una necesidad medida.

## Versiones fijadas al iniciar

`three` 0.187.0 (MIT), `@dimforge/rapier2d-compat` 0.21.0 (Apache-2.0), Vite 8.4.4 (MIT), TypeScript 7.1.2 (Apache-2.0), Vitest 5.1.2 (MIT), `@types/three` 0.187.0 (MIT), `@types/node` 24.19.5 (MIT), `@playwright/test` 1.66.1 (Apache-2.0). `package-lock.json` fija el árbol transitivo. Node v24.19.0 satisface Vite y Vitest.

Los números provienen del registro npm consultado el 2026-12-18; no se da por sentada su vigencia futura. Licencias consultadas en los proyectos oficiales. Referencias: [Three.js WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer), [Babylon.js specs](https://www.babylonjs.com/specifications/), [Rapier JavaScript](https://rapier.rs/docs/user_guides/javascript/getting_started_js/), [Rapier CCD](https://www.rapier.rs/docs/user_guides/javascript/rigid_body_ccd/), [Vite compatibility](https://vite.dev/guide/), [Vitest requirements](https://vitest.dev/guide/), [Playwright browser install](https://playwright.dev/docs/browsers), [Three.js license](https://github.com/mrdoob/three.js/blob/dev/LICENSE), [Rapier license](https://github.com/dimforge/rapier/blob/master/LICENSE), [Playwright license](https://github.com/microsoft/playwright/blob/main/LICENSE).

## Consecuencias

- El proyecto no requiere red ni cuenta para jugar una vez instalado. Chromium solo se descarga para ejecutar pruebas de navegador.
- El caché npm se fija en `.npm-cache` y Playwright instalará navegadores herméticamente bajo `node_modules/playwright-core` para respetar el límite del repositorio.
- Los assets visuales y sonoros del juego se generan proceduralmente en el código. Procedencia registrada en `assets/PROVENANCE.md`; no se incorporan modelos, texturas, música o sonidos de terceros.
- No afirmar compatibilidad de GPU/rendimiento hasta una medición con el juego real. El entorno inspeccionado no expuso un browser en `PATH`.
