import * as THREE from "three";

/**
 * Tạo các vòng chữ phát sáng song ngữ Việt - Anh quay quanh đĩa thiên hà
 * và 8 thẻ ảnh kỷ niệm 3:4 có viền sáng hồng, tương tác hover và click chọn.
 */
export function createOrbitingElements({
  memories,
  phrases,
  maxAnisotropy = 4,
}) {
  const group = new THREE.Group();
  const textInnerRing = new THREE.Group();
  const textOuterRing = new THREE.Group();
  const photoOrbitGroup = new THREE.Group();

  group.add(textInnerRing, textOuterRing, photoOrbitGroup);

  const disposables = [];
  const interactiveMeshes = [];
  const photoCards = [];
  const phraseMeshes = [];
  const tmpWorldPos = new THREE.Vector3();

  const phraseDrawJobs = [];

  // Helper: Draw glowing neon phrase onto canvas (redraws once Montserrat font finishes loading)
  function drawPhrase(canvas, text, isOuter) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fontSize = isOuter ? 52 : 58;
    ctx.font = `600 ${fontSize}px "Montserrat", system-ui, sans-serif`;

    ctx.shadowColor = "rgba(255, 24, 136, 0.95)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = "rgba(255, 86, 178, 0.95)";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);

    ctx.shadowColor = "rgba(255, 160, 214, 0.8)";
    ctx.shadowBlur = 8;
    ctx.fillStyle = isOuter ? "#ffc7e6" : "#ffecf7";
    ctx.fillText(text, canvas.width / 2, canvas.height / 2);
  }

  function makePhraseTexture(text, isOuter = false) {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 176;
    drawPhrase(canvas, text, isOuter);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    tex.needsUpdate = true;
    phraseDrawJobs.push({ canvas, text, isOuter, tex });
    return tex;
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      phraseDrawJobs.forEach(({ canvas, text, isOuter, tex }) => {
        drawPhrase(canvas, text, isOuter);
        tex.needsUpdate = true;
      });
    });
  }

  function populatePhraseRing(targetGroup, list, radius, yHeight, isOuter) {
    const planeW = isOuter ? 5.2 : 4.3;
    const planeH = planeW * (176 / 1024);
    const geo = new THREE.PlaneGeometry(planeW, planeH);
    disposables.push(geo);

    list.forEach((phrase, idx) => {
      const angle = (idx / list.length) * Math.PI * 2 + (isOuter ? 0.35 : 0.1);
      const tex = makePhraseTexture(phrase, isOuter);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: isOuter ? 0.84 : 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.FrontSide,
        toneMapped: false,
      });
      disposables.push(tex, mat);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        Math.cos(angle) * radius,
        yHeight + Math.sin(idx * 1.7) * 0.12,
        Math.sin(angle) * radius
      );
      targetGroup.add(mesh);
      phraseMeshes.push(mesh);
    });
  }

  populatePhraseRing(textInnerRing, phrases.innerRing, 5.8, 0.48, false);
  populatePhraseRing(textOuterRing, phrases.outerRing, 11.2, 0.32, true);

  // Helper: Create rounded rectangle BufferGeometry with normalized [0..1] UVs
  function createRoundedPlaneGeometry(width, height, radius, segments = 8) {
    const hw = width / 2;
    const hh = height / 2;
    const r = Math.min(radius, hw, hh);
    const shape = new THREE.Shape();

    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

    const geo = new THREE.ShapeGeometry(shape, segments);
    // Normalize UVs cleanly to [0, 1] so 3:4 portrait texture fills frame with zero distortion
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + hw) / width, (pos.getY(i) + hh) / height);
    }
    uv.needsUpdate = true;
    return geo;
  }

  // Soft rose halo sprite texture behind each photo frame
  const haloCanvas = document.createElement("canvas");
  haloCanvas.width = 256;
  haloCanvas.height = 256;
  const hctx = haloCanvas.getContext("2d");
  const hGrad = hctx.createRadialGradient(128, 128, 18, 128, 128, 124);
  hGrad.addColorStop(0, "rgba(255, 92, 178, 0.65)");
  hGrad.addColorStop(0.55, "rgba(255, 42, 148, 0.2)");
  hGrad.addColorStop(1, "rgba(255, 42, 148, 0)");
  hctx.fillStyle = hGrad;
  hctx.fillRect(0, 0, 256, 256);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  disposables.push(haloTex);

  // Strict 3:4 portrait aspect ratio matching all 8 deduplicated WebP photos
  const cardW = 1.44;
  const cardH = 1.92;
  const photoGeo = createRoundedPlaneGeometry(cardW, cardH, 0.13);
  const borderGeo = createRoundedPlaneGeometry(cardW + 0.1, cardH + 0.1, 0.17);
  const backGeo = createRoundedPlaneGeometry(cardW + 0.06, cardH + 0.06, 0.15);
  disposables.push(photoGeo, borderGeo, backGeo);

  const textureLoader = new THREE.TextureLoader();

  memories.forEach((memory, index) => {
    const cardPivot = new THREE.Group();
    // Offset angles cleanly around the left/right amphitheater so the central heart & black hole stay unobstructed
    const angle = (index / memories.length) * Math.PI * 2 + 0.22;
    const isOuterTier = index % 2 === 1;
    const radius = isOuterTier ? 11.4 : 8.6;
    const baseY = isOuterTier ? 1.15 + (index % 3) * 0.22 : 1.45 + ((index + 1) % 3) * 0.24;

    const tex = textureLoader.load(memory.texture || memory.image);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAnisotropy;
    disposables.push(tex);

    // Keep photo crisp and natural (below bloom threshold) with opaque velvet backing preventing washout
    const photoMat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(0.86, 0.86, 0.88),
      side: THREE.FrontSide,
      toneMapped: true,
    });

    const borderMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.08, 0.46, 0.78),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      toneMapped: false,
    });

    const backMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(0x0c030a),
      side: THREE.DoubleSide,
    });

    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    disposables.push(photoMat, borderMat, backMat, haloMat);

    const photoMesh = new THREE.Mesh(photoGeo, photoMat);
    photoMesh.position.z = 0.025;
    photoMesh.renderOrder = 6;
    photoMesh.userData = { memoryIndex: index, memoryId: memory.id };

    const backMesh = new THREE.Mesh(backGeo, backMat);
    backMesh.position.z = 0.005;
    backMesh.renderOrder = 5;

    const borderMesh = new THREE.Mesh(borderGeo, borderMat);
    borderMesh.position.z = -0.008;
    borderMesh.renderOrder = 5;
    borderMesh.userData = { memoryIndex: index, memoryId: memory.id };

    const haloSprite = new THREE.Sprite(haloMat);
    haloSprite.scale.set(cardW * 1.85, cardH * 1.7, 1);
    haloSprite.position.z = -0.08;

    cardPivot.add(haloSprite, borderMesh, backMesh, photoMesh);

    cardPivot.position.set(
      Math.cos(angle) * radius,
      baseY,
      Math.sin(angle) * radius
    );

    cardPivot.userData = {
      memoryIndex: index,
      radius,
      baseAngle: angle,
      baseY,
      orbitSpeed: isOuterTier ? 0.056 : 0.072,
      bobSpeed: 0.9 + (index % 4) * 0.22,
      phase: index * 0.95,
      hoverMix: 0,
      borderMat,
      haloMat,
      photoMat,
    };

    photoOrbitGroup.add(cardPivot);
    photoCards.push(cardPivot);
    interactiveMeshes.push(photoMesh, borderMesh);
  });

  let hoveredIndex = -1;
  let photosReveal = 0;
  let phrasesReveal = 0;

  function setHoveredIndex(idx) {
    hoveredIndex = idx;
  }

  function setPhotosReveal(value) {
    photosReveal = value;
    photoOrbitGroup.visible = value > 0.01;
    group.visible = photosReveal > 0.01 || phrasesReveal > 0.01;
  }

  function setPhrasesReveal(value) {
    phrasesReveal = value;
    const visible = value > 0.01;
    textInnerRing.visible = visible;
    textOuterRing.visible = visible;
    group.visible = photosReveal > 0.01 || phrasesReveal > 0.01;

    // Smooth outward glide + fade-in along galaxy spiral rings (video Frames 23-28)
    const ringScale = 0.62 + 0.38 * value;
    textInnerRing.scale.setScalar(ringScale);
    textOuterRing.scale.setScalar(ringScale);
    for (let i = 0; i < phraseMeshes.length; i++) {
      const m = phraseMeshes[i];
      const baseOp = m.parent === textOuterRing ? 0.84 : 0.92;
      m.material.opacity = baseOp * value;
    }
  }

  function setReveal(value) {
    setPhotosReveal(value);
    setPhrasesReveal(value);
  }

  function update(elapsed, delta, camera) {
    if (photosReveal <= 0.01 && phrasesReveal <= 0.01) return;

    // Gentle layered orbital drift for neon phrases
    textInnerRing.rotation.y = elapsed * 0.11;
    textOuterRing.rotation.y = elapsed * 0.062;

    if (phrasesReveal > 0.01) {
      for (let i = 0; i < phraseMeshes.length; i++) {
        const m = phraseMeshes[i];
        m.getWorldPosition(tmpWorldPos);
        m.lookAt(camera.position.x, tmpWorldPos.y + 3.8, camera.position.z);
      }
    }

    if (photosReveal > 0.01) {
      for (let i = 0; i < photoCards.length; i++) {
        const card = photoCards[i];
        const d = card.userData;
        const angle = d.baseAngle + elapsed * d.orbitSpeed;

        // Staggered organic blossom for each of the 8 orbiting photos
        const delay = (i / photoCards.length) * 0.38;
        const localT = THREE.MathUtils.clamp((photosReveal - delay) / (1.0 - delay), 0, 1);
        const cardReveal = 1 - Math.pow(1 - localT, 3);

        const isHovered = hoveredIndex === i;
        const targetHover = isHovered ? 1 : 0;
        d.hoverMix += (targetHover - d.hoverMix) * Math.min(1, delta * 9.0);

        const currentRadius = d.radius * (0.72 + 0.28 * cardReveal);
        card.position.x = Math.cos(angle) * currentRadius;
        card.position.z = Math.sin(angle) * currentRadius;
        card.position.y =
          d.baseY * (0.4 + 0.6 * cardReveal) +
          Math.sin(elapsed * d.bobSpeed + d.phase) * 0.22 +
          d.hoverMix * 0.36;

        card.quaternion.copy(camera.quaternion);

        const scale = Math.max(0.0001, cardReveal * (1.0 + d.hoverMix * 0.16));
        card.scale.setScalar(scale);

        d.borderMat.color.setRGB(
          1.08 + d.hoverMix * 0.6,
          0.46 + d.hoverMix * 0.4,
          0.78 + d.hoverMix * 0.5
        );
        d.haloMat.opacity = (0.32 + d.hoverMix * 0.42) * cardReveal;
        d.photoMat.color.setRGB(
          0.86 + d.hoverMix * 0.09,
          0.86 + d.hoverMix * 0.09,
          0.88 + d.hoverMix * 0.09
        );
      }
    }
  }

  function dispose() {
    disposables.forEach((d) => d.dispose());
  }

  return {
    group,
    interactiveMeshes,
    setHoveredIndex,
    setPhotosReveal,
    setPhrasesReveal,
    setReveal,
    update,
    dispose,
  };
}
