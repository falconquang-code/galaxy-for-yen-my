import * as THREE from "three";

/**
 * Tạo lõi hố đen, đĩa bồi tụ xoáy GLSL phát sáng hồng-trắng-magenta,
 * đám mây hạt sao nhánh xoắn ốc và nền sao vũ trụ sâu.
 */
export function createAccretionGalaxy({ isMobile = false } = {}) {
  const group = new THREE.Group();
  const disposables = [];

  // 1. Pitch-black Event Horizon Core (dramatic void hole matching reference video)
  const coreGeo = new THREE.SphereGeometry(1.52, 48, 32);
  const coreMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const eventHorizon = new THREE.Mesh(coreGeo, coreMat);
  eventHorizon.scale.set(1.0, 0.28, 1.0);
  eventHorizon.renderOrder = 4;
  group.add(eventHorizon);
  disposables.push(coreGeo, coreMat);

  // 2. Swirling Black-Hole Accretion Disk (Custom GLSL Shader with crisp black center & vivid magenta spirals)
  const diskGeo = new THREE.PlaneGeometry(34, 34, 1, 1);
  const diskUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uBirthGlow: { value: 0 },
  };

  const diskMat = new THREE.ShaderMaterial({
    uniforms: diskUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    toneMapped: false,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uReveal;
      uniform float uBirthGlow;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float r = length(centered);
        float angle = atan(centered.y, centered.x);

        // Keep the central event horizon pitch-black once unfurled; tiny bright white core right at birth (Frame 12-13)
        float holeCut = mix(0.032, 0.082, 1.0 - uBirthGlow);
        if (r < holeCut) discard;

        // Soft outer cutoff so no quad edge is ever visible
        float outerMask = 1.0 - smoothstep(0.48, 0.96, r);
        float innerMask = smoothstep(holeCut, holeCut + 0.036, r);

        // Razor-crisp glowing photon ring hugging the black hole rim
        float photonRing = exp(-pow((r - 0.106) / 0.0115, 2.0));
        float birthFlashRing = exp(-pow((r - 0.07) / 0.065, 2.0)) * uBirthGlow;
        float innerHaloRing = exp(-pow((r - 0.175) / 0.026, 2.0)) * 0.42;
        float outerRipple = exp(-pow((r - 0.285) / 0.048, 2.0)) * 0.22;

        // Distinct dark-lane logarithmic swirling spiral arms
        float swirl = angle * 3.0 - log(r + 0.028) * 9.2 + uTime * 0.92;
        float spiralA = 0.5 + 0.5 * sin(swirl);
        float spiralB = 0.5 + 0.5 * sin(angle * 6.0 - log(r + 0.036) * 14.0 + uTime * 0.62);

        vec2 nCoord = vec2(cos(angle + uTime * 0.16), sin(angle + uTime * 0.16)) * (r * 5.0) + vec2(r * 6.2, -uTime * 0.26);
        float clouds = fbm(nCoord);

        // High-contrast spiral contrast so deep dark cosmic lanes show between glowing pink bands
        float armIntensity = mix(0.12, 1.0, pow(spiralA, 2.25)) * (0.62 + 0.55 * clouds);
        armIntensity += pow(spiralB, 3.2) * 0.28;

        float radialDecay = exp(-r * 3.85) * 1.38;
        float diskBody = (radialDecay * armIntensity + innerHaloRing * (0.55 + 0.45 * spiralA) + outerRipple) * innerMask * outerMask;

        // Rich jewel palette: crisp pearl rim -> electric hot pink -> deep crimson magenta -> obsidian plum
        vec3 colRim = vec3(1.52, 1.08, 1.34);
        vec3 colHotPink = vec3(1.18, 0.12, 0.58);
        vec3 colMagenta = vec3(0.76, 0.06, 0.44);
        vec3 colPlum = vec3(0.24, 0.02, 0.22);

        vec3 color = mix(colHotPink, colMagenta, smoothstep(0.12, 0.34, r));
        color = mix(color, colPlum, smoothstep(0.34, 0.78, r));

        vec3 finalRgb = color * diskBody * 0.96 + colRim * (photonRing * 0.95 + birthFlashRing * 1.15) * outerMask;
        float alpha = clamp((diskBody * 0.85 + photonRing * 0.92 + birthFlashRing * 0.95) * uReveal, 0.0, 1.0);

        if (alpha < 0.005) discard;
        gl_FragColor = vec4(finalRgb * uReveal, alpha);
      }
    `,
  });

  const accretionDisk = new THREE.Mesh(diskGeo, diskMat);
  accretionDisk.rotation.x = -Math.PI / 2;
  accretionDisk.renderOrder = 2;
  group.add(accretionDisk);
  disposables.push(diskGeo, diskMat);

  // 3. Multi-Arm Spiral Galaxy Dust Particles
  const dustCount = isMobile ? 8500 : 16500;
  const dustPositions = new Float32Array(dustCount * 3);
  const dustColors = new Float32Array(dustCount * 3);
  const dustMeta = new Float32Array(dustCount * 4); // radius, baseAngle, angularSpeed, phase
  const dustSizes = new Float32Array(dustCount);

  const palette = [
    new THREE.Color("#fff4fa"),
    new THREE.Color("#ff88c8"),
    new THREE.Color("#ff2d95"),
    new THREE.Color("#d41d84"),
    new THREE.Color("#9e2bff"),
  ];

  const arms = 4;
  for (let i = 0; i < dustCount; i++) {
    const t = Math.pow(Math.random(), 1.45);
    const radius = 1.65 + t * 18.5;
    const armIndex = i % arms;
    const armAngle = (armIndex / arms) * Math.PI * 2;
    const spinAngle = radius * 0.44;

    const scatter = (Math.random() - 0.5) * (0.48 + t * 1.55);
    const angle = armAngle + spinAngle + scatter;

    const ySpread = (Math.random() - 0.5) * (0.35 + (1 - t) * 0.55) * (Math.random() < 0.15 ? 2.6 : 1.0);

    dustPositions[i * 3] = Math.cos(angle) * radius;
    dustPositions[i * 3 + 1] = ySpread;
    dustPositions[i * 3 + 2] = Math.sin(angle) * radius;

    // Color transitions from bright pearl/rose near core to magenta/violet outward
    const colA = palette[Math.min(palette.length - 1, Math.floor(t * (palette.length - 1)))];
    const colB = palette[Math.min(palette.length - 1, Math.floor(t * (palette.length - 1)) + 1)];
    const mixed = colA.clone().lerp(colB, Math.random());
    // Boost select sparkles slightly past bloom threshold
    const boost = Math.random() < 0.14 ? 1.55 : 0.92;
    dustColors[i * 3] = mixed.r * boost;
    dustColors[i * 3 + 1] = mixed.g * boost;
    dustColors[i * 3 + 2] = mixed.b * boost;

    // Keplerian-like differential speed: inner orbits faster than outer
    const angularSpeed = 0.24 / (0.55 + Math.pow(radius * 0.14, 0.85));
    dustMeta[i * 4] = radius;
    dustMeta[i * 4 + 1] = angle;
    dustMeta[i * 4 + 2] = angularSpeed;
    dustMeta[i * 4 + 3] = Math.random() * Math.PI * 2;

    dustSizes[i] = (0.65 + Math.pow(Math.random(), 2.2) * 2.4) * (1.0 - t * 0.25);
  }

  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
  dustGeo.setAttribute("aColor", new THREE.BufferAttribute(dustColors, 3));
  dustGeo.setAttribute("aMeta", new THREE.BufferAttribute(dustMeta, 4));
  dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSizes, 1));

  const dustUniforms = {
    uTime: { value: 0 },
    uReveal: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const dustMat = new THREE.ShaderMaterial({
    uniforms: dustUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute vec4 aMeta;
      attribute float aSize;
      uniform float uTime;
      uniform float uReveal;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float radius = aMeta.x * mix(0.18, 1.0, uReveal);
        float angle = aMeta.y - uTime * aMeta.z;
        float phase = aMeta.w;

        vec3 pos = vec3(
          cos(angle) * radius,
          position.y * uReveal + sin(uTime * 0.7 + phase) * 0.06,
          sin(angle) * radius
        );

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.62 + 0.38 * sin(uTime * 2.2 + phase * 3.0);
        gl_PointSize = aSize * 26.0 * uPixelRatio * (1.0 / max(-mvPosition.z, 1.0));
        gl_PointSize = clamp(gl_PointSize, 1.0, 18.0);

        vColor = aColor * twinkle;
        vAlpha = uReveal * (0.45 + 0.55 * twinkle);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = pow(1.0 - d * 2.0, 2.1);
        gl_FragColor = vec4(vColor, glow * vAlpha);
      }
    `,
  });

  const galaxyDust = new THREE.Points(dustGeo, dustMat);
  group.add(galaxyDust);
  disposables.push(dustGeo, dustMat);

  // 4. Deep Background Cosmic Starfield (always softly alive even during Intro)
  const bgCount = isMobile ? 1200 : 2200;
  const bgPositions = new Float32Array(bgCount * 3);
  const bgColors = new Float32Array(bgCount * 3);
  const bgSizes = new Float32Array(bgCount);
  const bgPhases = new Float32Array(bgCount);

  for (let i = 0; i < bgCount; i++) {
    const r = 38 + Math.random() * 58;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);

    bgPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    bgPositions[i * 3 + 1] = r * Math.cos(phi);
    bgPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const pick = Math.random();
    const c =
      pick < 0.55
        ? new THREE.Color("#ffe9f4")
        : pick < 0.85
          ? new THREE.Color("#ff7bc2")
          : new THREE.Color("#c9a0ff");
    bgColors[i * 3] = c.r;
    bgColors[i * 3 + 1] = c.g;
    bgColors[i * 3 + 2] = c.b;
    bgSizes[i] = 0.7 + Math.random() * 1.9;
    bgPhases[i] = Math.random() * Math.PI * 2;
  }

  const bgGeo = new THREE.BufferGeometry();
  bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPositions, 3));
  bgGeo.setAttribute("aColor", new THREE.BufferAttribute(bgColors, 3));
  bgGeo.setAttribute("aSize", new THREE.BufferAttribute(bgSizes, 1));
  bgGeo.setAttribute("aPhase", new THREE.BufferAttribute(bgPhases, 1));

  const bgUniforms = {
    uTime: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const bgMat = new THREE.ShaderMaterial({
    uniforms: bgUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      uniform float uTime;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vTwinkle = 0.45 + 0.55 * sin(uTime * 1.4 + aPhase * 5.0);
        gl_PointSize = aSize * 38.0 * uPixelRatio * (1.0 / max(-mvPosition.z, 1.0));
        gl_PointSize = clamp(gl_PointSize, 1.0, 7.5);
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vTwinkle;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float glow = pow(1.0 - d * 2.0, 2.2);
        gl_FragColor = vec4(vColor, glow * vTwinkle * 0.78);
      }
    `,
  });

  const starfield = new THREE.Points(bgGeo, bgMat);
  disposables.push(bgGeo, bgMat);

  let extraSpin = 0;

  function setDiskReveal(opacity, scale = 1, birthGlow = 0, spinBoost = 0) {
    diskUniforms.uReveal.value = opacity;
    diskUniforms.uBirthGlow.value = birthGlow;
    extraSpin = spinBoost;
    const s = Math.max(0.001, scale);
    accretionDisk.scale.set(s, s, 1);
    eventHorizon.scale.set(s, 0.28 * s, s);
    eventHorizon.visible = opacity > 0.02;
    accretionDisk.visible = opacity > 0.01;
  }

  function setDustReveal(value) {
    dustUniforms.uReveal.value = value;
    galaxyDust.visible = value > 0.01;
  }

  function setReveal(value) {
    setDiskReveal(value, value, 0, 0);
    setDustReveal(value);
  }

  function update(elapsed) {
    diskUniforms.uTime.value = elapsed + extraSpin;
    dustUniforms.uTime.value = elapsed + extraSpin * 0.45;
    bgUniforms.uTime.value = elapsed;
    starfield.rotation.y = elapsed * 0.012;
  }

  function setPixelRatio(pr) {
    dustUniforms.uPixelRatio.value = pr;
    bgUniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return {
    group,
    starfield,
    setDiskReveal,
    setDustReveal,
    setReveal,
    update,
    setPixelRatio,
    dispose,
  };
}
