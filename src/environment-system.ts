import {
  createSystem,
  World,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  RingGeometry,
  CylinderGeometry,
  TorusGeometry,
  Color,
  DoubleSide,
  Vector3,
  BoxGeometry,
} from '@iwsdk/core';
import { gameState } from './game-system.js';

interface ShootingStar {
  mesh: Mesh;
  trail: Mesh;
  velocity: Vector3;
  life: number;
  maxLife: number;
}

export class EnvironmentSystem extends createSystem({}) {
  private envGroup!: Group;
  private nebulae: Mesh[] = [];
  private shootingStars: ShootingStar[] = [];
  private shootingStarTimer = 0;
  private planetGroup!: Group;
  private platformGlow!: Mesh;
  private initialized = false;

  init() {
    this.envGroup = new Group();
    this.envGroup.name = 'Environment';
    this.scene.add(this.envGroup);

    this.createPlatform();
    this.createNebulae();
    this.createPlanet();
    this.createTelescope();
    this.createRailing();
    this.createAmbientParticles();
    this.initialized = true;
  }

  private createPlatform() {
    const platformGeo = new CylinderGeometry(5, 5.2, 0.3, 32);
    const platformMat = new MeshStandardMaterial({
      color: 0x0a0a1a,
      metalness: 0.8,
      roughness: 0.3,
    });
    const platform = new Mesh(platformGeo, platformMat);
    platform.position.set(0, -0.15, 0);
    platform.receiveShadow = true;
    this.envGroup.add(platform);

    // Star chart circles on platform
    for (let i = 1; i <= 4; i++) {
      const ringGeo = new TorusGeometry(i * 1.2, 0.015, 8, 64);
      const ringMat = new MeshBasicMaterial({
        color: new Color(0.08, 0.2, 0.5),
        transparent: true,
        opacity: 0.35,
      });
      const ring = new Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.01;
      this.envGroup.add(ring);
    }

    // Radial lines on platform (like a star chart)
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2;
      const lineGeo = new BoxGeometry(0.01, 0.005, 4.5);
      const lineMat = new MeshBasicMaterial({
        color: new Color(0.06, 0.15, 0.4),
        transparent: true,
        opacity: 0.25,
      });
      const lineMesh = new Mesh(lineGeo, lineMat);
      lineMesh.position.set(0, 0.005, 0);
      lineMesh.rotation.y = angle;
      this.envGroup.add(lineMesh);
    }

    const edgeGeo = new TorusGeometry(5.1, 0.05, 8, 64);
    const edgeMat = new MeshBasicMaterial({
      color: 0x00aaff,
      transparent: true,
      opacity: 0.6,
    });
    this.platformGlow = new Mesh(edgeGeo, edgeMat);
    this.platformGlow.rotation.x = -Math.PI / 2;
    this.platformGlow.position.y = 0.02;
    this.envGroup.add(this.platformGlow);

