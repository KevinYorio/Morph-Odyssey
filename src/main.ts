import './style.css';
import { AudioEngine } from './audio/audio';
import { InputManager, type InputFrame } from './input/input';
import { CAMPAIGN_LEVELS, getLevel } from './levels';
import { completeLevel, loadSave, persistSave, recordEndless, recordTimeTrial, type GameSave } from './persistence/save';
import { awardCampaignAchievements, awardEndlessAchievements } from './core/achievements';
import { generateEndlessSegment, unlockedFormsFromCompletedLevels, type EndlessSegment } from './modes/endless';
import type { LevelDefinition } from './levels/types';
import { SceneRenderer } from './render/scene';
import { FIXED_DT } from './simulation/levelSimulation';
import { createSession, type GameMode, type GameSession, type SessionPhase } from './simulation/session';
import { GameInterface } from './ui/interface';

const canvas = document.querySelector<HTMLCanvasElement>('#world');
const interfaceRoot = document.querySelector<HTMLElement>('#interface')!;
const announcer = document.querySelector<HTMLElement>('#announcer');
if (!canvas || !interfaceRoot || !announcer) throw new Error('No se encontraron los elementos raíz del juego.');

let storage: Storage | null = null;
try { storage = window.localStorage; } catch { storage = null; }
let save: GameSave = loadSave(storage);
const renderer = new SceneRenderer(canvas);
const inputs = new InputManager();
const audio = new AudioEngine();

let session: GameSession | null = null;
let activeLevel: LevelDefinition | null = null;
let activeMode: GameMode = 'campaign';
let activeSegment: EndlessSegment | null = null;
let endlessSeed = 1;
let endlessIndex = 0;
let endlessElapsedMs = 0;
let endlessSegmentsCompleted = 0;
let endlessHealth = 100;
let previousTemplateId: string | undefined;
let selectedLevelId = 'w01-l01';
let lastSnapshot: ReturnType<GameSession['snapshot']> | null = null;
let pendingPhysicsAction: Pick<InputFrame, 'actionPressed' | 'springReleased' | 'transform'> | null = null;
let hudTransform: InputFrame['transform'];
let previousPhase: SessionPhase | null = null;
let previousCountdown = 3;
let previousWarning = 0;
let handledEnd = false;
let fpsFrames = 0;
let fpsElapsed = 0;
let lastFps = 60;
let accumulator = 0;
let pendingClockMs = 0;
let lastResumedAt: number | null = null;
let isRunning = true;
let frameRequest = 0;

const ui = new GameInterface(interfaceRoot, announcer, save, {
  startLevel: (id, mode = 'campaign') => { void launchLevel(id, mode); },
  startEndless: (seed) => startEndlessRun(seed),
  restart: () => restartActiveRun(),
  resume: () => resumeGame(),
  home: () => returnHome(),
  continueCampaign: (id) => { void launchLevel(id, 'campaign'); },
  transform: (direction) => { if (session?.phase === 'running') hudTransform = direction; },
  captureKey: (handler) => inputs.captureNextKey(handler),
  captureGamepad: (handler) => inputs.captureNextGamepad(handler),
  saveChanged: (next) => {
    save = next;
    persistSave(save, storage);
    applyOptions();
  },
});

function applyOptions(): void {
  renderer.setReducedMotion(save.options.reducedMotion);
  document.querySelector<HTMLElement>('#game')!.dataset.reducedMotion = String(save.options.reducedMotion);
  audio.setLevels({
    master: save.options.masterVolume, music: save.options.musicVolume,
    effects: save.options.effectsVolume, voice: save.options.voiceVolume,
  });
  audio.setMuted(save.options.muted);
  inputs.deadzone = save.options.gamepadDeadzone;
  inputs.sensitivity = save.options.gamepadSensitivity;
  inputs.vibrationEnabled = save.options.vibration;
  inputs.setBindings(save.options.keyBindings);
  inputs.setGamepadBindings(save.options.gamepadBindings);
}

