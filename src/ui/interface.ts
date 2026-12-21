import { formatTime } from '../core/ranks';
import { canStartLevel, type GameSave, type GamepadAction } from '../persistence/save';
import { CAMPAIGN_LEVELS } from '../levels';
import type { LevelDefinition } from '../levels/types';
import type { GameMode, SessionSnapshot } from '../simulation/session';
import type { KeyboardAction } from '../input/input';
import { ACHIEVEMENTS } from '../core/achievements';
import { backdropFor, morphlingPortrait } from '../render/art';
import { FORM_NAMES } from '../forms/transformations';

export interface InterfaceCallbacks {
  startLevel(id: string, mode?: GameMode): void;
  startEndless(seed: number): void;
  restart(): void;
  resume(): void;
  home(): void;
  continueCampaign(levelId: string): void;
  transform(direction: 'previous' | 'next' | 'normal'): void;
  captureKey(handler: (code: string) => void): void;
  captureGamepad(handler: (index: number) => void): void;
  saveChanged(save: GameSave): void;
}

export class GameInterface {
  private readonly root: HTMLElement;
  private readonly announcer: HTMLElement;
  private selectedLevel = 'w01-l01';
  private menuMode: GameMode = 'campaign';
  private inputSource: 'keyboard' | 'gamepad' = 'keyboard';
  private fallNotice: { until: number; text: string } | null = null;
  private save: GameSave;
  private callbacks: InterfaceCallbacks;

  constructor(root: HTMLElement, announcer: HTMLElement, save: GameSave, callbacks: InterfaceCallbacks) {
    this.root = root;
    this.announcer = announcer;
    this.save = save;
    this.callbacks = callbacks;
  }

  setSave(save: GameSave): void { this.save = save; }
  setInputSource(source: 'keyboard' | 'gamepad'): void { this.inputSource = source; }
  showFall(penalized: boolean): void {
    this.fallNotice = { until: performance.now() + 2_200, text: penalized ? 'Caída · +2,5 s' : 'Caída · vuelta al inicio' };
  }

