# Morph Odyssey — Game Design Document v1.0

## 1. Visión
Plataformas de precisión y acertijos contrarreloj sin enemigos: la herramienta del jugador es Morphling, una gelatina viviente verde con extremidades elásticas. Gráficos 3D, desplazamiento lateral por un plano 2D, recorridos lineales con secciones verticales. Fácil de aprender, difícil de dominar; apto para niños, familias, casuales y speedrunners. Tono divertido, frenético y desafiante, estética de plastilina/gelatina oscura y fantástica.

Proyecto personal gratuito de desarrollar (presupuesto cero). Ejecutar únicamente en PC durante desarrollo; publicación se decidirá posteriormente. Sin monetización, cuentas ni backend.

## 2. Historia
Morphling es una forma de vida natural alienígena, separada de su hogar. Introducción breve original que muestre cómo queda varado, sin narración extensa ni combate. Explora 19 biomas de un planeta desconocido y recupera/descubre formas para llegar a casa. El último recorrido usa las 19 de manera progresiva; final muestra a Morphling regresar a casa y desbloquea pantalla de campaña completada. Sin jefes, enemigos o antagonistas activos.

## 3. Bucle
Seleccionar mundo/nivel desde menú tradicional → tutorial integrado cuando toca → cuenta 3,2,1 → recorrer, identificar obstáculo, elegir forma con dos botones, resolver y avanzar → meta antes de límite → tiempo, rango, récord y logros → reintentar o siguiente.
Aprendizaje por descubrimiento, señalización del entorno y tutoriales breves; pistas opcionales luego de varios intentos (propuesta inicial: ofrecer tras 3 derrotas, no mostrar automáticamente). Cada obstáculo obligatorio tiene una solución de diseño; optimización del recorrido y ejecución permiten mejorar tiempo sin exigir exploits. No penalizar por transformaciones, muertes pasadas, coleccionables o puntuación paralela. La rejugabilidad viene de dominio y récords.

## 4. Personaje y transformaciones
Forma natural se desliza por el suelo y puede dar un salto corto desde apoyo. Las repisas altas requieren Resorte. Mantiene ojos y color verde en todas las formas, con texturas, siluetas, animaciones elásticas y vocalizaciones propias. Hay 19 formas en orden fijo. Cada mundo desbloquea una al entrar en su primer nivel. Solo una forma está activa. División crea copias temporales de la misma forma. Ver TRANSFORMATIONS.md.
Cada nivel declara únicamente formas necesarias y natural disponible. Cambiar con anterior/siguiente; pulsación simultánea vuelve a natural. La forma se conserva al soltar teclas. Animación objetivo 100–250ms, no cancelable, movimiento sigue con propiedades anteriores y conserva parte del impulso al aplicar nuevas físicas. Puede cambiar en aire; no ampliar collider si invade sólidos. Recarga individual empieza al abandonar forma; intento no disponible mantiene forma actual, feedback. Algunas acciones son ambientales automáticas y otras requieren acción. Todas poseen ventaja y desventaja física natural.

## 5. Controles
PC teclado y gamepad. Reasignación completa, presets:
- A/D, espacio, Q/E; flechas, espacio, Z/X; WASD, Q/E.
- Espacio ejecuta la acción contextual de la forma activa. Natural salta al pulsar y Resorte salta al soltar con altura variable según la carga. W/S y arriba/abajo controlan la dirección vertical en las formas que la admiten, R reinicia y Esc abre el menú. Mando con stick/cruceta, LB/RB para forma, A para acción y menú para pausa. Todas las acciones se pueden reasignar. Una ventana breve detecta la pulsación simultánea de ambos botones de transformación.
- Ajustes de sensibilidad, zona muerta, vibración opcional y detección automática de último input. Control de habilidad en aire cuando corresponda.
- Cámara acompaña personaje con encuadre ajustado a situación; sin requisito de movimiento automático.

## 6. Dificultad, daño y cronómetro
Una curva progresiva sin selector de dificultad. Cada mundo: aprendizaje, dominio, desafío final. Primeros 9 niveles seguros: bloqueos, errores y caída recuperable sin daño; no colocar peligros mortales. Desde nivel 10, barra de salud y peligros ambientales graduados, sin que sean núcleo. Salud solo se restaura al reiniciar/comenzar nivel. Propuesta configurable: 100 HP, daños por contacto/intervalo definidos por peligro, breve inmunidad para evitar daño por frame; ninguna muerte por simple cambio inválido. Caídas en 1–9 usan retorno seguro y pérdida de tiempo, no checkpoints de reanudación tras muerte. Cero salud reinicia inmediatamente nivel y cuenta. No checkpoint que preserve progreso tras morir.
Cronómetro inicia después de 3 segundos sin consumo; límite fijo definido por nivel a partir de pruebas de ruta. Cronómetro integrado visualmente al mundo, legible en todo momento mediante HUD diegético o indicador anclado a cámara; no depender de posición actual del decorado. Tiempo agotado muestra derrota con reintento. Pausa para campaña/no competitivo y práctica; contrarreloj competitiva local no pausa, menú o pérdida de foco no detienen cronómetro (puede invalidarse intento por interrupción). Usar tiempo real de simulación/monótono correctamente, sin ventaja al bajar FPS.