function saveProgress(): void {
  const okay = persistSave(save, storage);
  ui.setSave(save);
  if (!okay) ui.announce('El navegador no permitió guardar el progreso. Esta sesión seguirá disponible hasta cerrarla.');
}

async function launchLevel(id: string, mode: GameMode = 'campaign', levelOverride?: LevelDefinition, countdownMs = 3_000, initialHealth = 100): Promise<void> {
  const level = levelOverride ?? getLevel(id);
  if (!level) return;
  selectedLevelId = id;
  activeMode = mode;
  activeLevel = level;
  if (mode !== 'endless') activeSegment = null;
  handledEnd = false;
  accumulator = 0;
  pendingClockMs = 0;
  const oldSession = session;
  session = null;
  oldSession?.simulation.dispose();
  lastSnapshot = null;
  pendingPhysicsAction = null;
  hudTransform = undefined;
  interfaceRoot.innerHTML = '<section class="screen"><div class="panel"><p class="eyebrow">Preparando el camino</p><h2>El bosque despierta…</h2></div></section>';
  await audio.unlock().catch(() => undefined);
  try {
    session = await createSession(level, mode, countdownMs, initialHealth);
    renderer.setLevel(level);
    previousPhase = null;
    previousCountdown = 3;
    previousWarning = 0;
    ui.announce(countdownMs > 0 ? `${level.name}. Cuenta regresiva, tres.` : `${level.name}. Continúa; la marea se acerca.`);
    lastSnapshot = session.snapshot();
    ui.showHud(lastSnapshot, id, level, mode === 'endless' ? endlessElapsedMs : undefined);
    if (countdownMs > 0) audio.play('countdown');
  } catch (error) {
    console.error(error);
    ui.showMenu('No se pudo preparar la física. Revisa la consola para ver el error.');
  }
}

function startEndlessRun(seed: number): void {
  endlessSeed = seed;
  endlessIndex = 0;
  endlessElapsedMs = 0;
  endlessSegmentsCompleted = 0;
  endlessHealth = 100;
  previousTemplateId = undefined;
  void launchEndlessSegment(0, 3_000);
}

async function launchEndlessSegment(index: number, countdownMs: number): Promise<void> {
  const forms = unlockedFormsFromCompletedLevels(save.completedLevels);
  activeSegment = generateEndlessSegment(endlessSeed, index, forms, previousTemplateId);
  endlessIndex = index;
  previousTemplateId = activeSegment.templateId;
  await launchLevel(activeSegment.level.id, 'endless', activeSegment.level, countdownMs, endlessHealth);
}

function restartActiveRun(): void {
  if (activeMode === 'endless') startEndlessRun(endlessSeed);
  else void launchLevel(selectedLevelId, activeMode);
}

function resumeGame(): void {
  if (!session || session.phase !== 'paused') return;
  session.togglePause();
  lastResumedAt = performance.now();
  lastFrameTime = lastResumedAt;
  accumulator = 0;
  pendingClockMs = 0;
  previousPhase = session.phase;
  lastSnapshot = session.snapshot();
  ui.showHud(lastSnapshot, selectedLevelId, activeLevel ?? undefined, activeMode === 'endless' ? endlessElapsedMs + session.elapsedMs : undefined);
}

function returnHome(): void {
  session?.simulation.dispose();
  session = null;
  lastSnapshot = null;
  accumulator = 0;
  pendingClockMs = 0;
  previousPhase = null;
  activeLevel = null;
  activeSegment = null;
  renderer.clearStage();
  ui.setSave(save);
  ui.showMenu(storage ? '' : 'Aviso: el navegador bloqueó el guardado local.');
}

