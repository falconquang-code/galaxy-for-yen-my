import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import gsap from "gsap";

import { createAccretionGalaxy } from "./createAccretionGalaxy.js";
import { createParticleHeart } from "./createParticleHeart.js";
import { createWarpTunnel } from "./createWarpTunnel.js";
import { createOrbitingElements } from "./createOrbitingElements.js";

/**
 * Bộ điều phối toàn bộ trải nghiệm 3D Cosmic Love Galaxy:
 * Renderer + Post-processing UnrealBloom + OrbitControls + Raycaster + GSAP Warp Choreography.
 */
export class GalaxyExperience {
  constructor({ canvas, memories, phrases, onSelectMemory, onHoverChange }) {
    this.canvas = canvas;
    this.memories = memories;
    this.phrases = phrases;
    this.onSelectMemory = onSelectMemory;
    this.onHoverChange = onHoverChange;

    this.isMobile = window.innerWidth <= 768;
    this.isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.isPaused = false;
    this.hasEntered = false;
    this.elapsed = 0;
    this.rafId = 0;
    this.lastFrameTime = performance.now();
    this.lastRaycastTime = 0;
    this.hoveredMemoryIndex = -1;

    this.pointerDownPos = new THREE.Vector2();
    this.pointerNdc = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();

    // Hero camera resting position (cinematic elevated 3/4 view matching reference video)
    this.defaultCameraPos = this.isMobile
      ? new THREE.Vector3(0, 10.6, 26.8)
      : new THREE.Vector3(0, 8.2, 19.6);
    this.defaultTarget = new THREE.Vector3(0, 1.85, 0);

    this.initRenderer();
    this.initScene();
    this.initPostProcessing();
    this.initControls();
    this.bindEvents();
    this.animate();
  }

