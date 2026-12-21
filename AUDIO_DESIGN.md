# Dirección sonora

Cada mundo tiene una grabación local Opus estéreo de dieciséis compases. Las frases compuestas para el proyecto están en `scripts/render-score.mjs`. El arreglo de Bosque Bio usa flauta, cuerdas y arpa. La ciudad combina bajo y sintetizadores con percusión electrónica, y la tormenta mezcla metales y ritmos quebrados. El render usa instrumentos muestreados de GeneralUser GS. Web Audio reproduce los bucles con fundidos, mientras el mezclador conserva música, efectos y voz de Morphling en canales de volumen independientes.
Música original: 19 pistas o bucles diferenciados, una pista fija por mundo, mezclando orquestal fantástica y electrónica futurista/frenética según bioma. Sin música de juegos existentes, sin samples sin licencia. Menú y victoria/derrota con motivos originales breves. No confundir pista fija con música dinámica; la urgencia puede comunicarse mediante efectos del cronómetro discretos.
- Bosques/pantano: texturas orgánicas, arpas/sintetizadores; cristales/glaciar: campanas suaves; ruinas: percusión y cuerdas; montañas/tormenta: aire y ritmo; ciudad/laboratorio/magnetismo: electrónica; desierto: percusión y ambiente; volcán/núcleo: graves tensos; interior orgánico: pulsos suaves; océano: pads; gravedad/espacio: atmósfera cósmica y motivo de regreso.
- Morphling: sonidos gelatinosos al deslizarse, vocalizaciones graciosas sin palabras, sonido reconocible por transformación; pistas de recarga, cambio inválido, carga/liberación de resorte, rebote, líquido, garra, imán, circuito, cuerda, división.
- Obstáculos: señales previas claras (prensa, láser, puerta, ventilador, derrumbe); jamás depender solo del sonido para advertir. Cuenta 3-2-1 con señales visuales y sonoras; alerta temporal no saturante.
- Mixer maestro/música/efectos/voz de criatura, volumen independiente, mute persistente. Propuesta: evitar clipping y picos severos, limitar instancias simultáneas, espacializar solo si ayuda. Iniciar tras interacción de usuario, pausar música o bajar según modo; si audio falla, juego sigue.
- Preferencia IA original sin gasto; si no hay generador gratuito integrado, sintetizar música procedural original offline (instrumentos simples, composición propia), crear efectos con síntesis DSP, exportar o generar localmente. No usar obras protegidas, clonación de voz de terceros o archivos no licenciados. Registrar procedencia, generación y licencias. No considerar pista placeholder repetida como 19 pistas finales.

## Render de la banda sonora

El juego ya incluye las grabaciones en `src/audio/music/`. Para producirlas nuevamente a partir de la partitura, hacen falta FluidSynth, el banco GeneralUser GS indicado en `assets/PROVENANCE.md` y FFmpeg con libopus. Desde la raíz del repositorio:

```powershell
node scripts/render-score.mjs <fluidsynth> <GeneralUser-GS.sf2> <ffmpeg>
```

Se puede añadir un mundo como `w01` al final para renderizar solo esa pista. La partitura exporta dos repeticiones y recorta la segunda para conservar la cola armónica de la repetición previa al entrar al bucle.