function handleSessionEnd(): void {
  if (!session || handledEnd || !['won', 'timeout', 'invalid', 'gameover', 'segmentComplete'].includes(session.phase)) return;
  handledEnd = true;
  const phase = session.phase;
  const won = phase === 'won';
  let best: number | undefined;
  let resultElapsedMs = session.elapsedMs;
  let resultSegments: number | undefined;
  if (phase === 'segmentComplete' && activeMode === 'endless') {
    endlessElapsedMs += session.elapsedMs;
    endlessHealth = session.simulation.health;
    endlessSegmentsCompleted += 1;
    const nextIndex = endlessIndex + 1;
    ui.announce('Tramo ' + endlessSegmentsCompleted + ' superado. La marea acelera.');
    window.setTimeout(() => { void launchEndlessSegment(nextIndex, 0); }, 0);
    return;
  }
  if (won && activeMode === 'campaign') {
    const rank = session.rank() ?? 'D';
    const old = save.records[selectedLevelId];
    const improved = !old || session.elapsedMs < old.bestMs;
    save = completeLevel(save, selectedLevelId, { bestMs: improved ? session.elapsedMs : old.bestMs, rank: improved ? rank : old.rank });
    best = save.records[selectedLevelId]?.bestMs;
    save = awardCampaignAchievements(save, { levelId: selectedLevelId, rank, formsUsed: session.snapshot().formsUsed, improvedRecord: improved });
    saveProgress();
    audio.play('victory');
  } else if (won && activeMode === 'timeTrial') {
    const rank = session.rank() ?? 'D';
    const old = save.timeTrialRecords[selectedLevelId];
    const improved = !old || session.elapsedMs < old.bestMs;
    save = recordTimeTrial(save, selectedLevelId, { bestMs: improved ? session.elapsedMs : old.bestMs, rank: improved ? rank : old.rank });
    best = save.timeTrialRecords[selectedLevelId]?.bestMs;
    saveProgress();
    audio.play('victory');
  } else if (won && activeMode === 'training') {
    audio.play('victory');
  } else if (phase === 'gameover' && activeMode === 'endless') {
    resultElapsedMs = endlessElapsedMs + session.elapsedMs;
    resultSegments = endlessSegmentsCompleted;
    const record = recordEndless(save, resultElapsedMs, endlessSeed, endlessSegmentsCompleted);
    save = awardEndlessAchievements(record.save, resultElapsedMs, record.improved);
    best = save.endlessRecordMs;
    saveProgress();
    audio.play('defeat');
  } else {
    audio.play('defeat');
  }
  lastSnapshot = session.snapshot();
  ui.showResults(won, lastSnapshot, best, { elapsedMs: resultElapsedMs, ...(activeMode === 'endless' ? { seed: endlessSeed, segments: resultSegments ?? 0 } : {}) });
}

function togglePause(): void {
  if (!session) return;
  if (session.phase === 'running' && session.mode !== 'timeTrial') {
    session.togglePause();
    if (session.snapshot().phase !== 'paused') return;
    accumulator = 0;
    pendingClockMs = 0;
    previousPhase = 'paused';
    interfaceRoot.innerHTML = '';
    ui.showPause(session.mode);
  } else if (session.phase === 'paused') {
    resumeGame();
  }
}

function handleUiInput(frame: InputFrame): void {
  if (!frame.uiActions.length || session?.phase === 'running' || session?.phase === 'countdown') return;
  const buttons = [...interfaceRoot.querySelectorAll<HTMLButtonElement>('button:not([disabled])')];
  if (!buttons.length) return;
  const focused = buttons.indexOf(document.activeElement as HTMLButtonElement);
  for (const action of frame.uiActions) {
    if (action === 'confirm') {
      (buttons[focused] ?? interfaceRoot.querySelector<HTMLButtonElement>('[data-action="campaign"], [data-action="start-endless"]') ?? buttons[0])?.click();
    } else if (action === 'cancel' && session?.phase === 'paused') {
      if (!frame.pausePressed) resumeGame();
    } else if (action === 'cancel' && !session) {
      interfaceRoot.querySelector<HTMLButtonElement>('[data-action="close"]')?.click();
    } else if (['up', 'left', 'down', 'right'].includes(action)) {
      const direction = action === 'up' || action === 'left' ? -1 : 1;
      const next = buttons[(Math.max(0, focused) + direction + buttons.length) % buttons.length];
      next?.focus();
    }
  }
}

