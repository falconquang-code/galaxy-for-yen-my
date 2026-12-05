import * as THREE from "three";

/**
 * Tạo Trái Tim Hạt 3D thể tích lơ lửng ngay trên tâm xoáy thiên hà
 * (gồm viền sáng rực, bề mặt khối 3D, bụi sáng bên trong & luồng năng lượng dâng từ lõi xoáy)
 * kết hợp cùng các trái tim 3D vệ tinh bay nhấp nhô theo quỹ đạo.
 */
export function createParticleHeart({ isMobile = false } = {}) {
  const container = new THREE.Group();
  const heartPivot = new THREE.Group();
  heartPivot.position.set(0, 3.65, 0);
  container.add(heartPivot);

  const disposables = [];

  // 1. Volumetric 3D Parametric Particle Heart
  const totalParticles = isMobile ? 6800 : 11200;
  const positions = new Float32Array(totalParticles * 3);
  const colors = new Float32Array(totalParticles * 3);
  const sizes = new Float32Array(totalParticles);
  const phases = new Float32Array(totalParticles);

  const cPearl = new THREE.Color("#fff6fb");
  const cHotPink = new THREE.Color("#ff3a9e");
  const cMagenta = new THREE.Color("#e0147f");
  const cDeepRose = new THREE.Color("#9c1064");

  const scaleXY = 0.145;
  const rimCount = Math.floor(totalParticles * 0.38);
  const shellCount = Math.floor(totalParticles * 0.44);
  const innerCount = Math.floor(totalParticles * 0.13);
  // Remainder (~5%) forms the luminous rising stream connecting the accretion core to the heart tip

  function heartCurve(t) {
    const s = Math.sin(t);
    const x = 16 * s * s * s;
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    return { x: x * scaleXY, y: y * scaleXY };
  }

  for (let i = 0; i < totalParticles; i++) {
    let x = 0;
    let y = 0;
    let z = 0;
    let color = cHotPink;
    let size = 1.0;

    if (i < rimCount) {
      // Sharp, intensely luminous outer contour rim
      const t = Math.random() * Math.PI * 2;
      const pt = heartCurve(t);
      const radial = 0.94 + Math.random() * 0.08;
      x = pt.x * radial + (Math.random() - 0.5) * 0.06;
      y = pt.y * radial + (Math.random() - 0.5) * 0.06;
      z = (Math.random() - 0.5) * 0.24;

      const mixFactor = Math.random();
      color = cHotPink.clone().lerp(cPearl, Math.pow(mixFactor, 1.3));
      color.multiplyScalar(1.42 + Math.random() * 0.55); // HDR glow
      size = 1.15 + Math.random() * 1.45;
    } else if (i < rimCount + shellCount) {
      // 3D puffed pillow shell (visible true 3D thickness when rotated edge-on)
      const t = Math.random() * Math.PI * 2;
      const pt = heartCurve(t);
      // Favor outer-to-mid surface while filling cleanly to center
      const s = Math.pow(Math.random(), 0.52);
      const maxDepth = 0.92 * Math.sqrt(Math.max(0.02, 1.0 - Math.pow(s, 1.65)));
      const side = Math.random() < 0.5 ? 1 : -1;

      x = pt.x * s + (Math.random() - 0.5) * 0.07;
      y = pt.y * s + (Math.random() - 0.5) * 0.07;
      z = side * maxDepth * (0.82 + Math.random() * 0.22);

      color = cMagenta.clone().lerp(cHotPink, s * 0.75 + Math.random() * 0.25);
      if (Math.random() < 0.16) {
        color.lerp(cPearl, 0.7).multiplyScalar(1.55);
      } else {
        color.multiplyScalar(1.08 + s * 0.35);
      }
      size = 0.75 + Math.random() * 1.3;
    } else if (i < rimCount + shellCount + innerCount) {
      // Soft glowing interior core volume
      const t = Math.random() * Math.PI * 2;
      const pt = heartCurve(t);
      const s = Math.random() * 0.85;
      const maxDepth = 0.78 * Math.sqrt(Math.max(0.04, 1.0 - s * s));
      x = pt.x * s;
      y = pt.y * s;
      z = (Math.random() * 2 - 1) * maxDepth;

      color = cDeepRose.clone().lerp(cHotPink, Math.random());
      color.multiplyScalar(0.95);
      size = 0.6 + Math.random() * 1.0;
    } else {
      // Rising stardust energy funnel from accretion center into bottom tip of heart
      const h = Math.random(); // 0 = near accretion vortex, 1 = heart tip
      const angle = h * Math.PI * 4.0 + Math.random() * Math.PI * 2;
      const spread = (1.0 - h) * 0.42 + 0.06;
      x = Math.cos(angle) * spread * Math.random();
      y = -3.45 + h * 1.38;
      z = Math.sin(angle) * spread * Math.random();

      color = cHotPink.clone().lerp(cPearl, Math.random() * 0.65);
      color.multiplyScalar(1.35);
      size = 0.8 + Math.random() * 1.1;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    sizes[i] = size;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const heartGeo = new THREE.BufferGeometry();
  heartGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  heartGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  heartGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  heartGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1));

  const heartUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const heartMat = new THREE.ShaderMaterial({
    uniforms: heartUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uReveal;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        // Organic gentle heartbeat pulse
        float beatWave = pow(max(0.0, sin(uTime * 1.85)), 6.0);
        float pulse = 1.0 + 0.038 * beatWave;

        vec3 targetPos = position * pulse;
        targetPos.x += sin(uTime * 1.3 + aPhase * 4.0) * 0.025;
        targetPos.y += cos(uTime * 1.1 + aPhase * 3.0) * 0.028;

        // 2-stage video-accurate eruption & bloom (Frames 17 -> 20):
        // Stage A (0..0.48): rises straight up from the black-hole center as a glowing vertical fountain plume
        // Stage B (0.35..1.0): blossoms & unfolds radially outward into the monumental 3D particle heart
        float riseT = smoothstep(0.0, 0.56, uReveal);
        float bloomT = smoothstep(0.28, 1.0, uReveal);

        // Vortex origin in heartPivot local space sits at y = -3.65 (exact black hole center)
        float vortexY = -3.65;
        // Narrow swirling vertical fountain plume before unfolding
        float plumeRadius = mix(0.06, 0.34, riseT);
        float swirlA = (1.0 - bloomT) * (3.2 + aPhase * 1.4);
        vec2 rotatedXZ = mat2(cos(swirlA), -sin(swirlA), sin(swirlA), cos(swirlA)) * targetPos.xz;

        vec3 plumePos = vec3(
          rotatedXZ.x * plumeRadius,
          mix(vortexY, targetPos.y * 0.72 - 0.65, riseT),
          rotatedXZ.y * plumeRadius
        );

        vec3 pos = mix(plumePos, targetPos, bloomT);

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float sparkle = 0.58 + 0.42 * sin(uTime * 3.1 + aPhase * 6.0);
        float sizeGrow = mix(0.45, 1.0, riseT);
        gl_PointSize = aSize * sizeGrow * 28.0 * uPixelRatio * (1.0 / max(-mvPosition.z, 1.0));
        gl_PointSize = clamp(gl_PointSize, 1.2, 22.0);

        float alphaIn = smoothstep(0.0, 0.16, uReveal);
        vColor = aColor * (0.85 + 0.35 * sparkle);
        vAlpha = alphaIn * (0.52 + 0.48 * sparkle);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        // Bright pinpoint center + soft dreamy halo
        float core = exp(-d * 7.2);
        float halo = pow(1.0 - d * 2.0, 2.2) * 0.65;
        gl_FragColor = vec4(vColor, (core + halo) * vAlpha);
      }
    `,
  });

  const heartPoints = new THREE.Points(heartGeo, heartMat);
  heartPivot.add(heartPoints);
  disposables.push(heartGeo, heartMat);

  // 2. Orbiting 3D Floating Mini-Hearts (honoring the exact orbital kinematics in the reference video)
  const miniHeartsGroup = new THREE.Group();
  container.add(miniHeartsGroup);

  const miniShape = new THREE.Shape();
  miniShape.moveTo(0, -0.32);
  miniShape.bezierCurveTo(0.04, -0.26, 0.36, 0.02, 0.36, 0.22);
  miniShape.bezierCurveTo(0.36, 0.38, 0.22, 0.46, 0.1, 0.46);
  miniShape.bezierCurveTo(0.03, 0.46, 0.0, 0.4, 0, 0.34);
  miniShape.bezierCurveTo(0.0, 0.4, -0.03, 0.46, -0.1, 0.46);
  miniShape.bezierCurveTo(-0.22, 0.46, -0.36, 0.38, -0.36, 0.22);
  miniShape.bezierCurveTo(-0.36, 0.02, -0.04, -0.26, 0, -0.32);

  const miniHeartGeo = new THREE.ExtrudeGeometry(miniShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.055,
    bevelThickness: 0.06,
  });
  miniHeartGeo.center();
  disposables.push(miniHeartGeo);

  const miniHeartMats = [
    new THREE.MeshStandardMaterial({
      color: 0xf01c58,
      emissive: 0x8f0b38,
      emissiveIntensity: 0.48,
      roughness: 0.22,
      metalness: 0.32,
      toneMapped: true,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xff4c92,
      emissive: 0x9c164e,
      emissiveIntensity: 0.42,
      roughness: 0.25,
      metalness: 0.28,
      toneMapped: true,
    }),
  ];
  disposables.push(...miniHeartMats);

  const miniHearts = [];
  const miniCount = isMobile ? 14 : 22;
  for (let i = 0; i < miniCount; i++) {
    const mat = miniHeartMats[i % miniHeartMats.length];
    const mesh = new THREE.Mesh(miniHeartGeo, mat);
    const s = 0.26 + Math.random() * 0.28;
    mesh.scale.setScalar(s);

    const radius = 5.4 + Math.random() * 9.8;
    const angle = (i / miniCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
    const yOffset = 0.4 + Math.random() * 3.6;
    const ySpeed = 0.55 + Math.random() * 0.85;
    const orbitSpeed = 0.08 + Math.random() * 0.11;
    const spinSpeed = (Math.random() - 0.5) * 1.1;

    mesh.userData = {
      radius,
      angle,
      yOffset,
      ySpeed,
      orbitSpeed,
      spinSpeed,
      baseScale: s,
      phase: Math.random() * Math.PI * 2,
    };

    mesh.position.set(
      Math.cos(angle) * radius,
      yOffset,
      Math.sin(angle) * radius
    );
    miniHeartsGroup.add(mesh);
    miniHearts.push(mesh);
  }

  let miniHeartsReveal = 0;

  function setHeartReveal(value) {
    heartUniforms.uReveal.value = value;
    heartPoints.visible = value > 0.005;
  }

  function setMiniHeartsReveal(value) {
    miniHeartsReveal = value;
    miniHeartsGroup.visible = value > 0.01;
    // Staggered organic pop-in around the galaxy (video Frames 21-24)
    for (let i = 0; i < miniHearts.length; i++) {
      const h = miniHearts[i];
      const delay = (i / miniHearts.length) * 0.42;
      const localT = THREE.MathUtils.clamp((value - delay) / (1.0 - delay), 0, 1);
      // Smooth ease-out-back feel
      const eased = 1 - Math.pow(1 - localT, 3);
      h.scale.setScalar(Math.max(0.0001, h.userData.baseScale * eased));
    }
  }

  function setReveal(value) {
    setHeartReveal(value);
    setMiniHeartsReveal(value);
  }

  function update(elapsed) {
    heartUniforms.uTime.value = elapsed;
    // Smooth continuous 3D rotation around Y with subtle graceful sway
    heartPivot.rotation.y = elapsed * 0.34;
    heartPivot.rotation.z = Math.sin(elapsed * 0.7) * 0.05;
    heartPivot.position.y = 3.65 + Math.sin(elapsed * 1.05) * 0.18;

    if (miniHeartsReveal > 0.01) {
      for (let i = 0; i < miniHearts.length; i++) {
        const m = miniHearts[i];
        const d = m.userData;
        const a = d.angle - elapsed * d.orbitSpeed;
        m.position.x = Math.cos(a) * d.radius;
        m.position.z = Math.sin(a) * d.radius;
        m.position.y = d.yOffset + Math.sin(elapsed * d.ySpeed + d.phase) * 0.42;
        m.rotation.y = elapsed * d.spinSpeed + d.phase;
        m.rotation.z = Math.sin(elapsed * 0.9 + d.phase) * 0.18;
      }
    }
  }

  function setPixelRatio(pr) {
    heartUniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return {
    group: container,
    setHeartReveal,
    setMiniHeartsReveal,
    setReveal,
    update,
    setPixelRatio,
    dispose,
  };
}
