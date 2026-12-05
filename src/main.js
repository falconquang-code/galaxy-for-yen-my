import "./styles/main.css";
import gsap from "gsap";

import { GALAXY_CONFIG, MEMORIES, ORBIT_PHRASES } from "./data/memories.js";
import { GalaxyExperience } from "./scene/GalaxyExperience.js";
import { MemoryModal } from "./ui/MemoryModal.js";
import { HeartCursor } from "./ui/HeartCursor.js";

function hydrateContent() {
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText("intro-eyebrow", GALAXY_CONFIG.eyebrow);
  setText("intro-title-1", GALAXY_CONFIG.introTitleLine1);
  setText("intro-title-2", GALAXY_CONFIG.introTitleLine2);
  setText("intro-subtitle", GALAXY_CONFIG.introSubtitle);
  setText("intro-cta-label", GALAXY_CONFIG.introCta);
  setText("hud-brand-label", GALAXY_CONFIG.hudLabel);
  setText("hud-hint", GALAXY_CONFIG.hudHint);
  setText("hud-memory-count", `${MEMORIES.length} Kỷ Niệm`);

  const introImg = document.getElementById("intro-portrait");
  if (introImg) {
    introImg.src = GALAXY_CONFIG.introPortrait;
    introImg.alt = GALAXY_CONFIG.introPortraitAlt;
  }
}

function initApp() {
  hydrateContent();

  const canvas = document.getElementById("galaxy-canvas");
  const introScreen = document.getElementById("intro-screen");
  const introShell = introScreen.querySelector(".intro-shell");
  const enterBtn = document.getElementById("enter-universe-btn");
  const galaxyHud = document.getElementById("galaxy-hud");
  const toggleMotionBtn = document.getElementById("toggle-motion-btn");
  const iconPause = document.getElementById("icon-pause");
  const iconPlay = document.getElementById("icon-play");
  const resetCameraBtn = document.getElementById("reset-camera-btn");
  const openGalleryBtn = document.getElementById("open-gallery-btn");
  const memoryDialog = document.getElementById("memory-dialog");
  const heartCursorEl = document.getElementById("heart-cursor");

  const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let isReducedMotion = reducedMotionQuery.matches;
  let isPaused = false;
  let nextQuickMemoryIndex = 0;

  const cursor = new HeartCursor(heartCursorEl);

  const modal = new MemoryModal({
    dialog: memoryDialog,
    memories: MEMORIES,
    onOpenChange: (isOpen) => {
      // Gently slow auto-orbit focus while reading memory note, keep galaxy alive behind blur
      galaxy.controls.autoRotate = !isOpen && !isPaused && !isReducedMotion && galaxy.hasEntered;
    },
  });

  const galaxy = new GalaxyExperience({
    canvas,
    memories: MEMORIES,
    phrases: ORBIT_PHRASES,
    onSelectMemory: (idx) => {
      nextQuickMemoryIndex = (idx + 1) % MEMORIES.length;
      modal.open(idx);
    },
    onHoverChange: (hovering) => {
      cursor.setSceneHover(hovering);
    },
  });

  // Act 1: Staggered luxury entrance for Intro Card
  if (!isReducedMotion) {
    const introChildren = introShell.querySelectorAll(
      ".intro-eyebrow, .intro-title, .intro-portrait-wrap, .intro-subtitle, .cta-pill"
    );
    gsap.fromTo(
      introShell,
      { opacity: 0, y: 24, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.85, ease: "power3.out" }
    );
    gsap.fromTo(
      introChildren,
      { opacity: 0, y: 14 },
      {
        opacity: 1,
        y: 0,
        duration: 0.65,
        stagger: 0.08,
        delay: 0.16,
        ease: "power3.out",
      }
    );
  }

  // Act 1 -> Act 2 -> Act 3 Transition
  let entering = false;
  enterBtn.addEventListener("click", () => {
    if (entering) return;
    entering = true;
    enterBtn.disabled = true;

    const exitDuration = isReducedMotion ? 0.22 : 0.34;
    gsap.to(introShell, {
      opacity: 0,
      scale: isReducedMotion ? 1 : 1.05,
      duration: exitDuration,
      ease: "power2.in",
    });

    gsap.to(introScreen, {
      opacity: 0,
      duration: exitDuration + 0.06,
      ease: "power2.inOut",
      onComplete: () => {
        introScreen.classList.add("is-gone");
      },
    });

    galaxy.enterUniverse({
      onComplete: () => {
        galaxyHud.classList.add("is-visible");
        galaxyHud.setAttribute("aria-hidden", "false");
        gsap.to(galaxyHud, {
          opacity: 1,
          duration: isReducedMotion ? 0.3 : 0.75,
          ease: "power2.out",
        });
      },
    });
  });

  // HUD Controls: Pause/Play Motion (WCAG 2.2.2)
  toggleMotionBtn.addEventListener("click", () => {
    isPaused = !isPaused;
    galaxy.setPaused(isPaused);
    iconPause.hidden = isPaused;
    iconPlay.hidden = !isPaused;
    toggleMotionBtn.setAttribute(
      "aria-label",
      isPaused ? "Tiếp tục chuyển động thiên hà" : "Tạm dừng chuyển động thiên hà"
    );
    toggleMotionBtn.title = isPaused ? "Tiếp tục chuyển động" : "Tạm dừng chuyển động";
  });

  // HUD Controls: Reset Camera to Hero View
  resetCameraBtn.addEventListener("click", () => {
    galaxy.resetCamera();
  });

  // HUD Controls: Signature Glowing Heart Button opens memory carousel
  openGalleryBtn.addEventListener("click", () => {
    modal.open(nextQuickMemoryIndex);
    nextQuickMemoryIndex = (nextQuickMemoryIndex + 1) % MEMORIES.length;
  });

  // Live listen to OS / browser prefers-reduced-motion changes
  reducedMotionQuery.addEventListener("change", (e) => {
    isReducedMotion = e.matches;
    galaxy.setReducedMotion(isReducedMotion);
    modal.setReducedMotion(isReducedMotion);
  });

  window.addEventListener("beforeunload", () => {
    cursor.dispose();
    galaxy.dispose();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