## 7. Obstáculos
18 categorías: pinchos/cortes; lava/fuego; agua profunda; prensas; ventiladores/corrientes; plataformas móviles; tuberías/rejillas; láseres; superficies frágiles; campos magnéticos; circuitos eléctricos; hielo/superficies resbaladizas; corrosivos; puertas temporizadas; paredes avanzando; gravedad alterada; engranajes/sierras; interruptores/mecanismos.
Patrones fijos, activados por proximidad o semialeatorios según obstáculo; las rutas deben seguir siendo realizables. Advertencia por entorno, animación previa, sonidos y señal visual. Evitar daño antes de nivel 10, espinas decorativas no deben confundirse con peligros. Desafíos: obstáculos aislados, secuencias rápidas, acertijos, derrumbes y escapes ambientales sin enemigos.

## 8. Progresión y niveles
19 mundos, 3 niveles cada uno, 57 en total. Completar los tres desbloquea siguiente mundo. Menú tradicional con mundos bloqueados, estado de nivel, rango y récord. Ver LEVEL_DESIGN.md para biomas, orden y propuestas individuales. Diseño de niveles en archivos declarativos, sin modo edición ni herramienta visual. Codex genera y valida propuestas; ajustes por pruebas. Campaña de duración variada; finales de mundo alternan recorridos exigentes y largos, sin jefe. Reutilizar formas anteriores en combinaciones secuenciales.

## 9. Cuatro modos
- Campaña: desbloqueo progresivo y cronómetro de cada nivel; pausa permitida.
- Contrarreloj: repetir niveles ya desbloqueados, reglas y tiempo igual que campaña; sin pausa competitiva; guardar récord validado por separado y/o mostrar mejor de ambos con origen explícito. Sin online.
- Entrenamiento libre: practicar niveles y formas desbloqueadas sin límite de tiempo; pausa y reset permitidos, no acredita progreso/rangos/récord. Se permite resetear libremente.
- Supervivencia ambiental infinita: combinar segmentos predefinidos validados, selección procedural reproducible con semilla y progresión de velocidad/dificultad; avanzar automáticamente mediante amenaza ambiental o cámara, sin enemigos. Usar formas desbloqueadas que exige el segmento, recargas viables y transición segura. Propuesta: puntuar por tiempo sobrevivido (no distancia ni combos), conservar récord local; salud/amenaza causan fin. No desbloquear campaña por modo infinito.

## 10. Rangos y logros
Seis umbrales por nivel, medidos en segundos o ms: tS+ <= tS <= tA <= tB <= tC <= tD = límite. Si finaliza antes o igual al límite, asignar mejor rango cuyo umbral satisface; en empate exacto se concede el rango superior. Guardar mejor tiempo, mejor rango derivado y fecha opcional; no premiar daño, número de cambios o tutoriales omitidos.
Logros locales y trofeos por completar mundo/campaña, dominar rangos y récords, sin moneda, cosméticos obligatorios ni recompensas que alteren física. Propuesta catálogo: primer regreso, aprendiz de cada mundo, S+ inicial, todos los niveles con S/S+, maestría de cada forma por objetivo verificable, supervivencia por tiempo; evitar grind obligatorio.

## 11. UI y accesibilidad
Menú minimalista con Morphling animado, Jugar (campaña/contrarreloj/entrenamiento/infinito), opciones, logros. HUD: tiempo restante integrado, salud (ocultable/visible sin daño en 1–9 según implementación clara), actual/anterior/siguiente, recargas, avance. Indicadores no depender exclusivamente de color; mantener texto legible, focos de teclado/mando y feedback.
Victoria: tiempo, rango, récord anterior/actual, logros, reintentar/continuar. Derrota: causa/tiempo, reintentar/menú. Pistas breves integradas; evitar mensajes durante secuencias rápidas. Ajuste independiente de volumen y reducción de movimiento de cámara; vibración configurable. No destellos agresivos. Localización inicial español; se recomienda separar cadenas para futuro.
