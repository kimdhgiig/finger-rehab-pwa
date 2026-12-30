// iOS Safari 兼容音频提示 + 中文语音播报 + 防熄屏（Wake Lock）

class AudioAndWakeManager {
  constructor() {
    this.ctx = null;
    this.wakeLock = null;
    this.soundEnabled = true;
    this.voiceEnabled = true;
    this.wakeLockEnabled = true;
  }

  configure({ soundEnabled, voiceEnabled, wakeLockEnabled }) {
    this.soundEnabled = !!soundEnabled;
    this.voiceEnabled = !!voiceEnabled;
    this.wakeLockEnabled = !!wakeLockEnabled;
  }

  // 必须在用户点击按钮的同步事件链中调用，解锁 iOS Safari 音频上下文
  unlock() {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        if (!this.ctx) {
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume();
        }
        // 播放一个极短的静音脉冲解锁 Safari
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        gain.gain.value = 0.0001;
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.02);
      }
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        // iOS Safari 需在用户点击手势内做一次静音预热，避免后续语音偶发不出声
        if (!this._ttsPrimed) {
          const primer = new SpeechSynthesisUtterance(' ');
          primer.lang = 'zh-CN';
          primer.volume = 0;
          window.speechSynthesis.speak(primer);
          this._ttsPrimed = true;
        }
      }
    } catch (e) {
      console.warn('Audio unlock skipped:', e);
    }
  }

  playTone(freq, duration = 0.14, volume = 0.18, type = 'sine', delay = 0) {
    if (!this.soundEnabled || !this.ctx) return;
    try {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      const startTime = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch (e) {
      console.warn('Tone error:', e);
    }
  }

  chimeStartWork() {
    this.playTone(587.33, 0.13, 0.18, 'sine', 0);      // D5
    this.playTone(880.0, 0.22, 0.2, 'sine', 0.12);     // A5
  }

  chimeHold() {
    this.playTone(523.25, 0.16, 0.18, 'sine', 0);      // C5
    this.playTone(659.25, 0.24, 0.18, 'sine', 0.14);   // E5
  }

  chimeEccentric() {
    this.playTone(659.25, 0.16, 0.16, 'triangle', 0);
    this.playTone(523.25, 0.24, 0.16, 'triangle', 0.14);
  }

  chimeRest() {
    this.playTone(440.0, 0.22, 0.14, 'sine', 0);       // A4 gentle
  }

  chimeTick() {
    this.playTone(740, 0.06, 0.1, 'sine', 0);
  }

  chimeStepDone() {
    this.playTone(523.25, 0.12, 0.16, 'sine', 0);
    this.playTone(659.25, 0.12, 0.16, 'sine', 0.11);
    this.playTone(783.99, 0.28, 0.2, 'sine', 0.22);
  }

  chimeWorkoutComplete() {
    this.playTone(523.25, 0.14, 0.18, 'sine', 0);
    this.playTone(659.25, 0.14, 0.18, 'sine', 0.14);
    this.playTone(783.99, 0.14, 0.18, 'sine', 0.28);
    this.playTone(1046.5, 0.4, 0.22, 'sine', 0.42);
  }

  speak(text) {
    if (!this.voiceEnabled || !text || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = 1.05;
      utter.pitch = 1.0;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      console.warn('Speech synthesis skipped:', e);
    }
  }

  stopSpeech() {
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch (_) {}
  }

  async requestWakeLock() {
    if (!this.wakeLockEnabled) return false;
    try {
      if ('wakeLock' in navigator) {
        this.wakeLock = await navigator.wakeLock.request('screen');
        return true;
      }
    } catch (e) {
      console.warn('WakeLock unavailable:', e);
    }
    return false;
  }

  async releaseWakeLock() {
    try {
      if (this.wakeLock) {
        await this.wakeLock.release();
        this.wakeLock = null;
      }
    } catch (_) {}
  }
}

export const audioManager = new AudioAndWakeManager();