function frame(now: number): void {
  if (!isRunning) return;
  const seconds = Math.max(0, (now - lastFrameTime) / 1000);
  const renderSeconds = Math.min(0.1, seconds);
  lastFrameTime = now;
  fpsFrames += 1;
  fpsElapsed += seconds;
  if (fpsElapsed >= 1) { lastFps = Math.round(fpsFrames / fpsElapsed); interfaceRoot.dataset.fps = String(lastFps); fpsFrames = 0; fpsElapsed = 0; }
  const input = inputs.consume();
  ui.setInputSource(input.source);
  if (session && input.pausePressed) togglePause();
  handleUiInput(input);
  const sessionDelta = lastResumedAt === null ? seconds : Math.max(0, (now - lastResumedAt) / 1000);
  lastResumedAt = null;
  if (session?.mode === 'timeTrial' && ['running', 'countdown'].includes(session.phase) && seconds > 0.25) session.invalidate('Interrupción: el juego perdió el foco o el fotograma se demoró demasiado.');
  if (session) {
    if (input.restartPressed && session.phase !== 'countdown') {
      restartActiveRun();
    } else if (session.phase === 'running' || session.phase === 'countdown') {
      accumulator += sessionDelta;
      pendingClockMs += sessionDelta * 1000;
      let frameInput: InputFrame = {
        ...input,
        actionPressed: input.actionPressed || pendingPhysicsAction?.actionPressed === true,
        springReleased: input.springReleased || pendingPhysicsAction?.springReleased === true,
        ...(pendingPhysicsAction?.transform ? { transform: pendingPhysicsAction.transform } : {}),
        ...(hudTransform ? { transform: hudTransform } : {}),
        ...(input.transform ? { transform: input.transform } : {}),
      };
      pendingPhysicsAction = null;
      hudTransform = undefined;
      let steps = 0;
      while (accumulator >= FIXED_DT && steps < 16 && session) {
        const before = session.phase;
        const formBeforeStep = session.transformations.current;
        const polarityBeforeStep = lastSnapshot?.simulation.magneticPolarity ?? 1;
        const circuitBeforeStep = lastSnapshot?.simulation.circuitActive ?? false;
        const healthBeforeStep = lastSnapshot?.simulation.health ?? 100;
        const clockDeltaMs = Math.min(FIXED_DT * 1000, pendingClockMs);
        lastSnapshot = session.step(frameInput, FIXED_DT, clockDeltaMs);
        if (frameInput.transform && lastSnapshot.transformResult === 'started') {
          audio.play(session.transformations.target === 'ice' ? 'freeze' : session.transformations.target === 'fire' ? 'ignite' : session.transformations.target === 'glider' ? 'glide' : session.transformations.target === 'magnet' ? 'magnet' : session.transformations.target === 'spark' ? 'spark' : session.transformations.target === 'giant' ? 'giant' : session.transformations.target === 'gas' ? 'gas' : session.transformations.target === 'rope' ? 'rope' : session.transformations.target === 'parachute' ? 'parachute' : session.transformations.target === 'split' ? 'split' : 'morph');
          inputs.vibrate();
        }
        if ((formBeforeStep === 'magnet' || session.transformations.current === 'magnet') && lastSnapshot.simulation.magneticPolarity !== polarityBeforeStep) {
          audio.play('polarity');
          inputs.vibrate(45, 0.32);
        }
        if (!circuitBeforeStep && lastSnapshot.simulation.circuitActive) audio.play('circuit');
        if (lastSnapshot.simulation.health < healthBeforeStep || (before === 'running' && lastSnapshot.phase === 'countdown')) {
          audio.play('damage');
          inputs.vibrate(85, .6);
        }
        if (before === 'running' && session.simulation.launched) {
          audio.play('jump');
          inputs.vibrate(65, formBeforeStep === 'spring' ? 0.52 : 0.25);
        }
        if (lastSnapshot.simulation.safeReturn) {
          ui.announce(activeMode === 'campaign' || activeMode === 'timeTrial' ? 'Caída. Se añadieron dos segundos y medio.' : 'Morphling volvió al inicio del tramo.');
          ui.showFall(activeMode === 'campaign' || activeMode === 'timeTrial');
          audio.play('invalid');
        }
        if (before === 'countdown' && lastSnapshot.phase === 'running') audio.play('countdown');
        accumulator -= FIXED_DT;
        pendingClockMs -= clockDeltaMs;
        steps += 1;
        frameInput = inputs.heldOnly();
        if (session.phase !== 'running' && session.phase !== 'countdown') break;
      }
      if (steps === 0) pendingPhysicsAction = frameInput;
      if (lastSnapshot) {
        if (lastSnapshot.phase === 'countdown') {
          const countdown = Math.max(1, Math.ceil(lastSnapshot.countdownMs / 1000));
          if (countdown !== previousCountdown) { previousCountdown = countdown; audio.play('countdown'); }
        }
        const warning = lastSnapshot.phase === 'running' && lastSnapshot.remainingMs <= 5_000
          ? Math.max(1, Math.ceil(lastSnapshot.remainingMs / 1000)) : 0;
        if (warning > 0 && warning !== previousWarning) audio.play('warning');
        previousWarning = warning;
        if (lastSnapshot.phase !== previousPhase || lastSnapshot.phase === 'running' || lastSnapshot.phase === 'countdown') {
          ui.showHud(lastSnapshot, selectedLevelId, activeLevel ?? undefined, activeMode === 'endless' ? endlessElapsedMs + session.elapsedMs : undefined);
        }
        previousPhase = lastSnapshot.phase;
      }
      if (session && session.phase !== 'running' && session.phase !== 'countdown') {
        accumulator = 0;
        pendingClockMs = 0;
      }
    } else if (session.phase === 'paused') {
      pendingPhysicsAction = null;
      accumulator = 0;
      pendingClockMs = 0;
    }
  }

  handleSessionEnd();

  renderer.render(lastSnapshot?.simulation ?? null, session?.transformations.current ?? 'normal', renderSeconds,
    lastSnapshot?.targetForm ?? null, lastSnapshot?.morphProgress ?? 1);
  audio.update(activeLevel?.worldId ?? 'menu', !document.hidden && (!session || session.phase === 'running' || session.phase === 'countdown'));
  frameRequest = window.requestAnimationFrame(frame);
}

