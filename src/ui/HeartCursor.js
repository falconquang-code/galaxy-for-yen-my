import gsap from "gsap";

/**
 * Con trỏ vòng sáng trái tim mượt mà trên máy tính (chỉ kích hoạt với fine pointer,
 * sử dụng gsap.quickTo để tối ưu GPU compositor và tự tắt khi bật reduced-motion).
 */
export class HeartCursor {
  constructor(element) {
    this.el = element;
    this.isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    this.isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.isVisible = false;

    if (!this.el || !this.isFinePointer || this.isReducedMotion) return;

    this.el.classList.add("is-active");
    this.xTo = gsap.quickTo(this.el, "x", { duration: 0.24, ease: "power3.out" });
    this.yTo = gsap.quickTo(this.el, "y", { duration: 0.24, ease: "power3.out" });

    this._onMove = (e) => {
      if (!this.isVisible) {
        this.isVisible = true;
        gsap.set(this.el, { x: e.clientX - 17, y: e.clientY - 17 });
        gsap.to(this.el, { opacity: 1, duration: 0.25 });
      }
      this.xTo(e.clientX - this.el.offsetWidth / 2);
      this.yTo(e.clientY - this.el.offsetHeight / 2);

      const target = e.target;
      const interactiveDom =
        target instanceof Element && Boolean(target.closest("button, a, [role='button']"));
      if (interactiveDom) {
        this.setHovering(true);
      } else if (!this.sceneHovering) {
        this.setHovering(false);
      }
    };

    this._onLeave = () => {
      this.isVisible = false;
      gsap.to(this.el, { opacity: 0, duration: 0.2 });
    };

    window.addEventListener("pointermove", this._onMove, { passive: true });
    document.addEventListener("pointerleave", this._onLeave);
  }

  setSceneHover(active) {
    this.sceneHovering = active;
    this.setHovering(active);
  }

  setHovering(active) {
    if (!this.el) return;
    this.el.classList.toggle("is-hovering", Boolean(active));
  }

  dispose() {
    if (this._onMove) {
      window.removeEventListener("pointermove", this._onMove);
      document.removeEventListener("pointerleave", this._onLeave);
    }
  }
}
