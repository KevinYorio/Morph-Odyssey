# Procedencia de recursos

## Arte generado el 21 de diciembre de 2026

Se utilizó ImageGen integrado para producir ilustraciones originales de Morph Odyssey, con la ilustración de Natural como única referencia visual para Resorte. Los PNG de origen se recortaron y codificaron a WebP conservando el alfa de los personajes. Los archivos finales se distribuyen en `src/art/` y el juego los carga desde el mismo servidor local. El generador solo interviene en la producción de arte. [Condiciones de uso de OpenAI](https://openai.com/policies/terms-of-use/#content)

| Archivos `src/art/*.webp` | Consigna de ImageGen |
|---|---|
| forest | Bosque bioluminiscente oscuro con raíces gigantes, hongos turquesa, niebla y cascadas, claros luminosos a la derecha y sombra a la izquierda para la portada. Arte lateral 2.5D, superficies de arcilla, ningún personaje ni texto. |
| morphling | Criatura original verde jade de gel translúcido y arcilla. Cresta curva, cuatro extremidades elásticas, dos ojos expresivos y microburbujas. Vista tres cuartos hacia la derecha, figura entera aislada sobre alfa, sin suelo ni tipografía. |
| spring | Conservar la cresta, los ojos y el material de Natural. Cambiar la parte inferior por un resorte grueso de tres vueltas, jade oscuro y filos ámbar. Figura aislada entera, sin suelo ni texto. |
| crystals, ruins, city, volcano, ocean, space | Atlas lateral de seis celdas de paisaje. Cristales azules en cueva, ruinas doradas, ciudad industrial nocturna, cañones de lava, arcos bajo el océano y anillos suspendidos en un mar de estrellas. Pintura de ambiente con profundidad y siluetas claras, sin texto. |
| marsh, highlands, jungle, dunes, interior, core | Atlas lateral de seis celdas. Manglares inundados, picos entre nubes, selva de helechos gigantes, dunas al atardecer, túnel orgánico malva sin gore y galería mineral porosa con luz ámbar. Sin texto. |
| spores, glacier, storm, magnetic, laboratory, rift | Atlas lateral de seis celdas. Cueva de hongos amatista, glaciar alpino, cielo de tormenta, mina de monolitos magnéticos, laboratorio de piedra pálida y vidrio, islas de pizarra en una falla gravitatoria. Sin texto. |
| bark, moss, basalt, alloy | Atlas de cuatro texturas de superficie con luz neutra, sin siluetas ni texto. Corteza ondulada con liquen, musgo verde azulado, basalto laminado y metal oscuro cepillado. |
| forms/mini, forms/sheet, forms/stone, forms/liquid, forms/balloon, forms/grip, forms/rubber, forms/ball, forms/ice | Atlas de nueve formas de Morphling con los mismos ojos ámbar y cuerpo de jade. Se diseñaron siluetas diferenciadas para criatura pequeña, hoja rasante, roca de malaquita, gota, globo, garras, goma, esfera y cristal. |
| forms/fire, forms/glider, forms/magnet, forms/spark, forms/giant, forms/gas, forms/rope, forms/parachute, forms/split | Atlas de nueve formas de Morphling con jade como color de cuerpo. Llama verdosa, aletas, imán con polos, cresta eléctrica, gigante de brazos amplios, nube gaseosa, brazo cuerda, dosel plegado y doble cresta. |
| terrain/root, terrain/cap, terrain/crystal, terrain/stone, terrain/metal, terrain/membrane | Atlas lateral de obstáculos ilustrados sobre alfa. Tocón con raíces y helechos, seta bioluminiscente, afloramiento mineral, ruina de piedra con musgo, soporte de metal con tuberías y membrana alienígena. Coronación legible para distinguir la superficie de apoyo. |
| `src/art/goals/ancient-root-gate.webp` | Ilustración original de una puerta de raíces y madera antigua, ancha y asentada sobre el suelo, con abertura central natural, musgo y luz de pantano. Se exportó a WebP con alfa y 512 px de ancho para usar como llegada en los biomas de naturaleza. |
| `src/art/terrain/fractured-basalt.webp` | Textura de basalto fracturado vista de frente, con grietas, capas y rugosidad mineral para columnas rompibles. Se exportó a WebP de 512 px y se usa como color y mapa de relieve; los trozos heredan la textura al desmoronarse. |

Las ilustraciones de fondo y de personaje son recursos raster. Las plataformas, mecanismos, transformaciones restantes y efectos de profundidad son mallas, materiales y animaciones de Three.js creados para el juego. Los obstáculos conservan sus marcadores legibles de agarre, rebote, peligro y movimiento.

## Audio e interfaz

- Las veinte grabaciones estéreo de `src/audio/music/` contienen composición y arreglos originales. `scripts/render-score.mjs` genera MIDI de 16 compases con capas instrumentales, posiciones estéreo y percusión por bioma. Se renderizó con FluidSynth 2.6.4 y el banco instrumental GeneralUser GS 2.0.3 de S. Christian Collins, revisión `684543d5e5efaef08d02be50dcda8d552478fa60`. Su licencia permite usar los instrumentos en grabaciones propias. El proyecto distribuye las mezclas Opus y el código de composición. [Licencia de GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS/blob/684543d5e5efaef08d02be50dcda8d552478fa60/documentation/LICENSE.txt)
- `src/audio/audio.ts` contiene efectos de síntesis y la voz de Morphling. `src/audio/score.ts` carga y reproduce una grabación local a la vez.
- HTML y CSS propios para portada, mapa, HUD, resultados y opciones. Las fuentes son del sistema y se cargan localmente.

## Dependencias

Las dependencias conservan sus licencias propias. Consultar los archivos incluidos en los paquetes y el ADR `docs/adr/0001-stack.md`.
