// 精确到秒的多阶段康复计时引擎
// 特性：每个新动作进入「待开始（ready）」状态，由用户摆好手势后手动点开始，不抢跑

import { audioManager } from './audio.js';

export class RehabWorkoutEngine {
  constructor(steps, onUpdate, onComplete) {
    this.steps = steps;
    this.onUpdate = onUpdate;
    this.onComplete = onComplete;

    this.stepIdx = 0;
    this.setIdx = 0;       // 0-based
    this.phaseIdx = 0;     // 0-based
    this.phaseRemaining = 0;
    this.phaseTotal = 1;

    this.status = 'ready'; // 'ready' | 'running' | 'paused' | 'done'
    this.startedAt = null;
    this.elapsedSec = 0;
    this._intervalId = null;
    this._lastTickTs = null;
    this._lastWholeSec = null;

    if (this.steps.length > 0) {
      this._loadPhase(0, 0, 0, false);
    }
  }

  get currentStep() {
    return this.steps[this.stepIdx] || null;
  }

  get currentPhase() {
    const step = this.currentStep;
    if (!step) return null;
    return step.phases[this.phaseIdx] || null;
  }

  _loadPhase(stepIdx, setIdx, phaseIdx, announce = true) {
    this.stepIdx = stepIdx;
    this.setIdx = setIdx;
    this.phaseIdx = phaseIdx;

    const step = this.steps[stepIdx];
    if (!step) {
      this.finish();
      return;
    }

    const phase = step.phases[phaseIdx];
    this.phaseTotal = phase.duration;
    this.phaseRemaining = phase.duration;
    this._lastWholeSec = Math.ceil(this.phaseRemaining);

    if (announce) {
      this._announcePhase(step, setIdx, phaseIdx, phase);
    }
    this._emit();
  }

  _announcePhase(step, setIdx, phaseIdx, phase) {
    if (phase.type === 'rest') {
      audioManager.chimeRest();
    } else if (phase.type === 'hold' || phase.type === 'caution') {
      audioManager.chimeHold();
    } else if (phase.type === 'eccentric') {
      audioManager.chimeEccentric();
    } else {
      audioManager.chimeStartWork();
    }

    if (setIdx === 0 && phaseIdx === 0) {
      audioManager.speak(phase.voice || `${step.name}，开始`);
    } else if (step.id === '4A') {
      if (phaseIdx === 0) audioManager.speak(`第${setIdx + 1}组，补压稳住`);
      else if (phaseIdx === 1) audioManager.speak('松手自扛');
      else if (phaseIdx === 2) audioManager.speak('匀速慢放');
      else audioManager.speak('抖松手腕，休息');
    } else if (step.id === '2A') {
      if (phaseIdx === 0) audioManager.speak(`第${setIdx + 1}组，轻拽慢压稳住`);
      else audioManager.speak('慢慢松开休息');
    } else if (step.id === '1C' || step.id === '2B') {
      audioManager.speak(phase.voice || phase.label);
    } else {
      if (phase.type === 'work' && (setIdx === 0 || (setIdx + 1) % 3 === 0 || setIdx === step.sets - 1)) {
        const suffix = setIdx === step.sets - 1 ? '最后一次' : `第${setIdx + 1}次`;
        audioManager.speak(`${suffix}，${phase.voice || '发力'}`);
      } else if (phase.type === 'work') {
        audioManager.speak(phase.voice || '发力');
      } else if (phase.type === 'rest') {
        audioManager.speak(phase.voice || '慢慢伸直放松');
      }
    }
  }

  // 进入某一步的「待开始」状态（停止计时，等用户摆好姿势手动点开始）
  prepareStep(stepIdx, announcePrompt = false) {
    this._stopLoop();
    audioManager.stopSpeech();
    if (stepIdx < 0) stepIdx = 0;
    if (stepIdx >= this.steps.length) {
      this.finish();
      return;
    }
    this.status = 'ready';
    this._loadPhase(stepIdx, 0, 0, false);

    if (announcePrompt && this.currentStep) {
      audioManager.chimeStepDone();
      audioManager.speak(`本步完成。下一步，${this.currentStep.name}，摆好姿势后点开始`);
    }
  }

  start() {
    if (this.status === 'running') return;
    audioManager.unlock();
    audioManager.requestWakeLock();

    const wasReady = this.status === 'ready';
    if (!this.startedAt) this.startedAt = Date.now();
    this.status = 'running';
    this._lastTickTs = performance.now();

    if (wasReady && this.currentStep && this.currentPhase) {
      this._announcePhase(this.currentStep, this.setIdx, this.phaseIdx, this.currentPhase);
    }

    this._startLoop();
    this._emit();
  }

  pause() {
    if (this.status !== 'running') return;
    this.status = 'paused';
    this._stopLoop();
    audioManager.stopSpeech();
    this._emit();
  }

  togglePause() {
    if (this.status === 'running') this.pause();
    else if (this.status === 'paused' || this.status === 'ready') this.start();
  }