  showMenu(message = '', mode: GameMode = this.menuMode): void {
    this.menuMode = mode;
    const worldGroups = new Map<string, typeof CAMPAIGN_LEVELS>();
    for (const level of CAMPAIGN_LEVELS) worldGroups.set(level.worldName, [...(worldGroups.get(level.worldName) ?? []), level]);
    const modes: Array<[GameMode, string]> = [['campaign', 'Campaña'], ['timeTrial', 'Contrarreloj'], ['training', 'Entrenamiento'], ['endless', 'Infinito']];
    const nextLevel = CAMPAIGN_LEVELS.find((level) => !this.save.completedLevels.includes(level.id) && canStartLevel(this.save, level.id)) ?? CAMPAIGN_LEVELS[0]!;
    const nextLabel = this.save.completedLevels.length ? 'Continuar viaje' : 'Comenzar viaje';
    this.root.innerHTML = `
      <section class="expedition" aria-label="Menú principal">
        <div class="expedition-cover">
          <header class="expedition-nav">
            <nav aria-label="Modo de juego">${modes.map(([id, title]) => `<button class="menu-tab" data-mode="${id}" aria-pressed="${mode === id}">${title}</button>`).join('')}</nav>
            <div class="expedition-tools">
              <button class="menu-tab" data-action="settings">Opciones</button>
              <button class="menu-tab" data-action="achievements">Logros</button>
            </div>
          </header>
          <img class="expedition-portrait" src="${morphlingPortrait}" alt="" draggable="false">
          <div class="expedition-copy">
            <h1 aria-label="Morph Odyssey"><span>Morph</span><span>Odyssey</span></h1>
            ${mode === 'campaign' ? `<p class="expedition-lead">Un planeta extraño. Diecinueve mundos. Ayuda a Morphling a encontrar el camino de vuelta a casa.</p>
            <div class="expedition-actions"><button class="journey-button" data-action="campaign">${nextLabel}<span aria-hidden="true">→</span></button>
            <p class="expedition-destination">${nextLevel.worldName} · ${nextLevel.name}</p></div>` : ''}
            ${mode === 'timeTrial' ? '<p class="expedition-lead">Compite contra tus marcas locales. El reloj corre sin pausas.</p>' : ''}
            ${mode === 'training' ? '<p class="expedition-lead">Practica los niveles desbloqueados a tu ritmo.</p>' : ''}
            ${mode === 'endless' ? `<p class="expedition-lead">Corre antes de que te alcance la marea. Récord local · ${formatTime(this.save.endlessRecordMs)} · ${this.save.endlessRecordSegments} tramos.</p>
              <div class="expedition-actions"><button class="journey-button" data-action="start-endless">Iniciar supervivencia<span aria-hidden="true">→</span></button>
              <label class="seed-field">Semilla <input type="number" min="1" max="2147483647" step="1" value="${this.save.endlessRecordSeed ?? 1}" data-endless-seed aria-label="Semilla infinita"></label></div>` : ''}
            ${message ? `<p role="status" class="expedition-destination">${message}</p>` : ''}
          </div>
          ${mode === 'endless' ? '' : '<button class="catalog-link" data-action="catalog">Elegir nivel <span aria-hidden="true">↓</span></button>'}
        </div>
        ${mode === 'endless' ? '' : `<div class="world-catalog" aria-label="Mapa de mundos">
          <header class="catalog-header"><h2>Mapa de mundos</h2><p>${this.save.completedLevels.length} de ${CAMPAIGN_LEVELS.length} niveles completados</p><button class="menu-tab" data-action="cover">Volver a la portada ↑</button></header>
          ${Array.from(worldGroups, ([worldName, levels]) => `<section class="world-section" aria-label="${worldName}">
          <header class="world-section-title" style="--world-art:url('${backdropFor(levels[0]!.biome)}')"><h3>${worldName}</h3></header><div class="level-grid" aria-label="Niveles de ${worldName}">
            ${levels.map((level, index) => {
              const unlocked = canStartLevel(this.save, level.id);
              const record = mode === 'timeTrial' ? this.save.timeTrialRecords[level.id] : mode === 'training' ? undefined : this.save.records[level.id];
              const number = String(index + 1).padStart(2, '0');
              return `<button class="level-card" data-level="${level.id}" ${unlocked ? '' : 'disabled'} aria-label="${index + 1}. ${level.name}${unlocked ? '' : ', bloqueado'}">
                <span class="level-number">NIVEL ${number} · ${level.stage === 'learn' ? 'APRENDIZAJE' : level.stage === 'mastery' ? 'DOMINIO' : 'DESAFÍO'}</span>
                <span class="level-title">${level.name}</span>
                <span class="level-meta">${record ? `${mode === 'timeTrial' ? 'CT ' : ''}${record.rank} · ${formatTime(record.bestMs)}` : unlocked ? mode === 'training' ? 'Práctica libre' : 'Disponible' : 'Completa el anterior'}</span>
              </button>`;
            }).join('')}
          </div></section>`).join('')}
        </div>`}
      </section>`;
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-mode]')) button.addEventListener('click', () => {
      this.showMenu(message, button.dataset.mode as GameMode);
      this.root.querySelector<HTMLButtonElement>('[data-mode][aria-pressed="true"]')?.focus();
    });
    this.root.querySelector<HTMLButtonElement>('[data-action="start-endless"]')?.addEventListener('click', () => {
      const parsed = Number(this.root.querySelector<HTMLInputElement>('[data-endless-seed]')?.value);
      const seed = Number.isInteger(parsed) && parsed > 0 && parsed <= 2_147_483_647 ? parsed : (this.save.endlessRecordSeed ?? 1);
      this.callbacks.startEndless(seed);
    });
    this.root.querySelector<HTMLButtonElement>('[data-action="campaign"]')?.addEventListener('click', () => this.callbacks.startLevel(nextLevel.id, 'campaign'));
    this.root.querySelector<HTMLButtonElement>('[data-action="catalog"]')?.addEventListener('click', () => {
      this.root.querySelector('.world-catalog')?.scrollIntoView();
      this.root.querySelector<HTMLButtonElement>('.world-catalog [data-level]:enabled')?.focus({ preventScroll: true });
    });
    this.root.querySelector<HTMLButtonElement>('[data-action="cover"]')?.addEventListener('click', () => {
      this.root.querySelector<HTMLButtonElement>('[data-action="catalog"]')?.focus();
      this.root.querySelector('.expedition')?.scrollTo(0, 0);
    });
    this.root.querySelector<HTMLButtonElement>('[data-action="settings"]')?.addEventListener('click', () => this.showSettings());
    this.root.querySelector<HTMLButtonElement>('[data-action="achievements"]')?.addEventListener('click', () => this.showAchievements());
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-level]')) {
      button.addEventListener('click', () => {
        const id = button.dataset.level;
        if (id && canStartLevel(this.save, id)) this.callbacks.startLevel(id, mode);
      });
    }
  }

  showHud(snapshot: SessionSnapshot, levelId = this.selectedLevel, levelOverride?: LevelDefinition, totalElapsedMs?: number): void {
    this.selectedLevel = levelId;
    const level = levelOverride ?? CAMPAIGN_LEVELS.find((item) => item.id === this.selectedLevel);
    const timeText = snapshot.mode === 'training' ? `PRÁCTICA · ${formatTime(snapshot.elapsedMs)}`
      : snapshot.mode === 'endless' ? `SUPERVIVENCIA · ${formatTime(totalElapsedMs ?? snapshot.elapsedMs)}`
        : formatTime(snapshot.remainingMs);
    const focusedBody = snapshot.simulation.splitBodies.findIndex((body) => body.focused) + 1;
    const formName = snapshot.form === 'normal' ? 'Natural' : snapshot.form === 'spring' ? 'Resorte' : snapshot.form === 'mini' ? 'Miniatura' : snapshot.form === 'sheet' ? 'Lámina' : snapshot.form === 'stone' ? 'Piedra' : snapshot.form === 'liquid' ? 'Líquido' : snapshot.form === 'balloon' ? 'Globo' : snapshot.form === 'rubber' ? 'Goma' : snapshot.form === 'ball' ? 'Bola' : snapshot.form === 'ice' ? 'Hielo' : snapshot.form === 'fire' ? 'Fuego' : snapshot.form === 'glider' ? 'Planeador' : snapshot.form === 'magnet' ? `Imán (${snapshot.simulation.magneticPolarity === 1 ? '+' : '-'})` : snapshot.form === 'spark' ? `Electricidad${snapshot.simulation.circuitActive ? ' · Circuito' : ''}` : snapshot.form === 'giant' ? 'Gigante' : snapshot.form === 'gas' ? 'Gas' : snapshot.form === 'rope' ? `Cuerda${snapshot.simulation.ropeAnchorId ? ' · Anclada' : ''}` : snapshot.form === 'parachute' ? 'Paracaídas' : snapshot.form === 'split' ? `División · Foco ${focusedBody}/${snapshot.simulation.splitBodies.length}` : 'Garra';
    const transformFeedback = snapshot.transformResult === 'rejected-cooldown'
      ? 'Esa forma todavía se recarga'
      : snapshot.transformResult === 'busy' ? 'El cambio está en curso'
        : snapshot.transformResult === 'rejected-locked' ? 'Forma no disponible en este nivel'
          : snapshot.transformResult === 'rejected-space' ? 'No hay espacio suficiente para cambiar de forma' : '';
    const count = snapshot.phase === 'countdown' ? String(Math.max(1, Math.ceil(snapshot.countdownMs / 1000))) : '';
    const bindings = this.save.options.keyBindings;
    const pad = this.save.options.gamepadBindings;
    const key = (code: string): string => code.replace(/^Key|^Digit/, '').replace(/^Space$/, 'Espacio').replace(/^Arrow/, '');
    const action = this.inputSource === 'gamepad' ? pad.action === undefined ? 'A' : `botón ${pad.action + 1}` : key(bindings.action ?? 'Space');
    const next = this.inputSource === 'gamepad' ? pad.next === undefined ? 'RB' : `botón ${pad.next + 1}` : key(bindings.next ?? 'KeyE');
    const previous = this.inputSource === 'gamepad' ? pad.previous === undefined ? 'LB' : `botón ${pad.previous + 1}` : key(bindings.previous ?? 'KeyQ');
    const options = level?.allowedForms ?? ['normal' as const];
    const index = options.indexOf(snapshot.form);
    const timingRisk = snapshot.remainingMs <= 5_000 && snapshot.phase === 'running';
    const fall = this.fallNotice && performance.now() < this.fallNotice.until && snapshot.phase === 'running' ? this.fallNotice.text : '';
    const firstLevelHint = snapshot.form === 'spring'
      ? `Mantén ${action} para cargar el Resorte. Suelta para saltar y muévete en el aire.`
      : `Pulsa ${action} para un salto corto. Cambia a Resorte con ${next} para alcanzar las repisas.`;
    const hintText = fall || transformFeedback || (level?.id === 'w01-l01' ? firstLevelHint : level?.tutorial) || '';
    const updateFormControls = (): void => {
      const strip = this.root.querySelector<HTMLElement>('.form-selector');
      if (!strip) return;
      strip.dataset.morphing = String(snapshot.targetForm !== null);
      strip.style.setProperty('--morph-progress', String(snapshot.morphProgress));
      for (const [direction, binding, offset] of [['previous', previous, -1], ['next', next, 1]] as const) {
        const candidate = options[(index + options.length + offset) % options.length]!;
        const button = strip.querySelector<HTMLButtonElement>(`[data-transform="${direction}"]`)!;
        const label = FORM_NAMES[candidate];
        const cooling = (snapshot.cooldownsMs[candidate] ?? 0) > 0;
        const bindingLabel = button.querySelector('kbd')!;
        const nameLabel = button.querySelector('span')!;
        if (bindingLabel.textContent !== binding) bindingLabel.textContent = binding;
        if (nameLabel.textContent !== label) nameLabel.textContent = label;
        button.disabled = options.length < 2 || snapshot.phase !== 'running';
        button.dataset.cooling = String(cooling);
        button.setAttribute('aria-label', `${direction === 'previous' ? 'Forma anterior' : 'Forma siguiente'} · ${label} · ${binding}`);
      }
      const center = strip.querySelector<HTMLElement>('[data-morph-current]')!;
      const label = snapshot.targetForm ? `→ ${FORM_NAMES[snapshot.targetForm]}` : FORM_NAMES[snapshot.form];
      if (center.textContent !== label) center.textContent = label;
      center.setAttribute('aria-label', snapshot.targetForm ? `Cambiando a ${FORM_NAMES[snapshot.targetForm]}` : 'Volver a Natural');
      if (center instanceof HTMLButtonElement) center.disabled = snapshot.phase !== 'running' || snapshot.form === 'normal';
    };
    if (this.root.dataset.hudLevel === levelId && this.root.querySelector('.hud')) {
      const timer = this.root.querySelector<HTMLElement>('[data-hud="time"]');
      const title = this.root.querySelector<HTMLElement>('[data-hud="title"]');
      const form = this.root.querySelector<HTMLElement>('[data-hud="form"]');
      const charge = this.root.querySelector<HTMLElement>('[data-hud="charge"]');
      const hint = this.root.querySelector<HTMLElement>('[data-hud="hint"]');
      let health = this.root.querySelector<HTMLElement>('[data-hud="health"]');
      if (timer) {
        timer.textContent = timeText;
        timer.dataset.urgent = String(timingRisk);
      }
      this.root.querySelector('.hud-danger')?.setAttribute('data-visible', String(timingRisk || snapshot.simulation.damageFlashMs > 0));
      updateFormControls();
      if (title) title.textContent = level?.name ?? 'Bosque Bio';
      if (form) form.textContent = `Forma: ${formName}`;
      if (charge) {
        charge.hidden = snapshot.form !== 'spring';
        charge.textContent = `Carga ${Math.round(snapshot.simulation.springCharge * 100 / 0.85)}%`;
      }
      if (hint) {
        if (hint.textContent !== hintText) hint.textContent = hintText;
        hint.dataset.fall = String(Boolean(fall));
      }
      if (level?.damageEnabled) {
        if (!health) {
          health = document.createElement('span');
          health.className = 'hud-form';
          health.dataset.hud = 'health';
          health.setAttribute('role', 'meter');
          health.setAttribute('aria-label', 'Salud');
          this.root.querySelector('.hud')?.append(health);
        }
        health.textContent = `Salud ${snapshot.simulation.health}%`;
        health.setAttribute('aria-valuemin', '0');
        health.setAttribute('aria-valuemax', '100');
        health.setAttribute('aria-valuenow', String(snapshot.simulation.health));
      } else health?.remove();
      let countdown = this.root.querySelector<HTMLElement>('.countdown');
      if (count && !countdown) {
        countdown = document.createElement('div');
        countdown.className = 'countdown';
        this.root.append(countdown);
      } else if (!count && countdown) countdown.remove();
      if (countdown && count) {
        const changed = countdown.dataset.value !== count;
        countdown.dataset.value = count;
        countdown.textContent = count;
        countdown.setAttribute('aria-label', `Comienza en ${count}`);
        if (changed) {
          countdown.classList.remove('countdown-tick');
          void countdown.offsetWidth;
          countdown.classList.add('countdown-tick');
        }
        if (changed) this.announce(count);
      }
      return;
    }
    this.root.dataset.hudLevel = levelId;
    this.root.innerHTML = `
      <div class="hud" aria-label="Estado de juego">
        <span class="hud-time" data-hud="time" aria-label="${snapshot.mode === 'endless' ? 'Tiempo sobrevivido' : snapshot.mode === 'training' ? 'Tiempo de práctica' : 'Tiempo restante'}">${timeText}</span>
        <span class="hud-world" data-hud="title">${level?.name ?? 'Bosque Bio'}</span>
        <span class="hud-form" data-hud="form">Forma: ${formName}</span>
        <span class="hud-form" data-hud="charge" aria-label="Impulso cargado" ${snapshot.form === 'spring' ? '' : 'hidden'}>Carga ${Math.round(snapshot.simulation.springCharge * 100 / 0.85)}%</span>
        ${level?.damageEnabled ? `<span class="hud-form" data-hud="health" role="meter" aria-label="Salud" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${snapshot.simulation.health}">Salud ${snapshot.simulation.health}%</span>` : ''}
      </div>
      <div class="hud-danger" aria-hidden="true"></div>
      <div class="form-selector" aria-label="Transformaciones">
        <button type="button" data-transform="previous"><kbd></kbd><span></span></button>
        <button type="button" data-transform="normal" data-morph-current></button>
        <button type="button" data-transform="next"><span></span><kbd></kbd></button>
      </div>
      <div class="hud-hint" data-hud="hint"></div>
      ${count ? `<div class="countdown" aria-label="Comienza en ${count}">${count}</div>` : ''}`;
    const countdown = this.root.querySelector<HTMLElement>('.countdown');
    this.root.querySelector<HTMLElement>('.hud-hint')!.textContent = hintText;
    for (const direction of ['previous', 'normal', 'next'] as const) this.listen(`[data-transform="${direction}"]`, () => this.callbacks.transform(direction));
    updateFormControls();
    if (countdown && count) countdown.dataset.value = count;
    if (count) this.announce(count);
  }

  showPause(mode: GameMode = 'campaign'): void {
    const clockMessage = mode === 'training' ? 'El reloj libre y el nivel se detienen hasta que continúes.'
      : mode === 'endless' ? 'La marea ambiental se detiene hasta que continúes.'
        : 'El reloj de campaña se detiene mientras el juego está en pausa.';
    this.root.innerHTML = `<section class="screen" aria-label="Juego pausado"><div class="panel"><p class="eyebrow">Respira un momento</p><h2>Pausa</h2><p class="lead">${clockMessage}</p><div class="button-row"><button class="button primary" data-action="resume">Continuar</button><button class="button" data-action="restart">Reiniciar nivel</button><button class="button ghost" data-action="home">Menú principal</button></div></div></section>`;
    this.listen('[data-action="resume"]', () => this.callbacks.resume());
    this.listen('[data-action="restart"]', () => this.callbacks.restart());
    this.listen('[data-action="home"]', () => this.callbacks.home());
    this.focusFirst();
  }

  showResults(won: boolean, snapshot: SessionSnapshot, recordMs?: number, details: { elapsedMs?: number; seed?: number; segments?: number } = {}): void {
    const mode = snapshot.mode;
    const levelIndex = CAMPAIGN_LEVELS.findIndex((item) => item.id === this.selectedLevel);
    const next = mode === 'campaign' ? CAMPAIGN_LEVELS[levelIndex + 1] : undefined;
    const elapsedMs = details.elapsedMs ?? snapshot.elapsedMs;
    const homecoming = won && mode === 'campaign' && this.selectedLevel === 'w19-l03';
    const title = snapshot.phase === 'invalid' ? 'Intento no válido'
      : mode === 'endless' ? 'La marea te alcanzó'
        : mode === 'training' ? 'Práctica finalizada'
          : homecoming ? '¡De vuelta a casa!'
          : won ? '¡Meta alcanzada!' : 'Se acabó el tiempo';
    const eyebrow = snapshot.phase === 'invalid' ? snapshot.invalidReason ?? 'El intento competitivo quedó invalidado.'
      : mode === 'endless' ? `${details.segments ?? 0} tramos completados · semilla ${details.seed ?? '—'}`
        : mode === 'training' ? 'Sin progreso ni récord acreditado'
          : homecoming ? 'Las 19 formas abrieron el camino. Morphling vuelve a casa.'
          : won ? 'La luz de la copa te guía' : 'El bosque sigue en su sitio';
    const timeLabel = mode === 'endless' ? 'Supervivencia' : mode === 'training' ? 'Práctica' : mode === 'timeTrial' ? 'Contrarreloj' : 'Tiempo';
    const result = mode === 'campaign' || mode === 'timeTrial'
      ? `${won ? `Rango ${snapshot.rank ?? 'D'} · ` : ''}${formatTime(elapsedMs)}`
      : formatTime(elapsedMs);
    const recordText = recordMs !== undefined ? `<p class="lead">Mejor marca local: ${formatTime(recordMs)}</p>` : '';
    const retryLabel = mode === 'endless' ? 'Nueva expedición' : mode === 'training' ? 'Practicar de nuevo' : 'Reintentar';
    this.root.innerHTML = `<section class="screen" aria-label="${title}"><div class="panel"><p class="eyebrow">${eyebrow}</p><h2>${title}</h2><p class="result-time">${timeLabel} · ${result}</p>${recordText}<div class="button-row"><button class="button primary" data-action="restart">${retryLabel}</button>${won && next ? `<button class="button" data-action="next">Siguiente nivel</button>` : ''}<button class="button ghost" data-action="home">Menú principal</button></div></div></section>`;
    this.listen('[data-action="restart"]', () => this.callbacks.restart());
    this.listen('[data-action="next"]', () => next && this.callbacks.continueCampaign(next.id));
    this.listen('[data-action="home"]', () => this.callbacks.home());
    this.announce(`${title}. ${timeLabel} ${formatTime(elapsedMs)}.`);
    this.focusFirst();
  }

  showSettings(): void {
    const options = this.save.options;
    const controls: Array<[KeyboardAction, string, string]> = [
      ['left', 'Mover a la izquierda', 'A'], ['right', 'Mover a la derecha', 'D'], ['up', 'Mover arriba / navegar', 'W'], ['down', 'Mover abajo / navegar', 'S'],
      ['action', 'Saltar / acción de forma', 'Espacio'], ['previous', 'Forma anterior', 'Q'],
      ['next', 'Forma siguiente', 'E'], ['restart', 'Reiniciar nivel', 'R'], ['pause', 'Pausar', 'Escape'], ['confirm', 'Confirmar menú', 'Enter'], ['cancel', 'Cancelar menú', 'Escape'],
    ];
    const padControls: Array<[GamepadAction, string]> = [
      ['left', 'Mover a la izquierda'], ['right', 'Mover a la derecha'], ['up', 'Mover arriba'], ['down', 'Mover abajo'],
      ['action', 'Acción'], ['previous', 'Forma anterior'], ['next', 'Forma siguiente'], ['restart', 'Reiniciar'],
      ['pause', 'Pausar'], ['confirm', 'Confirmar menú'], ['cancel', 'Cancelar menú'],
    ];
    const defaultPad: Record<GamepadAction, number> = { left: 14, right: 15, up: 12, down: 13, action: 0, previous: 4, next: 5, restart: 3, pause: 9, confirm: 0, cancel: 1 };
    const padName = (action: GamepadAction): string => `Botón ${(options.gamepadBindings[action] ?? defaultPad[action]) + 1}`;
    const defaultCodes: Record<KeyboardAction, string> = { left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS', action: 'Space', previous: 'KeyQ', next: 'KeyE', restart: 'KeyR', pause: 'Escape', confirm: 'Enter', cancel: 'Escape' };
    const keyName = (code: string | undefined, fallback: string): string => code?.replace(/^Key/, '').replace(/^Digit/, '')
      .replace('ArrowLeft', '←').replace('ArrowRight', '→').replace('ArrowUp', '↑').replace('ArrowDown', '↓') ?? fallback;
    const row = (label: string, key: 'masterVolume' | 'musicVolume' | 'effectsVolume' | 'voiceVolume'): string =>
      `<label class="setting-row"><span>${label}</span><input type="range" min="0" max="1" step="0.01" value="${options[key]}" data-option="${key}" aria-label="${label}"></label>`;
    this.root.innerHTML = `
      <section class="screen menu-screen" aria-label="Opciones">
        <div class="panel settings-panel">
          <header class="panel-heading"><h2>Opciones</h2><button class="button ghost" data-action="close">Volver</button></header>
          <div class="settings-grid">
            <section><h3>Sonido</h3>
              ${row('Volumen general', 'masterVolume')}${row('Música', 'musicVolume')}${row('Efectos', 'effectsVolume')}${row('Voz de Morphling', 'voiceVolume')}
              <label class="setting-row"><span>Silenciar</span><input type="checkbox" data-option="muted" ${options.muted ? 'checked' : ''}></label>
              <h3>Accesibilidad</h3>
              <label class="setting-row"><span>Reducir movimiento</span><input type="checkbox" data-option="reducedMotion" ${options.reducedMotion ? 'checked' : ''}></label>
            </section>
            <section><h3>Teclado</h3>
              ${controls.map(([action, label, fallback]) => `<div class="setting-row"><span>${label}</span><button class="button bind-key" data-bind="${action}" aria-label="${label}: ${keyName(options.keyBindings[action], fallback)}">${keyName(options.keyBindings[action], fallback)}</button></div>`).join('')}
              <button class="button ghost" data-action="reset-keys">Restablecer teclas</button>
            </section>
            <section><h3>Mando</h3>
              <label class="setting-row"><span>Zona muerta</span><input type="range" min="0" max="0.7" step="0.01" value="${options.gamepadDeadzone}" data-option="gamepadDeadzone" aria-label="Zona muerta"></label>
              <label class="setting-row"><span>Sensibilidad</span><input type="range" min="0.25" max="2" step="0.05" value="${options.gamepadSensitivity}" data-option="gamepadSensitivity" aria-label="Sensibilidad del mando"></label>
              <label class="setting-row"><span>Vibración</span><input type="checkbox" data-option="vibration" ${options.vibration ? 'checked' : ''}></label>
              ${padControls.map(([action, label]) => `<div class="setting-row"><span>${label}</span><button class="button bind-pad" data-pad-bind="${action}">${padName(action)}</button></div>`).join('')}
              <button class="button ghost" data-action="reset-pad">Restablecer botones</button>
            </section>
          </div>
        </div>
      </section>`;
    for (const control of this.root.querySelectorAll<HTMLInputElement>('[data-option]')) {
      control.addEventListener('input', () => {
        const key = control.dataset.option;
        if (key === 'masterVolume' || key === 'musicVolume' || key === 'effectsVolume' || key === 'voiceVolume') this.save.options[key] = Number(control.value);
        if (key === 'muted') this.save.options.muted = control.checked;
        if (key === 'reducedMotion') this.save.options.reducedMotion = control.checked;
        if (key === 'gamepadDeadzone') this.save.options.gamepadDeadzone = Number(control.value);
        if (key === 'gamepadSensitivity') this.save.options.gamepadSensitivity = Number(control.value);
        if (key === 'vibration') this.save.options.vibration = control.checked;
        this.callbacks.saveChanged(this.save);
      });
    }
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-bind]')) {
      button.addEventListener('click', () => {
        const action = button.dataset.bind as KeyboardAction | undefined;
        if (!action) return;
        button.textContent = 'Pulsa una tecla…';
        this.callbacks.captureKey((code) => {
          const conflict = controls.find(([other]) => other !== action
            && !(['pause', 'cancel'].includes(action) && ['pause', 'cancel'].includes(other))
            && (this.save.options.keyBindings[other] ?? defaultCodes[other]) === code);
          if (conflict) {
            this.announce(`Esa tecla ya está asignada a ${controls.find(([id]) => id === conflict[0])?.[1] ?? conflict[0]}.`);
            button.textContent = keyName(this.save.options.keyBindings[action], controls.find(([id]) => id === action)?.[2] ?? 'Tecla');
            return;
          }
          this.save.options.keyBindings[action] = code;
          this.callbacks.saveChanged(this.save);
          this.showSettings();
        });
      });
    }
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('[data-pad-bind]')) {
      button.addEventListener('click', () => {
        const action = button.dataset.padBind as GamepadAction | undefined;
        if (!action) return;
        button.textContent = 'Pulsa un botón…';
        this.callbacks.captureGamepad((index) => {
          const conflict = padControls.find(([other]) => other !== action
            && !(new Set<GamepadAction>(['action', 'confirm'])).has(other)
            && !(new Set<GamepadAction>(['action', 'confirm'])).has(action)
            && (this.save.options.gamepadBindings[other] ?? defaultPad[other]) === index);
          if (conflict) {
            this.announce(`Ese botón ya está asignado a ${padControls.find(([id]) => id === conflict[0])?.[1] ?? conflict[0]}.`);
            button.textContent = padName(action);
            return;
          }
          this.save.options.gamepadBindings[action] = index;
          this.callbacks.saveChanged(this.save);
          this.showSettings();
        });
      });
    }
    this.listen('[data-action="reset-keys"]', () => {
      this.save.options.keyBindings = {};
      this.callbacks.saveChanged(this.save);
      this.showSettings();
    });
    this.listen('[data-action="reset-pad"]', () => {
      this.save.options.gamepadBindings = {};
      this.callbacks.saveChanged(this.save);
      this.showSettings();
    });
    this.listen('[data-action="close"]', () => this.showMenu());
    this.focusFirst();
  }

  showAchievements(): void {
    const achieved = new Set(this.save.achievements);
    const completeCount = ACHIEVEMENTS.filter(({ id }) => achieved.has(id)).length;
    this.root.innerHTML = `<section class="screen menu-screen" aria-label="Logros"><div class="panel"><header class="panel-heading"><h2>Logros <small>${completeCount}/${ACHIEVEMENTS.length}</small></h2><button class="button ghost" data-action="close">Volver</button></header>${ACHIEVEMENTS.map(({ id, name, description }) => `<p class="setting-row"><span><strong>${achieved.has(id) ? '✦' : '◇'} ${name}</strong><br>${description}</span><span>${achieved.has(id) ? 'Obtenido' : 'Pendiente'}</span></p>`).join('')}</div></section>`;
    this.listen('[data-action="close"]', () => this.showMenu());
    this.focusFirst();
  }

  announce(message: string): void { this.announcer.textContent = message; }

  private listen(selector: string, action: () => void): void {
    this.root.querySelector<HTMLButtonElement>(selector)?.addEventListener('click', action);
  }

  private focusFirst(): void { this.root.querySelector<HTMLElement>('button:not([disabled])')?.focus(); }
}