  initRenderer() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    this.renderer.setSize(width, height, false);
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setClearColor(0x040007, 1);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040007);
    this.scene.fog = new THREE.FogExp2(0x050009, 0.0085);

    this.camera = new THREE.PerspectiveCamera(
      52,
      window.innerWidth / window.innerHeight,
      0.1,
      200
    );
    // Start looking straight down the dark-eyed wormhole tunnel axis (video Frames 7-12)
    this.camera.position.set(0, 0.15, 25.5);
    this.camera.lookAt(0, 0, 0);

    // Crisp key + rim lighting so glossy 3D orbiting mini-hearts show real depth
    this.scene.add(new THREE.AmbientLight(0xffb8dd, 0.55));
    const keyLight = new THREE.DirectionalLight(0xfff0f8, 2.1);
    keyLight.position.set(8, 14, 12);
    this.scene.add(keyLight);
    const centerLight = new THREE.PointLight(0xff2e93, 4.2, 34);
    centerLight.position.set(0, 3.2, 0);
    this.scene.add(centerLight);

    // Build all 3D visual layers
    this.accretion = createAccretionGalaxy({ isMobile: this.isMobile });
    this.scene.add(this.accretion.starfield);
    this.scene.add(this.accretion.group);

    this.heart = createParticleHeart({ isMobile: this.isMobile });
    this.scene.add(this.heart.group);

    this.orbiting = createOrbitingElements({
      memories: this.memories,
      phrases: this.phrases,
      maxAnisotropy: Math.min(this.renderer.capabilities.getMaxAnisotropy(), 8),
    });
    this.scene.add(this.orbiting.group);

    this.warp = createWarpTunnel({ isMobile: this.isMobile });
    this.scene.add(this.warp.group);

    // Initial Act 1 visibility: starfield + soft ambient warp bokeh alive; galaxy tucked away
    this.accretion.setReveal(0);
    this.heart.setReveal(0);
    this.orbiting.setReveal(0);
  }

  initPostProcessing() {
    const width = window.innerWidth;
    const height = window.innerHeight;

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    // Surgical neon bloom: threshold 0.88 keeps black hole core pitch-black & photos razor sharp
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.56, // strength
      0.42, // radius
      0.88 // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.055;
    this.controls.enablePan = false;
    this.controls.minDistance = 7.5;
    this.controls.maxDistance = 30;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.56;
    this.controls.autoRotate = false;
    this.controls.autoRotateSpeed = 0.32;
    this.controls.target.copy(this.defaultTarget);
    this.controls.enabled = false;
  }

  /**
   * Video-accurate 5-phase GSAP Master Timeline (~5.1s total):
   * Always plays the complete visual reveal when the user explicitly clicks the CTA button
   * (under prefers-reduced-motion, uses gentler FOV/bloom intensity instead of skipping the experience).
   * 1) 0.08s -> 1.75s: Dense 9,200-star hollow-core pink/white wormhole rushes past camera
   * 2) 1.35s -> 2.65s: Bright oval singularity ignites in tunnel eye -> rapidly uncoils into swirling spiral galaxy
   * 3) 2.55s -> 3.85s: Volumetric 3D particle heart erupts straight up from black hole & blossoms open
   * 4) 3.70s -> 5.05s: Mini-hearts -> 8 framed photos -> swirling Montserrat neon phrase rings bloom into orbit
   */
  enterUniverse({ onComplete } = {}) {
    if (this.hasEntered) return;
    this.hasEntered = true;

    const anim = {
      diskOpacity: 0,
      diskScale: 0.04,
      birthGlow: 1,
      spinBoost: 0,
      dustReveal: 0,
      heartReveal: 0,
      miniHeartsReveal: 0,
      photosReveal: 0,
      phrasesReveal: 0,
      birthSpriteScale: 0.1,
      lookY: 0,
    };

    const gentle = this.isReducedMotion;
    const tl = gsap.timeline({
      onComplete: () => {
        this.warp.group.visible = false;
        this.controls.enabled = true;
        this.controls.autoRotate = !this.isReducedMotion && !this.isPaused;
        if (onComplete) onComplete();
      },
    });

    const midCamY = this.isMobile ? 12.6 : 10.2;
    const midCamZ = this.isMobile ? 31.5 : 24.2;

    // PHASE 2 (0.08s - 1.85s): Dense vivid hollow-core wormhole star corridor (video Row 2, Frames 7-11)
    tl.addLabel("wormhole", 0.08)
      .to(
        this.warp.uniforms.uOpacity,
        { value: 1.0, duration: 0.28, ease: "power2.out" },
        "wormhole"
      )
      .to(
        this.warp.uniforms.uTravel,
        { value: gentle ? 95 : 215, duration: 2.15, ease: "power1.inOut" },
        "wormhole"
      )
      .to(
        this.warp.uniforms.uTwist,
        { value: gentle ? 0.5 : 2.1, duration: 2.15, ease: "power1.inOut" },
        "wormhole"
      )
      .to(
        this.camera,
        {
          fov: gentle ? 58 : 74,
          duration: 1.05,
          ease: "power2.inOut",
          onUpdate: () => this.camera.updateProjectionMatrix(),
        },
        "wormhole+=0.08"
      )
      .to(
        this.bloomPass,
        { strength: gentle ? 0.62 : 0.78, duration: 0.75, ease: "power2.out" },
        "wormhole+=0.1"
      )

      // PHASE 3 (1.35s - 2.65s): Bright oval birth in dark tunnel eye -> uncoils into swirling galaxy (Frames 12-16)
      .addLabel("galaxyBirth", 1.35)
      .to(
        this.warp.birthMat,
        { opacity: 1.0, duration: 0.26, ease: "power2.out" },
        "galaxyBirth"
      )
      .to(
        anim,
        {
          birthSpriteScale: 6.2,
          duration: 0.58,
          ease: "power2.out",
          onUpdate: () => {
            this.warp.birthSprite.scale.set(
              anim.birthSpriteScale,
              anim.birthSpriteScale * 0.42,
              1
            );
          },
        },
        "galaxyBirth"
      )
      .to(
        this.warp.birthMat,
        { opacity: 0, duration: 0.45, ease: "power2.in" },
        "galaxyBirth+=0.42"
      )
      .to(
        this.warp.uniforms.uOpacity,
        { value: 0, duration: 0.75, ease: "power2.in" },
        "galaxyBirth+=0.32"
      )
      // Tiny luminous oval rapidly uncoils & spins into the full black-hole spiral galaxy
      .to(
        anim,
        {
          diskOpacity: 1,
          duration: 0.35,
          ease: "power2.out",
          onUpdate: () =>
            this.accretion.setDiskReveal(
              anim.diskOpacity,
              anim.diskScale,
              anim.birthGlow,
              anim.spinBoost
            ),
        },
        "galaxyBirth+=0.2"
      )
      .to(
        anim,
        {
          diskScale: 1,
          birthGlow: 0,
          spinBoost: gentle ? 1.5 : 4.2,
          duration: 1.25,
          ease: "power3.out",
          onUpdate: () =>
            this.accretion.setDiskReveal(
              anim.diskOpacity,
              anim.diskScale,
              anim.birthGlow,
              anim.spinBoost
            ),
        },
        "galaxyBirth+=0.2"
      )
      .to(
        anim,
        {
          dustReveal: 1,
          duration: 1.35,
          ease: "power2.out",
          onUpdate: () => this.accretion.setDustReveal(anim.dustReveal),
        },
        "galaxyBirth+=0.48"
      )
      // Camera sweeps smoothly up from tunnel eye into elevated 3/4 cosmic view
      .to(
        this.camera.position,
        {
          x: 0,
          y: midCamY,
          z: midCamZ,
          duration: 1.35,
          ease: "power3.out",
          onUpdate: () => this.camera.lookAt(0, anim.lookY, 0),
        },
        "galaxyBirth+=0.18"
      )
      .to(
        anim,
        {
          lookY: 1.15,
          duration: 1.35,
          ease: "power2.out",
          onUpdate: () => this.camera.lookAt(0, anim.lookY, 0),
        },
        "galaxyBirth+=0.18"
      )
      .to(
        this.camera,
        {
          fov: this.isMobile ? 56 : 48,
          duration: 1.25,
          ease: "power3.out",
          onUpdate: () => this.camera.updateProjectionMatrix(),
        },
        "galaxyBirth+=0.25"
      )
      .to(
        this.bloomPass,
        { strength: 0.56, duration: 1.1, ease: "power2.out" },
        "galaxyBirth+=0.4"
      )

      // PHASE 4 (2.60s - 3.90s): Heart erupts straight up from black hole center & blossoms wide (Frames 17-20)
      .addLabel("heartErupt", 2.6)
      .to(
        anim,
        {
          heartReveal: 1,
          duration: 1.32,
          ease: "power3.out",
          onUpdate: () => this.heart.setHeartReveal(anim.heartReveal),
        },
        "heartErupt"
      )
      .to(
        this.camera.position,
        {
          x: this.defaultCameraPos.x,
          y: this.defaultCameraPos.y,
          z: this.defaultCameraPos.z,
          duration: 2.0,
          ease: "power2.inOut",
          onUpdate: () => this.camera.lookAt(0, anim.lookY, 0),
        },
        "heartErupt+=0.25"
      )
      .to(
        anim,
        {
          lookY: this.defaultTarget.y,
          duration: 2.0,
          ease: "power2.inOut",
          onUpdate: () => this.camera.lookAt(0, anim.lookY, 0),
        },
        "heartErupt+=0.25"
      )

      // PHASE 5 (3.70s - 5.05s): Mini-hearts -> 8 Orbiting Photos -> Swirling Montserrat Neon Rings (Frames 21-30)
      .addLabel("constellation", 3.7)
      .to(
        anim,
        {
          miniHeartsReveal: 1,
          duration: 0.95,
          ease: "power2.out",
          onUpdate: () => this.heart.setMiniHeartsReveal(anim.miniHeartsReveal),
        },
        "constellation"
      )
      .to(
        anim,
        {
          photosReveal: 1,
          duration: 1.1,
          ease: "power2.out",
          onUpdate: () => this.orbiting.setPhotosReveal(anim.photosReveal),
        },
        "constellation+=0.25"
      )
      .to(
        anim,
        {
          phrasesReveal: 1,
          duration: 1.15,
          ease: "power2.out",
          onUpdate: () => this.orbiting.setPhrasesReveal(anim.phrasesReveal),
        },
        "constellation+=0.5"
      );
  }

  resetCamera() {
    if (!this.hasEntered) return;
    const duration = this.isReducedMotion ? 0.35 : 1.15;
    gsap.to(this.camera.position, {
      x: this.defaultCameraPos.x,
      y: this.defaultCameraPos.y,
      z: this.defaultCameraPos.z,
      duration,
      ease: "power3.out",
    });
    gsap.to(this.controls.target, {
      x: this.defaultTarget.x,
      y: this.defaultTarget.y,
      z: this.defaultTarget.z,
      duration,
      ease: "power3.out",
    });
  }

  setPaused(paused) {
    this.isPaused = paused;
    if (this.hasEntered) {
      this.controls.autoRotate = !paused && !this.isReducedMotion;
    }
  }

  setReducedMotion(reduced) {
    this.isReducedMotion = reduced;
    if (this.hasEntered) {
      this.controls.autoRotate = !this.isPaused && !reduced;
    }
  }

  bindEvents() {
    this._onResize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

      this.isMobile = width <= 768;
      this.defaultCameraPos.set(0, this.isMobile ? 10.6 : 8.2, this.isMobile ? 26.8 : 19.6);
      if (this.hasEntered) {
        this.camera.fov = this.isMobile ? 56 : 48;
      }

      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();

      this.renderer.setSize(width, height, false);
      this.renderer.setPixelRatio(pixelRatio);
      this.composer.setSize(width, height);
      this.bloomPass.resolution.set(width, height);

      this.accretion.setPixelRatio(pixelRatio);
      this.heart.setPixelRatio(pixelRatio);
      this.warp.setPixelRatio(pixelRatio);
    };

    this._onPointerDown = (e) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    this._onPointerMove = (e) => {
      if (!this.hasEntered) return;
      const now = performance.now();
      if (now - this.lastRaycastTime < 34) return;
      this.lastRaycastTime = now;

      this.updatePointerNdc(e);
      const hitIdx = this.pickMemoryIndex();
      if (hitIdx !== this.hoveredMemoryIndex) {
        this.hoveredMemoryIndex = hitIdx;
        this.orbiting.setHoveredIndex(hitIdx);
        this.canvas.style.cursor = hitIdx >= 0 ? "pointer" : "grab";
        if (this.onHoverChange) this.onHoverChange(hitIdx >= 0);
      }
    };

    this._onPointerUp = (e) => {
      if (!this.hasEntered) return;
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      // Only treat as click if pointer didn't drag to orbit
      if (dx * dx + dy * dy > 49) return;

      this.updatePointerNdc(e);
      const hitIdx = this.pickMemoryIndex();
      if (hitIdx >= 0 && this.onSelectMemory) {
        this.onSelectMemory(hitIdx);
      }
    };

    window.addEventListener("resize", this._onResize);
    this.canvas.addEventListener("pointerdown", this._onPointerDown);
    this.canvas.addEventListener("pointermove", this._onPointerMove);
    this.canvas.addEventListener("pointerup", this._onPointerUp);
  }

  updatePointerNdc(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  pickMemoryIndex() {
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.orbiting.interactiveMeshes, false);
    if (hits.length > 0 && typeof hits[0].object.userData.memoryIndex === "number") {
      return hits[0].object.userData.memoryIndex;
    }
    return -1;
  }

  animate() {
    this.rafId = requestAnimationFrame(() => this.animate());

    const now = performance.now();
    const rawDelta = Math.min((now - this.lastFrameTime) / 1000, 0.05);
    this.lastFrameTime = now;

    // Smoothly scale time under pause or prefers-reduced-motion
    const motionScale = this.isPaused ? 0 : this.isReducedMotion ? 0.16 : 1.0;
    const delta = rawDelta * motionScale;
    this.elapsed += delta;

    this.accretion.update(this.elapsed);
    this.heart.update(this.elapsed);
    this.orbiting.update(this.elapsed, rawDelta, this.camera);

    if (this.controls.enabled) {
      this.controls.update();
    }

    this.composer.render();
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this._onResize);
    this.canvas.removeEventListener("pointerdown", this._onPointerDown);
    this.canvas.removeEventListener("pointermove", this._onPointerMove);
    this.canvas.removeEventListener("pointerup", this._onPointerUp);

    this.controls.dispose();
    this.accretion.dispose();
    this.heart.dispose();
    this.orbiting.dispose();
    this.warp.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}
