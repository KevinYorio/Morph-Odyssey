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

Las ilustraciones de fondo y de personaje son recursos raster. Las plataformas, mecanismos, transformaciones restantes y efectos de profundidad son mallas, materiales y animaciones de Three.js creados para el juego. Los obstáculos conservan sus marcadores legibles de agarre, rebote, peligro y movimiento.

## Audio e interfaz

- Música y efectos de síntesis original producidos localmente por Web Audio. `src/audio/score.ts` define 19 arreglos de mundo y un tema de portada con motivos, voicings, timbres aditivos, percusión sintetizada y un espacio estéreo. `src/audio/audio.ts` contiene efectos y voz sintética. No se distribuyen muestras ajenas.
- HTML y CSS propios para portada, mapa, HUD, resultados y opciones. Las fuentes son del sistema y se cargan localmente.

## Dependencias

Las dependencias conservan sus licencias propias. Consultar los archivos incluidos en los paquetes y el ADR `docs/adr/0001-stack.md`.