  // 切步全部停在「待开始」状态，绝不抢跑计时
  skipStep() {
    if (this.stepIdx + 1 >= this.steps.length) {
      this.finish();
      return;
    }
    this.prepareStep(this.stepIdx + 1, false);
  }

  prevStep() {
    this.prepareStep(Math.max(0, this.stepIdx - 1), false);
  }

  jumpToStep(idx) {
    if (idx < 0 || idx >= this.steps.length) return;
    this.prepareStep(idx, false);
  }

  restartStep() {
    this.prepareStep(this.stepIdx, false);
  }

  addSeconds(delta) {
    this.phaseRemaining = Math.max(1, this.phaseRemaining + delta);
    if (this.phaseRemaining > this.phaseTotal) {
      this.phaseTotal = this.phaseRemaining;
    }
    this._lastWholeSec = Math.ceil(this.phaseRemaining);
    this._emit();
  }

  stop() {
    this._stopLoop();
    audioManager.stopSpeech();
    audioManager.releaseWakeLock();
    this.status = 'ready';
  }

  finish() {
    this._stopLoop();
    this.status = 'done';
    audioManager.chimeWorkoutComplete();
    audioManager.speak('恭喜完成本轮康复训练，记得记录打卡并观察三十分钟内酸痛消退情况');
    audioManager.releaseWakeLock();
    this._emit();
    if (this.onComplete) {
      this.onComplete({ elapsedSec: Math.round(this.elapsedSec) });
    }
  }

  _startLoop() {
    this._stopLoop();
    this._lastTickTs = Date.now();
    this._intervalId = setInterval(() => this._tick(), 150);
  }

  _stopLoop() {
    if (this._intervalId) {
      clearInterval(this._intervalId);
      this._intervalId = null;
    }
  }

  _tick() {
    if (this.status !== 'running') return;
    const now = Date.now();
    // 使用真实墙钟时间差，避免 iOS 切后台或锁屏节流导致长计时（3分/9分/10分）漂移
    const dt = Math.max(0, (now - this._lastTickTs) / 1000);
    this._lastTickTs = now;

    this.elapsedSec += dt;
    this.phaseRemaining -= dt;

    const whole = Math.ceil(this.phaseRemaining);
    if (whole !== this._lastWholeSec) {
      this._lastWholeSec = whole;
      // 倒数最后 2 秒轻柔提示，不催促
      if (this.phaseTotal >= 8 && whole <= 2 && whole >= 1) {
        audioManager.chimeTick();
      }
    }

    if (this.phaseRemaining <= 0) {
      this._advance();
    } else {
      this._emit();
    }
  }

  _advance() {
    const step = this.currentStep;
    if (!step) {
      this.finish();
      return;
    }

    const nextPhase = this.phaseIdx + 1;
    const isLastSet = this.setIdx >= step.sets - 1;
    const nextIsTrailingRest =
      isLastSet &&
      step.sets > 1 &&
      nextPhase === step.phases.length - 1 &&
      step.phases[nextPhase].type === 'rest';

    if (nextPhase < step.phases.length && !nextIsTrailingRest) {
      this._loadPhase(this.stepIdx, this.setIdx, nextPhase, true);
      return;
    }

    const nextSet = this.setIdx + 1;
    if (nextSet < step.sets) {
      this._loadPhase(this.stepIdx, nextSet, 0, true);
      return;
    }

    // 本步结束：自动停在下一步的「待开始（ready）」状态，由用户摆好姿势再手动点开始！
    if (this.stepIdx + 1 < this.steps.length) {
      this.prepareStep(this.stepIdx + 1, true);
    } else {
      this.finish();
    }
  }

  getSnapshot() {
    const step = this.currentStep;
    const phase = this.currentPhase;
    const totalSteps = this.steps.length;
    const stepProgress = totalSteps > 0 ? (this.stepIdx / totalSteps) : 0;
    const phaseProgress = this.phaseTotal > 0 ? 1 - Math.max(0, this.phaseRemaining) / this.phaseTotal : 0;

    return {
      status: this.status,
      stepIdx: this.stepIdx,
      totalSteps,
      step,
      setIdx: this.setIdx,
      totalSets: step ? step.sets : 0,
      phaseIdx: this.phaseIdx,
      totalPhases: step ? step.phases.length : 0,
      phase,
      phaseRemaining: Math.max(0, this.phaseRemaining),
      phaseTotal: this.phaseTotal,
      phaseProgress: Math.min(1, Math.max(0, phaseProgress)),
      overallProgress: Math.min(1, stepProgress + (step ? (this.setIdx / Math.max(1, step.sets)) / totalSteps : 0)),
      elapsedSec: Math.round(this.elapsedSec),
      nextStep: this.steps[this.stepIdx + 1] || null,
    };
  }

  _emit() {
    if (this.onUpdate) {
      this.onUpdate(this.getSnapshot());
    }
  }
}
