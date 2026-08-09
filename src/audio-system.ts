import { createSystem } from '@iwsdk/core';
import { gameState } from './game-system.js';

export class AudioSystem extends createSystem({}) {
  private audioCtx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private initialized = false;
  private musicOscillators: OscillatorNode[] = [];
  private musicInterval: ReturnType<typeof setInterval> | null = null;
  private lastCombo = 0;
  private lastState = 'menu';
  private lastConnectedEdges = 0;
  private lastLives = 3;
  private ambientStarted = false;

  init() {
    this.initAudio();
  }

  private initAudio() {
    try {
      this.audioCtx = new AudioContext();
      this.masterGain = this.audioCtx.createGain();
      this.masterGain.gain.value = 0.3;
      this.masterGain.connect(this.audioCtx.destination);

      this.musicGain = this.audioCtx.createGain();
      this.musicGain.gain.value = 0.15;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.audioCtx.createGain();
      this.sfxGain.gain.value = 0.5;
      this.sfxGain.connect(this.masterGain);

      this.initialized = true;
    } catch { /* audio unavailable */ }
  }

  private ensureContext() {
    if (this.audioCtx?.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.3) {
    if (!this.initialized || !this.audioCtx || !this.sfxGain || !gameState.soundEnabled) return;
    this.ensureContext();

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, this.audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start();
    osc.stop(this.audioCtx.currentTime + duration);
  }

  private playStarSelect() {
    const baseFreq = 440 + gameState.combo * 60;
    this.playTone(baseFreq, 0.3, 'sine', 0.25);
    setTimeout(() => this.playTone(baseFreq * 1.5, 0.2, 'sine', 0.15), 50);
  }

  private playWrongStar() {
    this.playTone(150, 0.3, 'sawtooth', 0.2);
    setTimeout(() => this.playTone(120, 0.25, 'sawtooth', 0.15), 80);
  }

  private playConstellationComplete() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.4, 'sine', 0.25), i * 120);
    });
  }

  private playWaveComplete() {
    const notes = [392, 494, 587, 698, 784, 988, 1175];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.5, 'sine', 0.2), i * 100);
    });
  }

  private playGameOver() {
    const notes = [440, 415, 392, 330, 294];
    notes.forEach((freq, i) => {
      setTimeout(() => this.playTone(freq, 0.6, 'triangle', 0.2), i * 200);
    });
  }

  private playLifeLost() {
    this.playTone(220, 0.5, 'sawtooth', 0.2);
    setTimeout(() => this.playTone(180, 0.4, 'sawtooth', 0.15), 150);
  }

  private startAmbientMusic() {
    if (!this.initialized || !this.audioCtx || !this.musicGain || this.ambientStarted) return;
    this.ensureContext();
    this.ambientStarted = true;

    const fundamentals = [55, 82.5, 110];
    for (const freq of fundamentals) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.08;
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
      this.musicOscillators.push(osc);
    }

    let noteIdx = 0;
    const padNotes = [220, 277.18, 329.63, 440, 369.99, 293.66, 246.94];

    this.musicInterval = setInterval(() => {
      if (!gameState.soundEnabled || !this.audioCtx || !this.musicGain) return;
      const freq = padNotes[noteIdx % padNotes.length];
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, this.audioCtx.currentTime);
      gain.gain.linearRampToValueAtTime(0.06, this.audioCtx.currentTime + 1.5);
      gain.gain.linearRampToValueAtTime(0, this.audioCtx.currentTime + 4);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start();
      osc.stop(this.audioCtx.currentTime + 4.5);
      noteIdx++;
    }, 3000);
  }

  private playTimerUrgency() {
    this.playTone(880, 0.1, 'square', 0.08);
  }

  update(_delta: number, _time: number) {
    if (!this.initialized) return;

    if (!this.ambientStarted && gameState.state === 'playing') {
      this.startAmbientMusic();
    }

    if (this.masterGain) {
      this.masterGain.gain.value = gameState.soundEnabled ? 0.3 : 0;
    }

    if (gameState.state !== this.lastState) {
      if (gameState.state === 'wave_complete') this.playWaveComplete();
      else if (gameState.state === 'game_over') this.playGameOver();
      this.lastState = gameState.state;
    }

    if (gameState.connectedEdges.length > this.lastConnectedEdges) {
      this.playStarSelect();
    }
    if (gameState.connectedEdges.length < this.lastConnectedEdges) {
      // New constellation started
    }
    this.lastConnectedEdges = gameState.connectedEdges.length;

    if (gameState.combo === 0 && this.lastCombo > 0 && gameState.state === 'playing') {
      this.playWrongStar();
    }
    this.lastCombo = gameState.combo;

    if (gameState.lives < this.lastLives && gameState.state === 'playing') {
      this.playLifeLost();
    }
    this.lastLives = gameState.lives;

    if (gameState.state === 'playing' && gameState.timer <= 5 && gameState.timer > 0) {
      const beat = Math.floor(gameState.timer);
      const frac = gameState.timer - beat;
      if (frac > 0.9) {
        this.playTimerUrgency();
      }
    }

    if (gameState.currentConstellation) {
      const totalEdges = gameState.currentConstellation.edges.length;
      if (gameState.connectedEdges.length === totalEdges && this.lastConnectedEdges < totalEdges) {
        this.playConstellationComplete();
      }
    }
  }
}