    const directions = [
      { angle: 0, label: 'N' },
      { angle: Math.PI / 2, label: 'E' },
      { angle: Math.PI, label: 'S' },
      { angle: -Math.PI / 2, label: 'W' },
    ];
    for (const dir of directions) {
      const markerGeo = new BoxGeometry(0.15, 0.02, 0.5);
      const markerMat = new MeshBasicMaterial({
        color: dir.label === 'N' ? 0xff4444 : 0x3366aa,
        transparent: true,
        opacity: 0.6,
      });
      const marker = new Mesh(markerGeo, markerMat);
      marker.position.set(
        Math.sin(dir.angle) * 4.5,
        0.02,
        Math.cos(dir.angle) * 4.5,
      );
      marker.rotation.y = -dir.angle;
      this.envGroup.add(marker);
    }
  }

  private createNebulae() {
    const nebulaColors = [
      new Color(0.3, 0.1, 0.5),
      new Color(0.1, 0.2, 0.5),
      new Color(0.4, 0.1, 0.3),
      new Color(0.1, 0.4, 0.3),
    ];

    for (let i = 0; i < 6; i++) {
      const size = 3 + Math.random() * 5;
      const geo = new SphereGeometry(size, 16, 16);
      const mat = new MeshBasicMaterial({
        color: nebulaColors[i % nebulaColors.length],
        transparent: true,
        opacity: 0.08,
        side: DoubleSide,
      });
      const nebula = new Mesh(geo, mat);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * 0.6 + 0.3;
      const r = 15 + Math.random() * 8;
      nebula.position.set(
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.cos(phi) * 0.5 + 8,
        r * Math.sin(phi) * Math.sin(theta),
      );

      this.envGroup.add(nebula);
      this.nebulae.push(nebula);
    }
  }

  private createPlanet() {
    this.planetGroup = new Group();
    this.planetGroup.name = 'Planet';

    const planetGeo = new SphereGeometry(2.5, 32, 32);
    const planetMat = new MeshStandardMaterial({
      color: 0xccaa66,
      metalness: 0.1,
      roughness: 0.8,
      emissive: 0x332211,
      emissiveIntensity: 0.3,
    });
    const planet = new Mesh(planetGeo, planetMat);
    this.planetGroup.add(planet);

    const ringGeo = new RingGeometry(3.5, 5, 64);
    const ringMat = new MeshBasicMaterial({
      color: 0xddcc88,
      transparent: true,
      opacity: 0.5,
      side: DoubleSide,
    });
    const ring = new Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.35;
    this.planetGroup.add(ring);

    const innerRingGeo = new RingGeometry(3.0, 3.4, 64);
    const innerRingMat = new MeshBasicMaterial({
      color: 0xaa9966,
      transparent: true,
      opacity: 0.3,
      side: DoubleSide,
    });
    const innerRing = new Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI * 0.35;
    this.planetGroup.add(innerRing);

    this.planetGroup.position.set(-20, 15, -25);
    this.envGroup.add(this.planetGroup);
  }

  private createTelescope() {
    const telescopeGroup = new Group();
    telescopeGroup.name = 'Telescope';

    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * Math.PI * 2;
      const legGeo = new CylinderGeometry(0.03, 0.03, 1.2, 6);
      const legMat = new MeshStandardMaterial({
        color: 0x333344,
        metalness: 0.8,
        roughness: 0.3,
      });
      const leg = new Mesh(legGeo, legMat);
      leg.position.set(Math.sin(angle) * 0.3, 0.6, Math.cos(angle) * 0.3);
      leg.rotation.z = Math.sin(angle) * 0.15;
      leg.rotation.x = Math.cos(angle) * 0.15;
      telescopeGroup.add(leg);
    }

    const tubeGeo = new CylinderGeometry(0.08, 0.06, 0.8, 12);
    const tubeMat = new MeshStandardMaterial({
      color: 0x2a2a3a,
      metalness: 0.9,
      roughness: 0.2,
    });
    const tube = new Mesh(tubeGeo, tubeMat);
    tube.position.set(0, 1.2, 0);
    tube.rotation.x = -0.4;
    tube.rotation.z = 0.2;
    telescopeGroup.add(tube);

    const eyepieceGeo = new CylinderGeometry(0.04, 0.05, 0.15, 8);
    const eyepiece = new Mesh(eyepieceGeo, tubeMat.clone());
    eyepiece.position.set(0.05, 1.1, 0.15);
    eyepiece.rotation.x = 0.8;
    telescopeGroup.add(eyepiece);

    const lensGeo = new SphereGeometry(0.06, 12, 12);
    const lensMat = new MeshBasicMaterial({
      color: 0x4488ff,
      transparent: true,
      opacity: 0.5,
    });
    const lens = new Mesh(lensGeo, lensMat);
    lens.position.set(-0.05, 1.35, -0.2);
    telescopeGroup.add(lens);

    telescopeGroup.position.set(3.5, 0, -1);
    telescopeGroup.rotation.y = -0.3;
    this.envGroup.add(telescopeGroup);
  }

  private createRailing() {
    const railingGroup = new Group();
    railingGroup.name = 'Railing';

    const postCount = 16;
    for (let i = 0; i < postCount; i++) {
      const angle = (i / postCount) * Math.PI * 2;
      const r = 4.8;

      const postGeo = new CylinderGeometry(0.03, 0.03, 1.0, 6);
      const postMat = new MeshStandardMaterial({
        color: 0x1a1a2e,
        metalness: 0.8,
        roughness: 0.3,
      });
      const post = new Mesh(postGeo, postMat);
      post.position.set(Math.sin(angle) * r, 0.5, Math.cos(angle) * r);
      railingGroup.add(post);

      const capGeo = new SphereGeometry(0.05, 8, 8);
      const capMat = new MeshBasicMaterial({
        color: 0x2244aa,
        transparent: true,
        opacity: 0.7,
      });
      const cap = new Mesh(capGeo, capMat);
      cap.position.set(Math.sin(angle) * r, 1.0, Math.cos(angle) * r);
      railingGroup.add(cap);
    }

    this.envGroup.add(railingGroup);
  }

  private createAmbientParticles() {
    const particleGeo = new SphereGeometry(0.02, 4, 4);

    for (let i = 0; i < 50; i++) {
      const mat = new MeshBasicMaterial({
        color: new Color().setHSL(0.6 + Math.random() * 0.2, 0.5, 0.5),
        transparent: true,
        opacity: 0.3 + Math.random() * 0.3,
      });
      const particle = new Mesh(particleGeo, mat);
      particle.position.set(
        (Math.random() - 0.5) * 10,
        0.5 + Math.random() * 5,
        (Math.random() - 0.5) * 10,
      );
      particle.name = `ambient-particle-${i}`;
      this.envGroup.add(particle);
    }
  }

  private spawnShootingStar() {
    const geo = new SphereGeometry(0.08, 8, 8);
    const mat = new MeshBasicMaterial({ color: 0xffffff });
    const mesh = new Mesh(geo, mat);

    const theta = Math.random() * Math.PI * 2;
    const startY = 10 + Math.random() * 10;
    const r = 12 + Math.random() * 5;
    mesh.position.set(Math.cos(theta) * r, startY, Math.sin(theta) * r);

    const trailGeo = new CylinderGeometry(0.01, 0.06, 1.5, 6);
    const trailMat = new MeshBasicMaterial({
      color: 0xaaddff,
      transparent: true,
      opacity: 0.5,
    });
    const trail = new Mesh(trailGeo, trailMat);
    trail.position.copy(mesh.position);

    this.scene.add(mesh);
    this.scene.add(trail);

    const velocity = new Vector3(
      (Math.random() - 0.5) * 8,
      -6 - Math.random() * 4,
      (Math.random() - 0.5) * 8,
    );

    const maxLife = 2 + Math.random();
    this.shootingStars.push({ mesh, trail, velocity, life: maxLife, maxLife });
  }

  update(delta: number, time: number) {
    if (!this.initialized) return;

    if (this.planetGroup) {
      this.planetGroup.rotation.y += delta * 0.05;
    }

    for (let i = 0; i < this.nebulae.length; i++) {
      const nebula = this.nebulae[i];
      (nebula.material as MeshBasicMaterial).opacity =
        0.05 + 0.04 * Math.sin(time * 0.3 + i * 1.5);
      nebula.scale.setScalar(1 + 0.05 * Math.sin(time * 0.2 + i));
    }

    if (this.platformGlow) {
      const mat = this.platformGlow.material as MeshBasicMaterial;
      mat.opacity = 0.4 + 0.2 * Math.sin(time * 1.5);
      if (gameState.state === 'playing' && gameState.timer < 10) {
        mat.color.setHSL(0, 0.8, 0.5 + 0.2 * Math.sin(time * 5));
      } else {
        mat.color.set(0x00aaff);
      }
    }

    for (const child of this.envGroup.children) {
      if (child.name.startsWith('ambient-particle-')) {
        child.position.y += Math.sin(time + child.position.x * 2) * delta * 0.1;
        child.position.x += Math.cos(time * 0.5 + child.position.z) * delta * 0.05;
      }
    }

    this.shootingStarTimer += delta;
    if (this.shootingStarTimer > 3 + Math.random() * 5) {
      this.shootingStarTimer = 0;
      this.spawnShootingStar();
    }

    for (let i = this.shootingStars.length - 1; i >= 0; i--) {
      const ss = this.shootingStars[i];
      ss.life -= delta;
      ss.mesh.position.add(ss.velocity.clone().multiplyScalar(delta));
      ss.trail.position.copy(ss.mesh.position);
      ss.trail.lookAt(ss.mesh.position.clone().add(ss.velocity));
      const fadeRatio = ss.life / ss.maxLife;
      (ss.trail.material as MeshBasicMaterial).opacity = fadeRatio * 0.5;

      if (ss.life <= 0) {
        this.scene.remove(ss.mesh);
        this.scene.remove(ss.trail);
        ss.mesh.geometry.dispose();
        (ss.mesh.material as MeshBasicMaterial).dispose();
        ss.trail.geometry.dispose();
        (ss.trail.material as MeshBasicMaterial).dispose();
        this.shootingStars.splice(i, 1);
      }
    }
  }
}
