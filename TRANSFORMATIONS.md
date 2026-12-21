# Registro de formas — especificación funcional

Cada forma tiene ID estable, geometría visual original (verde con material distinto), collider físico, velocidad/aceleración, masa, gravedad, fricción, restitución, impulso, habilidad, cooldown y requisitos ambientales. Valores de balance son hipótesis iniciales, se ajustan con pruebas. Nunca cambiar simultáneamente dos formas. Configurar por datos; habilidad activa solo mientras la forma esté aplicada. Mantener controles coherentes.

| Mundo | ID | Forma | Habilidad y entrada | Limitación | Recarga propuesta inicial |
|---|---|---|---|---|---:|
| 0 | normal | Natural | Deslizamiento rápido y salto corto al pulsar acción desde apoyo | Las repisas altas requieren Resorte | 0 |
| 1 | spring | Resorte | Tocar para un salto rápido o mantener para comprimir y soltar con mayor altura; indicador de carga | Requiere apoyo, control aéreo reducido | 0.35 s |
| 2 | mini | Miniatura | Reducir collider/masa para agujeros diminutos | Menor velocidad; no logra empujar mecanismos pesados | 0.25 s |
| 3 | sheet | Lámina | Aplanarse; orientar según rendija/superficie compatible | Limitada en giros fuera de ranura; poca fuerza | 0.3 s |
| 4 | stone | Piedra | Masa elevada, caída rompe material marcado, resistencia a impactos definidos | Lenta; no flota, difícil acelerar | 0.5 s |
| 5 | liquid | Líquido | Flujo por gravedad y pendientes, entrar tuberías/rejillas compatibles | Control lateral reducido; no escala pendiente pronunciada sin flujo | 0.4 s |
| 6 | balloon | Globo | Ascenso natural, desplazamiento lateral limitado | Sensible a corrientes y pinchos | 0.5 s |
| 7 | grip | Garra | Acción sobre pared/techo compatible; dirigir movimiento por superficie; desactivar/liberar con acción | No se adhiere a cualquier material; lento | 0.35 s |
| 8 | rubber | Goma | Rebote automático en superficies, conserva impulso según restitución | Difícil frenar y mantener posición | 0.4 s |
| 9 | ball | Bola | Rodar rápido por suelo y pendientes | Inercia alta, control decrece a gran velocidad | 0.4 s |
| 10 | ice | Hielo | Congelar superficies húmedas compatibles; poca fricción | Vulnerable al calor, difícil frenado | 0.5 s |
| 11 | fire | Fuego | Derretir hielo y activar sensores térmicos; resistir calor | Vulnerable al agua | 0.5 s |
| 12 | glider | Planeador | Descenso lento y avance horizontal, corrientes ascendentes aprovechables | No asciende sin corriente; necesita espacio lateral | 0.45 s |
| 13 | magnet | Imán | Acción alterna atracción/repulsión respecto a metales marcados | Campos pueden arrastrar fuera de ruta; no actúa sobre no metálicos | 0.5 s |
| 14 | spark | Electricidad | Entrar terminal compatible y recorrer grafo de circuitos; elegir bifurcación direccional si existe | Fuera de circuito movilidad limitada; no atraviesa cualquier metal | 0.5 s |
| 15 | giant | Gigante | Masa/tamaño/fuerza elevada; empujar, bloquear y pulsar mecanismos grandes | Lento, no cabe en espacios estrechos | 0.65 s |
| 16 | gas | Gas | Dispersión y paso por material poroso marcado | Corrientes pueden desplazarlo; no atraviesa sólidos ordinarios | 0.5 s |
| 17 | rope | Cuerda | Acción hacia anclaje compatible visible, estiramiento/balanceo; soltar acción o nueva acción libera | Alcance limitado; necesita puntos de anclaje | 0.4 s |
| 18 | parachute | Paracaídas | Frena descenso vertical con control fino | Poco alcance lateral, ascenso solo por condiciones del entorno si permitido | 0.4 s |
| 19 | split | División | Crear 2–4 cuerpos temporales según puzzle; alternar foco; mantener otros en posición para botones/mover objetos simultáneamente | Cada cuerpo limitado; no teleportar ni atravesar sólidos; requiere recombinar | 0.6 s |

## Contratos y casos especiales
- Actualizar collider solo al aplicar cambio tras animación de 100–250ms; usar anclaje de pies o centro adaptado al contexto y consultar solapamiento antes de iniciar y antes de completar. Si falla, conservar estado anterior, no consumir recarga, feedback. Evitar atravesar paredes por reducción instantánea.
- Cambios permitidos en aire si nivel, recarga, espacio y estado lo permiten; física anterior durante transición y nueva al terminar. Conservar parte del impulso y limitar velocidades por forma; no reiniciar gratuitamente. No cancelar transición ni apilar colas infinitas; propuesta: ignorar entradas durante animación con señal.
- El ciclo representa [normal, formas del nivel ordenadas como desbloqueo]; no saltar forma en cooldown ni cambiar selección efectiva si falla. Chord vuelve a normal, salvo espacio imposible; conservar forma con aviso. Chord debe generar solo una orden al detectar ambos botones.
- Tubos/circuitos/poros son entidades semánticas, no simples texturas; simular paso restringido y salida segura. Si cambio legal en un conducto, debe existir espacio explícito; prevenir softlocks mediante reset.
- Lámina orienta por eje/tangente según paso; comprobar collider rotado/volumen. Líquido y gas usan representación visual deformable, no es obligatorio resolver fluidos volumétricos reales.
- División: acción contextual crea copias en espacio válido; botón contextual de alternar foco (propuesta: acción breve según zona, dirección/selector; configurar una entrada independiente si hace falta), copias inactivas quedan estables dentro de reglas físicas y mecanismos. Mover simultáneamente mediante acciones retenidas/objetos de presión, no permitir control automático que resuelva puzzle. Solo se permite recombinar/cambiar cuando cuerpos están en zona de reunión compatible y sin pérdida de copias; no crear copias permanentes ni ganar alcance por teletransporte. Si falta una, reinicio accesible. Cantidad exacta y zona definidas por nivel. Es la forma de puzzles de botones y trabajo conjunto, no combate.
- Health y daño por matrices de inmunidad específicas, no invulnerabilidad universal. Primeros nueve niveles sin daño; todas las formas siguen teniendo tradeoffs no lesivos.
- Parámetros de ejemplo no son compromisos del usuario: Codex medirá recorridos y ajustará recargas, velocidades y dimensiones manteniendo capacidades.

## Ajustes de recorrido - 2026-12-21

- Piedra destruye las columnas de ruinas al contacto. Son obstaculos solidos antes del impacto y se desploman durante 0.36 s al romperse.
- Liquido tiene un perfil bajo distinto de Miniatura. Los tubos tienen 0.42 unidades libres; la altura de Liquid es 0.36 y la de Miniatura 0.49. El tubo se dibuja como un conducto enmarcado y conserva paredes y dintel en la colision.
- Globo sube de forma pasiva, pero los huecos del mundo 6 interrumpen el suelo por sectores. El jugador elige cambiar antes de cada tramo y volver a Natural para aterrizar.
- Garra se adhiere sola en superficies compatibles y permite subir/bajar con el movimiento vertical. La accion de salto desconecta el agarre.
- Goma rebota sola cada vez que aterriza. La direccion horizontal se conserva y se inicia con un impulso corto, asi que el recorrido exige elegir apoyos y controlar el avance.
