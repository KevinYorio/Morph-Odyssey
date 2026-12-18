# Procedencia de recursos

## Recursos de juego

No se incorporan modelos, ilustraciones, texturas, música, muestras de audio ni fuentes descargadas de terceros. Los meshes, materiales, texturas de ruido, partículas, efectos y música se sintetizan/generan localmente desde código original del proyecto. No se utiliza IA ni servicio remoto para producir archivos de juego.

| Recurso | Procedimiento | Licencia/origen |
|---|---|---|
| Morphling, ojos, extremidades, texturas procedurales por forma y efectos | Geometría Three.js, texturas speckle locales y deformación/material implementados en `src/render/` | Original del proyecto; sin terceros |
| Entorno del Bosque Bio | Geometría procedural de plataformas, raíces y flora implementada en `src/render/` | Original del proyecto; sin terceros |
| Biomas volcán y tormenta, hielo derretible y forma Planeador | Mallas y silueta alada Three.js, nubes instanciadas, lluvia y rayos geométricos generados por semilla en `src/render/` | Original del proyecto; sin terceros |
| Bioma de zona magnética, campos polares y forma Imán | Anillos, placas metálicas, marcas de polaridad, halo y silueta procedural en `src/render/`; materiales y fuerza definidos por nivel | Original del proyecto; sin terceros |
| Laboratorio de la Aurora, circuitos y Electricidad | Paneles y rieles instanciados, nodos/terminales geométricos, aristas emissivas, aura de arcos y tonos Web Audio sintetizados localmente en `src/render/` y `src/audio/` | Original del proyecto; sin terceros |
| Cámara orgánica, placas de presión, masas celulares y Gigante | Cavidad de geometría low-poly, tejidos, lumens, mecanismos y silueta/textura con audio sintetizado desde código local en `src/render/` y `src/audio/` | Original del proyecto; sin terceros |
| Galería Porosa, filtros minerales, forma Gas y respiraderos | Mallas instanciadas de roca, rejillas perforadas, nube particulada translúcida, corrientes y tonos Web Audio generados con semilla desde código local en `src/render/` y `src/audio/` | Original del proyecto; sin terceros |
| Música, efectos y vocalización | Síntesis offline en Web Audio implementada en `src/audio/` | Original del proyecto; sin samples |
| Interfaz | HTML/CSS original en `index.html` y `src/style.css` | Original del proyecto |

| Fosa de Anclajes, cavernas sumergidas y forma Cuerda | Anclajes de aro y gancho, línea de tensión, rocas, capas de agua y partículas de caverna generadas por geometría y semilla desde `src/render/`; balanceo y audio sintetizados localmente en `src/simulation/` y `src/audio/` | Original del proyecto; sin terceros |
| Vacío Fracturado, campos gravitatorios y forma Paracaídas | Fragmentos cristalinos, polvo estelar, grietas luminosas, zonas de gravedad vectorial marcadas y una vela de paneles geométricos multicolor creados desde `src/render/`; descenso y tonos sintetizados localmente desde `src/simulation/` y `src/audio/` | Original del proyecto; sin terceros |

Las fuentes remotas no son necesarias para jugar; la interfaz declara fuentes de sistema como fallback.

| Salas de División, focos clonados y forma División | Fragmentos suspendidos instanciados, anillos de reunión, placas y cuerpos Morphling duplicados mediante geometría compartida con auras propias; controles de foco, física y tono de fusión implementados en `src/render/`, `src/simulation/` y `src/audio/` | Original del proyecto; sin terceros |

| Marea de Supervivencia Infinita | Membrana y ondas geométricas actualizadas desde el estado de simulación; amenaza calculada por paso fijo en `src/render/scene.ts` y `src/simulation/levelSimulation.ts` | Original del proyecto; sin terceros |

## Dependencias de desarrollo y runtime

Consultar las licencias incluidas con cada paquete en `node_modules` y el ADR `docs/adr/0001-stack.md`. Las licencias de código se mantienen separadas de los recursos artísticos del juego.
