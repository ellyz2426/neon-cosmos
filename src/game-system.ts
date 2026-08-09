import {
  createSystem,
  Group,
  Vector3,
  Raycaster,
  MeshBasicMaterial,
  SphereGeometry,
  Mesh,
  Color,
  BufferGeometry,
  LineBasicMaterial,
  Line,
  Float32BufferAttribute,
  CylinderGeometry,
} from '@iwsdk/core';

interface ScorePopup {
  mesh: Mesh;
  velocity: Vector3;
  life: number;
}

interface BurstParticle {
  mesh: Mesh;
  velocity: Vector3;
  life: number;
  maxLife: number;
}

interface ConstellationDef {
  name: string;
  stars: [number, number][];
  edges: [number, number][];
  points: number;
  difficulty: number;
}

const CONSTELLATIONS: ConstellationDef[] = [
  {
    name: 'TRIANGULUM',
    stars: [[0.1, 0.8], [0.25, 1.0], [0.0, 1.05]],
    edges: [[0, 1], [1, 2], [2, 0]],
    points: 100,
    difficulty: 1,
  },
  {
    name: 'CASSIOPEIA',
    stars: [[-0.3, 0.7], [-0.15, 0.85], [0.0, 0.7], [0.15, 0.85], [0.3, 0.7]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
    points: 150,
    difficulty: 1,
  },
  {
    name: 'CYGNUS',
    stars: [[0.5, 0.9], [0.5, 1.1], [0.5, 1.3], [0.35, 1.1], [0.65, 1.1]],
    edges: [[0, 1], [1, 2], [3, 1], [1, 4]],
    points: 150,
    difficulty: 1,
  },
  {
    name: 'LYRA',
    stars: [[-0.5, 0.6], [-0.55, 0.75], [-0.45, 0.75], [-0.55, 0.9], [-0.45, 0.9]],
    edges: [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4]],
    points: 175,
    difficulty: 1,
  },
  {
    name: 'BIG DIPPER',
    stars: [[0.8, 0.5], [0.7, 0.55], [0.6, 0.52], [0.5, 0.55], [0.45, 0.65], [0.55, 0.7], [0.45, 0.73]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]],
    points: 200,
    difficulty: 2,
  },
  {
    name: 'ORION',
    stars: [[-0.1, 1.4], [0.15, 1.35], [0.0, 1.2], [0.05, 1.18], [0.1, 1.2], [-0.05, 1.05], [0.18, 1.0]],
    edges: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [5, 6]],
    points: 250,
    difficulty: 2,
  },
  {
    name: 'LEO',
    stars: [[-0.7, 1.3], [-0.6, 1.4], [-0.5, 1.35], [-0.55, 1.2], [-0.45, 1.15], [-0.35, 1.2]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5]],
    points: 200,
    difficulty: 2,
  },
  {
    name: 'SCORPIUS',
    stars: [[0.7, 1.4], [0.65, 1.3], [0.6, 1.2], [0.55, 1.1], [0.5, 1.05], [0.45, 1.1], [0.4, 1.15], [0.42, 1.05]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [4, 7]],
    points: 250,
    difficulty: 2,
  },
  {
    name: 'CORONA',
    stars: [[-0.8, 0.85], [-0.7, 0.78], [-0.6, 0.75], [-0.5, 0.78], [-0.4, 0.85], [-0.45, 0.95], [-0.75, 0.95]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 0]],
    points: 250,
    difficulty: 3,
  },
  {
    name: 'AQUILA',
    stars: [[0.9, 0.8], [0.85, 0.9], [0.8, 1.0], [0.75, 0.9], [0.7, 0.8]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
    points: 150,
    difficulty: 1,
  },
  {
    name: 'DRACO',
    stars: [[-0.3, 0.4], [-0.2, 0.45], [-0.1, 0.4], [-0.05, 0.5], [0.05, 0.55], [0.15, 0.5], [0.25, 0.55], [0.2, 0.45]],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7]],
    points: 300,
    difficulty: 3,
  },
  {
    name: 'GEMINI',
    stars: [[0.3, 1.5], [0.35, 1.4], [0.3, 1.3], [0.25, 1.2], [0.45, 1.5], [0.4, 1.4], [0.45, 1.3], [0.5, 1.2]],
    edges: [[0, 1], [1, 2], [2, 3], [4, 5], [5, 6], [6, 7], [1, 5]],
    points: 275,
    difficulty: 3,
  },
];

