import {
  createSystem,
  UIKitMLAsset,
} from '@iwsdk/core';
import { gameState, GameSystem, type GameState } from './game-system.js';

let systemRefs: { gameSystem: GameSystem | null } = { gameSystem: null };

export class UISystem extends createSystem({}) {
  private menuPanel: UIKitMLAsset | null = null;
  private hudPanel: UIKitMLAsset | null = null;
  private orderPanel: UIKitMLAsset | null = null;
  private gameOverPanel: UIKitMLAsset | null = null;
  private settingsPanel: UIKitMLAsset | null = null;
  private wavePanel: UIKitMLAsset | null = null;
  private helpPanel: UIKitMLAsset | null = null;
  private lastState: GameState = 'menu';
  private initialized = false;
  private hudUpdateTimer = 0;

  init() {
    const gs = this.world.getSystem(GameSystem);
    if (gs) systemRefs.gameSystem = gs as unknown as GameSystem;
    this.setupPanels();
  }

  private setupPanels() {
    try {
      this.menuPanel = this.world.requireSceneObject<UIKitMLAsset>('menu-panel');
      this.hudPanel = this.world.requireSceneObject<UIKitMLAsset>('hud-panel');
      this.orderPanel = this.world.requireSceneObject<UIKitMLAsset>('order-panel');
      this.gameOverPanel = this.world.requireSceneObject<UIKitMLAsset>('game-over-panel');
      this.settingsPanel = this.world.requireSceneObject<UIKitMLAsset>('settings-panel');
      this.wavePanel = this.world.requireSceneObject<UIKitMLAsset>('wave-panel');
      this.helpPanel = this.world.requireSceneObject<UIKitMLAsset>('help-panel');
    } catch {
      setTimeout(() => this.setupPanels(), 500);
      return;
    }

    this.wireMenuEvents();
    this.wireGameOverEvents();
    this.wireWaveEvents();
    this.wireSettingsEvents();
    this.wireHelpEvents();

    this.showOnly('menu');
    this.updateMenuPanel();
    this.initialized = true;
  }

  private wireMenuEvents() {
    if (!this.menuPanel || !systemRefs.gameSystem) return;
    const gs = systemRefs.gameSystem;

    this.menuPanel.getElementById('btn-play')?.addEventListener('click', () => {
      gs.startGame();
      this.showOnly('playing');
    });
    this.menuPanel.getElementById('btn-settings')?.addEventListener('click', () => {
      gameState.state = 'settings';
      this.showOnly('settings');
    });
    this.menuPanel.getElementById('btn-help')?.addEventListener('click', () => {
      gameState.state = 'help';
      this.showOnly('help');
    });
  }

  private wireGameOverEvents() {
    if (!this.gameOverPanel || !systemRefs.gameSystem) return;
    const gs = systemRefs.gameSystem;

    this.gameOverPanel.getElementById('btn-replay')?.addEventListener('click', () => {
      gs.startGame();
      this.showOnly('playing');
    });
    this.gameOverPanel.getElementById('btn-menu')?.addEventListener('click', () => {
      gameState.state = 'menu';
      this.showOnly('menu');
      this.updateMenuPanel();
    });
  }

  private wireWaveEvents() {
    if (!this.wavePanel || !systemRefs.gameSystem) return;
    const gs = systemRefs.gameSystem;

    this.wavePanel.getElementById('btn-next')?.addEventListener('click', () => {
      gs.nextWave();
      this.showOnly('playing');
    });
  }

  private wireSettingsEvents() {
    if (!this.settingsPanel) return;

    this.settingsPanel.getElementById('btn-sound')?.addEventListener('click', () => {
      gameState.soundEnabled = !gameState.soundEnabled;
      this.updateSettingsPanel();
    });
    this.settingsPanel.getElementById('btn-bright-up')?.addEventListener('click', () => {
      gameState.starBrightness = Math.min(2.0, gameState.starBrightness + 0.2);
      this.updateSettingsPanel();
    });
    this.settingsPanel.getElementById('btn-bright-down')?.addEventListener('click', () => {
      gameState.starBrightness = Math.max(0.2, gameState.starBrightness - 0.2);
      this.updateSettingsPanel();
    });
    this.settingsPanel.getElementById('btn-back')?.addEventListener('click', () => {
      gameState.state = 'menu';
      this.showOnly('menu');
      this.updateMenuPanel();
    });
  }

  private wireHelpEvents() {
    if (!this.helpPanel) return;
    this.helpPanel.getElementById('btn-back')?.addEventListener('click', () => {
      gameState.state = 'menu';
      this.showOnly('menu');
    });
  }

  private showOnly(mode: string) {
    const panels = [
      { panel: this.menuPanel, show: mode === 'menu' },
      { panel: this.hudPanel, show: mode === 'playing' || mode === 'paused' },
      { panel: this.orderPanel, show: mode === 'playing' },
      { panel: this.gameOverPanel, show: mode === 'game_over' },
      { panel: this.settingsPanel, show: mode === 'settings' },
      { panel: this.wavePanel, show: mode === 'wave_complete' },
      { panel: this.helpPanel, show: mode === 'help' },
    ];

    for (const { panel, show } of panels) {
      if (panel) panel.visible = show;
    }
  }

