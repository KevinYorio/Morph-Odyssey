# Modos de juego

Los cuatro modos usan `GameSession` y `LevelSimulation`; el modo sólo cambia la regla de reloj, pausa y persistencia.

| Modo | Reloj | Pausa | Persistencia |
|---|---|---|---|
| Campaña | Límite fijo del nivel | Sí; congela simulación y reloj | Desbloqueos, mejor tiempo/rango, logros |
| Contrarreloj | Límite fijo del nivel | No; perder foco o un frame de más de 250 ms invalida | Récord separado, sólo para meta válida |
| Entrenamiento | Sin límite | Sí | No acredita nivel, rango ni récord |
| Supervivencia Infinita | Tiempo activo total, sin límite por tramo | Sí; congela marea y puntuación | Mejor tiempo, semilla, tramos y logros de supervivencia |

## Segmentos infinitos

`src/modes/endless.ts` selecciona niveles reales de campaña que ya cuentan con fixtures de ruta S+. El filtro exige que todas las formas disponibles para la plantilla estén desbloqueadas en la partida y que las formas que aparecen en la ruta prevista estén en el segmento. Si aún no hay formas desbloqueadas, se usa un corredor abierto de forma Natural. El catálogo infinito omite seis rutas de campaña con secuencias largas de espera o avance lento (`w07-l01`, `w07-l02`, `w08-l02`, `w09-l03`, `w12-l02`, `w13-l03`): no son resolubles de forma consistente contra la marea máxima en el arnés direccional. Siguen disponibles con sus reglas originales en Campaña, Contrarreloj y Entrenamiento. Los otros 51 tramos se comprueban con la marea a velocidad máxima.

La secuencia usa PRNG entero determinista por semilla e índice. La lista de plantillas elegibles se amplía cada dos segmentos siguiendo el orden de campaña; la semilla selecciona dentro de ese conjunto y una selección consecutiva no repite la plantilla anterior cuando existe alternativa. Cada segmento empieza en un puerto de suelo Natural con salida segura del mismo tipo. Al alcanzar la meta, se destruye la simulación anterior y se crea el siguiente tramo desde su punto de entrada; sólo se mantiene la salud para evitar curación entre tramos.

La marea comienza 28 unidades detrás del punto de entrada para las plantillas de campaña, o 18 unidades en el corredor inicial sin formas desbloqueadas. Avanza en cada paso fijo y sube su velocidad en 0,012 unidades/s por tramo hasta el tope de 1,75. Las 51 rutas incluidas en el catálogo se ejecutan contra esa velocidad máxima para confirmar que llegan a la meta. Si alcanza el cuerpo enfocado, termina la partida. El registro se calcula por tiempo activo sobrevivido, no por distancia ni combos. El buffer de simulación es de un tramo: al cambiar, se libera Rapier y se limpian los meshes del tramo previo.

Validación: tests comprueban determinismo, filtros de formas, compatibilidad de puertos, rutas guiadas representativas, progresión de dificultad, fin por captura y guardado separado. Esto no puede demostrar exhaustivamente una secuencia infinita; las plantillas posibles provienen de las 57 rutas validadas de campaña.