const SKY_RADIUS = 18;
const STAR_INTERACT_RADIUS = 0.35;
const WAVE_TIME_BASE = 45;
const WAVE_TIME_PER_LEVEL = -3;
const MIN_WAVE_TIME = 20;

export type GameState = 'menu' | 'playing' | 'wave_complete' | 'game_over' | 'paused' | 'settings' | 'help';

export const gameState = {
  state: 'menu' as GameState,
  score: 0,
  highScore: 0,
  wave: 0,
  lives: 3,
  combo: 0,
  maxCombo: 0,
  timer: 0,
  maxTimer: 0,
  misses: 0,
  totalMisses: 0,
  constellationsCompleted: 0,
  currentConstellation: null as ConstellationDef | null,
  currentStarIndex: 0,
  connectedEdges: [] as number[],
  totalConstellations: 0,
  waveConstellations: 0,
  waveTarget: 1,
  bestWave: 0,
  soundEnabled: true,
  starBrightness: 1.0,
  masteryRank: '',
  masteryTier: 0,
  lifetimeScore: 0,
  lifetimeConstellations: 0,
  lifetimeGames: 0,
};

function loadStats() {
  try {
    const saved = localStorage.getItem('neon-cosmos-stats');
    if (saved) {
      const data = JSON.parse(saved);
      gameState.highScore = data.highScore || 0;
      gameState.bestWave = data.bestWave || 0;
      gameState.lifetimeScore = data.lifetimeScore || 0;
      gameState.lifetimeConstellations = data.lifetimeConstellations || 0;
      gameState.lifetimeGames = data.lifetimeGames || 0;
    }
  } catch { /* ignore */ }
  updateMasteryRank();
}

function saveStats() {
  try {
    localStorage.setItem('neon-cosmos-stats', JSON.stringify({
      highScore: gameState.highScore,
      bestWave: gameState.bestWave,
      lifetimeScore: gameState.lifetimeScore,
      lifetimeConstellations: gameState.lifetimeConstellations,
      lifetimeGames: gameState.lifetimeGames,
    }));
  } catch { /* ignore */ }
}

function updateMasteryRank() {
  const total = gameState.lifetimeConstellations;
  const tiers = [
    { name: 'Stargazer', min: 0 },
    { name: 'Astronomer', min: 15 },
    { name: 'Navigator', min: 40 },
    { name: 'Cartographer', min: 80 },
    { name: 'Sage', min: 150 },
    { name: 'Celestial Master', min: 250 },
    { name: 'Cosmic Oracle', min: 400 },
  ];
  let rank = tiers[0];
  let tier = 0;
  for (let i = tiers.length - 1; i >= 0; i--) {
    if (total >= tiers[i].min) {
      rank = tiers[i];
      tier = i;
      break;
    }
  }
  gameState.masteryRank = rank.name;
  gameState.masteryTier = tier;
}

function sphereToWorld(theta: number, phi: number): Vector3 {
  const x = SKY_RADIUS * Math.sin(phi) * Math.cos(theta * 3);
  const y = SKY_RADIUS * Math.cos(phi) * 0.7 + 5;
  const z = SKY_RADIUS * Math.sin(phi) * Math.sin(theta * 3);
  return new Vector3(x, y, z);
}

interface StarObj {
  mesh: Mesh;
  glowMesh: Mesh;
  worldPos: Vector3;
  constellationStarIdx: number;
  isSelected: boolean;
  pulsePhase: number;
}