  private updateMenuPanel() {
    if (!this.menuPanel) return;
    this.menuPanel.getElementById('high-score')?.setProperties({
      text: `HIGH SCORE: ${gameState.highScore}`,
    });
    this.menuPanel.getElementById('rank')?.setProperties({
      text: `${gameState.masteryRank}`,
    });
    this.menuPanel.getElementById('lifetime-stats')?.setProperties({
      text: `${gameState.lifetimeConstellations} constellations | ${gameState.lifetimeGames} games`,
    });
  }

  private updateHUD() {
    if (!this.hudPanel) return;

    this.hudPanel.getElementById('score')?.setProperties({ text: `${gameState.score}` });
    this.hudPanel.getElementById('wave')?.setProperties({ text: `WAVE ${gameState.wave}` });
    this.hudPanel.getElementById('timer')?.setProperties({ text: `${Math.ceil(gameState.timer)}s` });
    this.hudPanel.getElementById('combo')?.setProperties({
      text: gameState.combo > 1 ? `x${gameState.combo}` : '',
    });

    const livesText = '\u2605'.repeat(gameState.lives) + '\u2606'.repeat(Math.max(0, 3 - gameState.lives));
    this.hudPanel.getElementById('lives')?.setProperties({ text: livesText });
  }

  private updateOrderPanel() {
    if (!this.orderPanel || !gameState.currentConstellation) return;
    const c = gameState.currentConstellation;

    this.orderPanel.getElementById('constellation-name')?.setProperties({ text: c.name });
    this.orderPanel.getElementById('star-count')?.setProperties({
      text: `${c.stars.length} stars | ${c.edges.length} connections`,
    });
    this.orderPanel.getElementById('points-value')?.setProperties({ text: `${c.points} pts` });
    this.orderPanel.getElementById('progress')?.setProperties({
      text: `${gameState.connectedEdges.length}/${c.edges.length} connected`,
    });
    this.orderPanel.getElementById('wave-progress')?.setProperties({
      text: `Constellation ${gameState.waveConstellations + 1} of ${gameState.waveTarget}`,
    });
  }

  private updateGameOverPanel() {
    if (!this.gameOverPanel) return;

    this.gameOverPanel.getElementById('final-score')?.setProperties({ text: `${gameState.score}` });
    this.gameOverPanel.getElementById('best-score')?.setProperties({ text: `BEST: ${gameState.highScore}` });
    this.gameOverPanel.getElementById('wave-reached')?.setProperties({
      text: `Wave ${gameState.wave} | ${gameState.constellationsCompleted} constellations`,
    });
    this.gameOverPanel.getElementById('max-combo')?.setProperties({
      text: `Max Combo: x${gameState.maxCombo}`,
    });
    this.gameOverPanel.getElementById('accuracy')?.setProperties({
      text: `Misses: ${gameState.totalMisses}`,
    });
    this.gameOverPanel.getElementById('rank')?.setProperties({ text: gameState.masteryRank });
  }

  private updateWavePanel() {
    if (!this.wavePanel) return;

    this.wavePanel.getElementById('wave-num')?.setProperties({
      text: `WAVE ${gameState.wave} COMPLETE`,
    });
    this.wavePanel.getElementById('score')?.setProperties({ text: `Score: ${gameState.score}` });
    this.wavePanel.getElementById('constellations')?.setProperties({
      text: `${gameState.constellationsCompleted} constellations mapped`,
    });
    this.wavePanel.getElementById('combo-stat')?.setProperties({
      text: `Best combo: x${gameState.maxCombo}`,
    });
  }

  private updateSettingsPanel() {
    if (!this.settingsPanel) return;
    this.settingsPanel.getElementById('sound-status')?.setProperties({
      text: gameState.soundEnabled ? 'ON' : 'OFF',
    });
    this.settingsPanel.getElementById('brightness-val')?.setProperties({
      text: `${Math.round(gameState.starBrightness * 100)}%`,
    });
  }

  update(delta: number) {
    if (!this.initialized) return;

    if (gameState.state !== this.lastState) {
      this.showOnly(gameState.state);

      if (gameState.state === 'game_over') this.updateGameOverPanel();
      else if (gameState.state === 'wave_complete') this.updateWavePanel();
      else if (gameState.state === 'menu') this.updateMenuPanel();
      else if (gameState.state === 'settings') this.updateSettingsPanel();

      this.lastState = gameState.state;
    }

    if (gameState.state === 'playing') {
      this.hudUpdateTimer += delta;
      if (this.hudUpdateTimer > 0.1) {
        this.hudUpdateTimer = 0;
        this.updateHUD();
        this.updateOrderPanel();
      }
    }
  }
}