let lastFrameTime = performance.now();
applyOptions();
const unlockAudio = (): void => { void audio.unlock().catch(() => undefined); };
document.addEventListener('pointerdown', unlockAudio, { once: true });
document.addEventListener('keydown', unlockAudio, { once: true });
ui.showMenu(storage ? '' : 'Aviso: el navegador bloqueó el guardado local.');
frameRequest = window.requestAnimationFrame(frame);

document.addEventListener('visibilitychange', () => {
  lastFrameTime = performance.now();
  accumulator = 0;
  pendingClockMs = 0;
  if (!document.hidden || !session) return;
  if (session.mode === 'timeTrial' && ['running', 'countdown'].includes(session.phase)) {
    session.invalidate('Ventana no visible: el intento de contrarreloj quedó invalidado.');
    handleSessionEnd();
  } else if (session.phase === 'running') togglePause();
});

window.addEventListener('blur', () => {
  if (!session || !['running', 'countdown'].includes(session.phase)) return;
  if (session.mode === 'timeTrial') {
    session.invalidate('Pérdida de foco: el intento de contrarreloj quedó invalidado.');
    handleSessionEnd();
  } else if (session.phase === 'running') togglePause();
});

window.addEventListener('beforeunload', () => {
  isRunning = false;
  window.cancelAnimationFrame(frameRequest);
  const endingSession = session;
  session = null;
  endingSession?.simulation.dispose();
  inputs.dispose();
  audio.dispose();
  renderer.dispose();
});