interface ConstellationLine {
  line: Line;
}

export class GameSystem extends createSystem({}) {
  private starGroup!: Group;
  private lineGroup!: Group;
  private bgStarGroup!: Group;
  private targetStars: StarObj[] = [];
  private constellationLines: ConstellationLine[] = [];
  private raycaster = new Raycaster();
  private usedConstellations: Set<number> = new Set();
  private initialized = false;
  private selectionCooldown = 0;
  private canvasClickBound = false;
  private pendingClick = false;
  private lastSelectAction = false;
  private scorePopups: ScorePopup[] = [];
  private burstParticles: BurstParticle[] = [];
  private popupGroup!: Group;
  private burstGroup!: Group;
  private crosshairMesh!: Mesh;
  private crosshairGlow!: Mesh;
  private pointingAtStar = false;

  init() {
    loadStats();

    this.starGroup = new Group();
    this.starGroup.name = 'TargetStars';
    this.scene.add(this.starGroup);

    this.lineGroup = new Group();
    this.lineGroup.name = 'ConstellationLines';
    this.scene.add(this.lineGroup);

    this.bgStarGroup = new Group();
    this.bgStarGroup.name = 'BackgroundStars';
    this.scene.add(this.bgStarGroup);

    this.createBackgroundStars();

    // Score popup container
    this.popupGroup = new Group();
    this.popupGroup.name = 'ScorePopups';
    this.scene.add(this.popupGroup);

    // Burst particle container
    this.burstGroup = new Group();
    this.burstGroup.name = 'BurstParticles';
    this.scene.add(this.burstGroup);

    // Crosshair/aim indicator
    const crossGeo = new SphereGeometry(0.12, 12, 12);
    const crossMat = new MeshBasicMaterial({
      color: 0x44aaff,
      transparent: true,
      opacity: 0,
    });
    this.crosshairMesh = new Mesh(crossGeo, crossMat);
    this.crosshairMesh.name = 'Crosshair';
    this.scene.add(this.crosshairMesh);

    const crossGlowGeo = new SphereGeometry(0.2, 12, 12);
    const crossGlowMat = new MeshBasicMaterial({
      color: 0x2266cc,
      transparent: true,
      opacity: 0,
    });
    this.crosshairGlow = new Mesh(crossGlowGeo, crossGlowMat);
    this.scene.add(this.crosshairGlow);

    // Bind canvas click for browser mode
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', () => {
      this.pendingClick = true;
    });
    this.canvasClickBound = true;

    this.initialized = true;
  }

  private createBackgroundStars() {
    const starMat = new MeshBasicMaterial({ color: 0xffffff });
    const starGeo = new SphereGeometry(0.04, 4, 4);

    for (let i = 0; i < 300; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = SKY_RADIUS + (Math.random() - 0.5) * 4;

      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = Math.abs(r * Math.cos(phi)) * 0.8 + 2;
      const z = r * Math.sin(phi) * Math.sin(theta);

      const mat = starMat.clone();
      mat.color = new Color().setHSL(0.15 + Math.random() * 0.15, 0.1, 0.5 + Math.random() * 0.5);
      const star = new Mesh(starGeo, mat);
      star.position.set(x, y, z);
      star.scale.setScalar(0.3 + Math.random() * 1.2);
      this.bgStarGroup.add(star);
    }
  }

  startGame() {
    gameState.state = 'playing';
    gameState.score = 0;
    gameState.wave = 0;
    gameState.lives = 3;
    gameState.combo = 0;
    gameState.maxCombo = 0;
    gameState.misses = 0;
    gameState.totalMisses = 0;
    gameState.constellationsCompleted = 0;
    gameState.totalConstellations = 0;
    gameState.lifetimeGames++;
    this.usedConstellations.clear();
    this.startWave();
  }

  private startWave() {
    gameState.wave++;
    gameState.waveConstellations = 0;
    gameState.waveTarget = Math.min(1 + Math.floor((gameState.wave - 1) / 2), 4);
    this.nextConstellation();
  }

  private nextConstellation() {
    this.clearStars();
    this.clearLines();

    const maxDiff = Math.min(1 + Math.floor((gameState.wave - 1) / 3), 3);
    const available = CONSTELLATIONS
      .map((c, i) => ({ c, i }))
      .filter(({ i }) => !this.usedConstellations.has(i))
      .filter(({ c }) => c.difficulty <= maxDiff);

    if (available.length === 0) {
      this.usedConstellations.clear();
      this.nextConstellation();
      return;
    }

    const pick = available[Math.floor(Math.random() * available.length)];
    this.usedConstellations.add(pick.i);
    gameState.currentConstellation = pick.c;
    gameState.currentStarIndex = 0;
    gameState.connectedEdges = [];
    gameState.misses = 0;

    const waveTime = Math.max(MIN_WAVE_TIME, WAVE_TIME_BASE + gameState.wave * WAVE_TIME_PER_LEVEL);
    gameState.maxTimer = waveTime;
    gameState.timer = waveTime;

    this.spawnConstellationStars(pick.c);
    gameState.totalConstellations++;
  }

  private spawnConstellationStars(def: ConstellationDef) {
    const starGeo = new SphereGeometry(STAR_INTERACT_RADIUS, 16, 16);
    const glowGeo = new SphereGeometry(STAR_INTERACT_RADIUS * 1.8, 16, 16);

    for (let i = 0; i < def.stars.length; i++) {
      const [theta, phi] = def.stars[i];
      const worldPos = sphereToWorld(theta, phi);

      const starMat = new MeshBasicMaterial({ color: new Color(0.4, 0.6, 1.0) });
      const mesh = new Mesh(starGeo, starMat);
      mesh.position.copy(worldPos);
      mesh.name = `star-${i}`;

      const glowMat = new MeshBasicMaterial({
        color: new Color(0.2, 0.3, 0.8),
        transparent: true,
        opacity: 0.3,
      });
      const glowMesh = new Mesh(glowGeo, glowMat);
      glowMesh.position.copy(worldPos);

      this.starGroup.add(mesh);
      this.starGroup.add(glowMesh);

      this.targetStars.push({
        mesh, glowMesh, worldPos,
        constellationStarIdx: i,
        isSelected: false,
        pulsePhase: Math.random() * Math.PI * 2,
      });
    }

    for (let i = 0; i < def.edges.length; i++) {
      const [a, b] = def.edges[i];
      const posA = sphereToWorld(def.stars[a][0], def.stars[a][1]);
      const posB = sphereToWorld(def.stars[b][0], def.stars[b][1]);

      const geo = new BufferGeometry();
      geo.setAttribute('position', new Float32BufferAttribute([
        posA.x, posA.y, posA.z, posB.x, posB.y, posB.z,
      ], 3));

      const lineMat = new LineBasicMaterial({
        color: new Color(0.3, 0.7, 1.0),
        transparent: true,
        opacity: 0,
      });
      const line = new Line(geo, lineMat);
      this.lineGroup.add(line);
      this.constellationLines.push({ line });
    }
  }

  private clearStars() {
    for (const star of this.targetStars) {
      this.starGroup.remove(star.mesh);
      this.starGroup.remove(star.glowMesh);
      star.mesh.geometry.dispose();
      (star.mesh.material as MeshBasicMaterial).dispose();
      star.glowMesh.geometry.dispose();
      (star.glowMesh.material as MeshBasicMaterial).dispose();
    }
    this.targetStars = [];
  }

  private clearLines() {
    for (const cl of this.constellationLines) {
      this.lineGroup.remove(cl.line);
      cl.line.geometry.dispose();
      (cl.line.material as LineBasicMaterial).dispose();
    }
    this.constellationLines = [];
  }

  private handleStarSelection() {
    if (!gameState.currentConstellation) return;
    if (this.selectionCooldown > 0) return;

    const cam = this.camera;
    const dir = new Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    this.raycaster.set(cam.position, dir);

    const meshes = this.targetStars
      .filter(s => !s.isSelected)
      .map(s => s.mesh);

    if (meshes.length === 0) return;

    const intersects = this.raycaster.intersectObjects(meshes, false);
    if (intersects.length > 0) {
      const hitMesh = intersects[0].object as Mesh;
      const star = this.targetStars.find(s => s.mesh === hitMesh);
      if (star) this.selectStar(star);
    }
  }

  private selectStar(star: StarObj) {
    if (!gameState.currentConstellation) return;
    if (star.isSelected) return;

    const def = gameState.currentConstellation;
    const idx = star.constellationStarIdx;
    const isFirstStar = !this.targetStars.some(s => s.isSelected);
    let isValid = false;

    if (isFirstStar) {
      isValid = true;
    } else {
      for (let i = 0; i < def.edges.length; i++) {
        if (gameState.connectedEdges.includes(i)) continue;
        const [a, b] = def.edges[i];
        const otherIdx = a === idx ? b : b === idx ? a : -1;
        if (otherIdx >= 0) {
          const otherStar = this.targetStars.find(s => s.constellationStarIdx === otherIdx && s.isSelected);
          if (otherStar) {
            isValid = true;
            gameState.connectedEdges.push(i);
            this.revealLine(i);
            break;
          }
        }
      }
    }

    if (isValid) {
      star.isSelected = true;
      gameState.currentStarIndex++;
      gameState.combo++;
      if (gameState.combo > gameState.maxCombo) gameState.maxCombo = gameState.combo;
      this.selectionCooldown = 0.3;

      (star.mesh.material as MeshBasicMaterial).color.set(0xffd700);
      (star.glowMesh.material as MeshBasicMaterial).color.set(0xffa500);
      (star.glowMesh.material as MeshBasicMaterial).opacity = 0.6;

      const timeBonus = Math.floor(gameState.timer / gameState.maxTimer * 50);
      const comboBonus = Math.min(gameState.combo * 10, 100);
      const points = 20 + timeBonus + comboBonus;
      gameState.score += points;
      gameState.lifetimeScore += points;

      // Visual effects
      this.spawnScorePopup(star.worldPos, points);
      this.spawnBurst(star.worldPos, 6, new Color(0.3, 0.7, 1.0));

      if (gameState.connectedEdges.length >= def.edges.length) {
        this.completeConstellation();
      }
    } else {
      gameState.combo = 0;
      gameState.misses++;
      gameState.totalMisses++;
      this.selectionCooldown = 0.5;

      const origColor = (star.mesh.material as MeshBasicMaterial).color.clone();
      (star.mesh.material as MeshBasicMaterial).color.set(0xff0000);
      setTimeout(() => {
        if (star.mesh && star.mesh.parent) {
          (star.mesh.material as MeshBasicMaterial).color.copy(origColor);
        }
      }, 300);
    }
  }

  private revealLine(edgeIdx: number) {
    const cl = this.constellationLines[edgeIdx];
    if (cl) {
      (cl.line.material as LineBasicMaterial).opacity = 1.0;
      (cl.line.material as LineBasicMaterial).color.set(0x00ccff);
    }
  }

  private spawnScorePopup(position: Vector3, points: number) {
    const geo = new SphereGeometry(0.15, 6, 6);
    const hue = points > 50 ? 0.12 : 0.55; // gold for big, blue for small
    const mat = new MeshBasicMaterial({
      color: new Color().setHSL(hue, 0.8, 0.6),
      transparent: true,
      opacity: 0.9,
    });
    const mesh = new Mesh(geo, mat);
    mesh.position.copy(position);
    this.popupGroup.add(mesh);
    this.scorePopups.push({
      mesh,
      velocity: new Vector3(
        (Math.random() - 0.5) * 0.5,
        1.5 + Math.random(),
        (Math.random() - 0.5) * 0.5,
      ),
      life: 1.2,
    });
  }

  private spawnBurst(position: Vector3, count: number, colorBase: Color) {
    const geo = new SphereGeometry(0.06, 4, 4);
    for (let i = 0; i < count; i++) {
      const mat = new MeshBasicMaterial({
        color: colorBase.clone().offsetHSL(Math.random() * 0.1 - 0.05, 0, Math.random() * 0.2),
        transparent: true,
        opacity: 0.8,
      });
      const mesh = new Mesh(geo, mat);
      mesh.position.copy(position);
      this.burstGroup.add(mesh);

      const speed = 2 + Math.random() * 3;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      this.burstParticles.push({
        mesh,
        velocity: new Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.sin(phi) * Math.sin(theta) * speed,
          Math.cos(phi) * speed,
        ),
        life: 1.0 + Math.random() * 0.5,
        maxLife: 1.0 + Math.random() * 0.5,
      });
    }
  }

  private completeConstellation() {
    gameState.constellationsCompleted++;
    gameState.lifetimeConstellations++;
    gameState.waveConstellations++;
    updateMasteryRank();

    const completionBonus = gameState.currentConstellation!.points;
    const perfectBonus = gameState.misses === 0 ? 100 : 0;
    gameState.score += completionBonus + perfectBonus;
    gameState.lifetimeScore += completionBonus + perfectBonus;

    for (const cl of this.constellationLines) {
      (cl.line.material as LineBasicMaterial).opacity = 1.0;
      (cl.line.material as LineBasicMaterial).color.set(0x00ffaa);
    }

    // Burst all stars with celebration particles
    for (const star of this.targetStars) {
      this.spawnBurst(star.worldPos, 10, new Color(0.2, 1.0, 0.5));
    }

    if (gameState.waveConstellations >= gameState.waveTarget) {
      setTimeout(() => {
        if (gameState.wave > gameState.bestWave) gameState.bestWave = gameState.wave;
        gameState.highScore = Math.max(gameState.highScore, gameState.score);
        saveStats();
        gameState.state = 'wave_complete';
      }, 1200);
    } else {
      setTimeout(() => { this.nextConstellation(); }, 1500);
    }
  }

  nextWave() {
    this.startWave();
    gameState.state = 'playing';
  }

  private handleTimeout() {
    gameState.lives--;
    gameState.combo = 0;
    if (gameState.lives <= 0) {
      this.gameOver();
    } else {
      this.nextConstellation();
    }
  }

  private gameOver() {
    gameState.highScore = Math.max(gameState.highScore, gameState.score);
    if (gameState.wave > gameState.bestWave) gameState.bestWave = gameState.wave;
    saveStats();
    this.clearStars();
    this.clearLines();
    gameState.state = 'game_over';
  }

  update(delta: number, time: number) {
    if (!this.initialized) return;

    if (this.selectionCooldown > 0) {
      this.selectionCooldown -= delta;
    }

    // Background stars twinkling
    const bgChildren = this.bgStarGroup.children;
    for (let i = 0; i < bgChildren.length; i++) {
      const star = bgChildren[i] as Mesh;
      const mat = star.material as MeshBasicMaterial;
      const twinkle = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(time * 2 + i * 0.7));
      mat.opacity = twinkle * gameState.starBrightness;
      mat.transparent = true;
    }

    if (gameState.state !== 'playing') return;

    // Timer
    gameState.timer -= delta;
    if (gameState.timer <= 0) {
      gameState.timer = 0;
      this.handleTimeout();
      return;
    }

    // Animate target stars
    for (const star of this.targetStars) {
      if (star.isSelected) continue;
      const pulse = 0.7 + 0.3 * Math.sin(time * 3 + star.pulsePhase);
      (star.mesh.material as MeshBasicMaterial).color.setHSL(0.6, 0.7, 0.3 + 0.4 * pulse);
      (star.glowMesh.material as MeshBasicMaterial).opacity = 0.15 + 0.2 * pulse;
      star.glowMesh.scale.setScalar(1.0 + 0.2 * Math.sin(time * 2 + star.pulsePhase));
    }

    // Animate connected lines
    for (let i = 0; i < this.constellationLines.length; i++) {
      if (gameState.connectedEdges.includes(i)) {
        const mat = this.constellationLines[i].line.material as LineBasicMaterial;
        const glow = 0.7 + 0.3 * Math.sin(time * 4 + i);
        mat.color.setHSL(0.55, 0.8, 0.4 + 0.2 * glow);
      }
    }

    // Handle input
    const selectDown = this.input.actions.getButtonDown('interaction.select');
    if ((selectDown && !this.lastSelectAction) || this.pendingClick) {
      this.pendingClick = false;
      this.handleStarSelection();
    }
    this.lastSelectAction = selectDown;

    // Update crosshair position based on camera look direction
    this.updateCrosshair();

    // Update score popups
    for (let i = this.scorePopups.length - 1; i >= 0; i--) {
      const sp = this.scorePopups[i];
      sp.life -= delta;
      sp.mesh.position.add(sp.velocity.clone().multiplyScalar(delta));
      sp.velocity.y -= delta * 2; // gravity
      (sp.mesh.material as MeshBasicMaterial).opacity = Math.max(0, sp.life / 1.2);
      sp.mesh.scale.setScalar(0.5 + (1 - sp.life / 1.2) * 0.5);

      if (sp.life <= 0) {
        this.popupGroup.remove(sp.mesh);
        sp.mesh.geometry.dispose();
        (sp.mesh.material as MeshBasicMaterial).dispose();
        this.scorePopups.splice(i, 1);
      }
    }

    // Update burst particles
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const bp = this.burstParticles[i];
      bp.life -= delta;
      bp.mesh.position.add(bp.velocity.clone().multiplyScalar(delta));
      bp.velocity.multiplyScalar(0.96); // drag
      const ratio = bp.life / bp.maxLife;
      (bp.mesh.material as MeshBasicMaterial).opacity = ratio * 0.8;
      bp.mesh.scale.setScalar(ratio);

      if (bp.life <= 0) {
        this.burstGroup.remove(bp.mesh);
        bp.mesh.geometry.dispose();
        (bp.mesh.material as MeshBasicMaterial).dispose();
        this.burstParticles.splice(i, 1);
      }
    }
  }

  private updateCrosshair() {
    const cam = this.camera;
    const dir = new Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
    const aimPos = cam.position.clone().add(dir.multiplyScalar(15));
    this.crosshairMesh.position.copy(aimPos);
    this.crosshairGlow.position.copy(aimPos);

    // Check if pointing at a target star
    this.raycaster.set(cam.position, new Vector3(0, 0, -1).applyQuaternion(cam.quaternion));
    const meshes = this.targetStars.filter(s => !s.isSelected).map(s => s.mesh);
    const intersects = this.raycaster.intersectObjects(meshes, false);

    if (intersects.length > 0 && gameState.state === 'playing') {
      (this.crosshairMesh.material as MeshBasicMaterial).opacity = 0.7;
      (this.crosshairMesh.material as MeshBasicMaterial).color.set(0xffdd44);
      (this.crosshairGlow.material as MeshBasicMaterial).opacity = 0.3;
      this.crosshairMesh.scale.setScalar(1.5);
      this.pointingAtStar = true;
    } else {
      (this.crosshairMesh.material as MeshBasicMaterial).opacity = gameState.state === 'playing' ? 0.3 : 0;
      (this.crosshairMesh.material as MeshBasicMaterial).color.set(0x44aaff);
      (this.crosshairGlow.material as MeshBasicMaterial).opacity = 0;
      this.crosshairMesh.scale.setScalar(1.0);
      this.pointingAtStar = false;
    }
  }
}
