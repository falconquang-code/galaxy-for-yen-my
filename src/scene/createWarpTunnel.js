import * as THREE from "three";

/**
 * Đường hầm sao rỗng tâm (Hollow-Core Pink/Magenta/White Wormhole — Hồi 2)
 * Tái hiện chuẩn xác Row 2 (Frames 7–11) của video mẫu:
 * mắt tối trung tâm rộng rõ nét, vách ống gồm 5.800 chấm tròn bokeh sắc nét
 * (80% hồng neon / magenta / đỏ hồng + 20% sao trắng lấp lánh), không có viền vuông hay lóa trắng.
 */
export function createWarpTunnel({ isMobile = false } = {}) {
  const group = new THREE.Group();
  const disposables = [];

  const count = isMobile ? 3200 : 5800;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const speeds = new Float32Array(count);

  const cHotPink = new THREE.Color("#ff1f8e");
  const cMagenta = new THREE.Color("#d81178");
  const cRose = new THREE.Color("#ff65b8");
  const cWhite = new THREE.Color("#fff4fa");

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    // Wide, unmistakable dark circular tunnel mouth in the exact center (r >= 4.2)
    const isInnerWall = Math.random() < 0.68;
    const radius = isInnerWall
      ? 4.2 + Math.pow(Math.random(), 1.45) * 6.5
      : 7.5 + Math.random() * 14.0;
    const z = -110.0 + Math.random() * 135.0;

    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = Math.sin(angle) * radius;
    positions[i * 3 + 2] = z;

    // Video palette balance: ~82% vivid pink/magenta/rose, ~18% crisp pearl-white stars
    const rPick = Math.random();
    const baseCol =
      rPick < 0.42
        ? cHotPink
        : rPick < 0.68
          ? cMagenta
          : rPick < 0.84
            ? cRose
            : cWhite;
    const c = baseCol.clone().multiplyScalar(rPick >= 0.84 ? 1.12 : 1.08 + Math.random() * 0.25);

    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    sizes[i] = isInnerWall
      ? 1.0 + Math.pow(Math.random(), 1.8) * 2.1
      : 1.3 + Math.pow(Math.random(), 1.5) * 2.4;
    speeds[i] = 0.8 + Math.random() * 0.72;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
  geo.setAttribute("aSpeed", new THREE.BufferAttribute(speeds, 1));

  const uniforms = {
    uTravel: { value: 0 },
    uOpacity: { value: 0 },
    uTwist: { value: 0 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    toneMapped: false,
    vertexShader: /* glsl */ `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aSpeed;
      uniform float uTravel;
      uniform float uTwist;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vFade;

      void main() {
        vec3 pos = position;
        pos.z = mod(pos.z + uTravel * aSpeed + 110.0, 135.0) - 110.0;

        float twistAngle = uTwist * (0.16 + (pos.z + 110.0) * 0.0038);
        float cs = cos(twistAngle);
        float sn = sin(twistAngle);
        pos.xy = mat2(cs, -sn, sn, cs) * pos.xy;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float dist = max(-mvPosition.z, 1.4);
        gl_PointSize = aSize * 46.0 * uPixelRatio * (1.0 / dist);
        gl_PointSize = clamp(gl_PointSize, 1.8, 22.0);

        float farFade = smoothstep(-110.0, -82.0, pos.z);
        float nearFade = 1.0 - smoothstep(18.0, 26.0, pos.z);
        vFade = farFade * nearFade;
        vColor = aColor;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vFade;

      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d >= 0.49) discard;
        // 100% smooth circular radial bokeh (reaches 0 cleanly before edge -> zero square artifacts)
        float edgeMask = smoothstep(0.49, 0.24, d);
        float orb = exp(-d * d * 20.0) * edgeMask;
        float core = exp(-d * d * 55.0) * 0.55;
        gl_FragColor = vec4(vColor, (orb + core) * vFade * uOpacity);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  group.add(points);
  disposables.push(geo, mat);

  // Crisp bright horizontal oval singularity birth disc right in the dark tunnel eye (video Frame 12-13)
  const birthCanvas = document.createElement("canvas");
  birthCanvas.width = 256;
  birthCanvas.height = 128;
  const ctx = birthCanvas.getContext("2d");
  ctx.save();
  ctx.scale(1, 0.5);
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
  grad.addColorStop(0, "rgba(255, 255, 255, 1)");
  grad.addColorStop(0.32, "rgba(255, 232, 246, 0.96)");
  grad.addColorStop(0.58, "rgba(255, 58, 158, 0.52)");
  grad.addColorStop(1, "rgba(255, 42, 148, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  ctx.restore();

  const birthTex = new THREE.CanvasTexture(birthCanvas);
  const birthMat = new THREE.SpriteMaterial({
    map: birthTex,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const birthSprite = new THREE.Sprite(birthMat);
  birthSprite.position.set(0, 0, 0);
  birthSprite.scale.set(0.1, 0.05, 1);
  group.add(birthSprite);
  disposables.push(birthTex, birthMat);

  function setPixelRatio(pr) {
    uniforms.uPixelRatio.value = pr;
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return {
    group,
    uniforms,
    birthSprite,
    birthMat,
    setPixelRatio,
    dispose,
  };
}
