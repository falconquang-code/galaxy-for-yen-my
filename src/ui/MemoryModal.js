import gsap from "gsap";

/**
 * Quản lý thẻ kỷ niệm sử dụng phần tử <dialog> bản địa
 * (hỗ trợ showModal, Esc, focus management, light-dismiss fallback & điều hướng ảnh trước/sau).
 */
export class MemoryModal {
  constructor({ dialog, memories, onOpenChange }) {
    this.dialog = dialog;
    this.memories = memories;
    this.onOpenChange = onOpenChange;
    this.currentIndex = 0;
    this.isReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    this.imgEl = dialog.querySelector("#memory-image");
    this.tagEl = dialog.querySelector("#memory-tag");
    this.titleEl = dialog.querySelector("#memory-title");
    this.messageEl = dialog.querySelector("#memory-message");
    this.indexEl = dialog.querySelector("#memory-index");
    this.closeBtn = dialog.querySelector("#memory-close-btn");
    this.prevBtn = dialog.querySelector("#memory-prev-btn");
    this.nextBtn = dialog.querySelector("#memory-next-btn");
    this.mediaWrap = dialog.querySelector(".memory-media");
    this.copyWrap = dialog.querySelector(".memory-copy");

    this.bindEvents();
  }

  bindEvents() {
    this.closeBtn.addEventListener("click", () => this.close());
    this.prevBtn.addEventListener("click", () => this.step(-1));
    this.nextBtn.addEventListener("click", () => this.step(1));

    // Native close event covers Esc, back button, closedby="any", and closeBtn
    this.dialog.addEventListener("close", () => {
      this.dialog.returnValue = "";
      if (this.onOpenChange) this.onOpenChange(false);
    });

    // Keyboard Left/Right navigation while modal is open
    this.dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        this.step(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        this.step(1);
      }
    });

    // Fallback for browsers without native <dialog closedby="any"> (e.g. Safari)
    if (!("closedBy" in HTMLDialogElement.prototype)) {
      const isOutside = (e) => {
        const r = this.dialog.getBoundingClientRect();
        return (
          e.clientX < r.left ||
          e.clientX > r.right ||
          e.clientY < r.top ||
          e.clientY > r.bottom
        );
      };
      let pressedOutside = false;
      this.dialog.addEventListener("pointerdown", (e) => {
        pressedOutside = isOutside(e);
      });
      this.dialog.addEventListener("pointerup", (e) => {
        if (pressedOutside && isOutside(e)) {
          this.close();
        }
      });
    }
  }

  setReducedMotion(reduced) {
    this.isReducedMotion = reduced;
  }

  render(index, direction = 0) {
    const total = this.memories.length;
    this.currentIndex = ((index % total) + total) % total;
    const item = this.memories[this.currentIndex];

    const applyContent = () => {
      this.imgEl.src = item.image;
      this.imgEl.alt = `${item.title} — kỷ niệm cùng Trịnh Yến My`;
      this.tagEl.textContent = item.tag;
      this.titleEl.textContent = item.title;
      this.messageEl.textContent = item.message;
      this.indexEl.textContent = `${String(this.currentIndex + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;

      // Preload adjacent memory image for zero-lag stepping
      const nextItem = this.memories[(this.currentIndex + 1) % total];
      const preload = new Image();
      preload.src = nextItem.image;
    };

    if (direction === 0 || this.isReducedMotion) {
      applyContent();
      return;
    }

    // Subtle directional transition when stepping Prev / Next
    const offset = direction > 0 ? 18 : -18;
    gsap.killTweensOf([this.mediaWrap, this.copyWrap]);
    gsap
      .timeline()
      .to([this.mediaWrap, this.copyWrap], {
        opacity: 0,
        x: -offset * 0.6,
        duration: 0.16,
        ease: "power2.in",
        onComplete: applyContent,
      })
      .fromTo(
        [this.mediaWrap, this.copyWrap],
        { opacity: 0, x: offset },
        {
          opacity: 1,
          x: 0,
          duration: 0.28,
          ease: "power3.out",
          stagger: 0.04,
        }
      );
  }

  open(index = 0) {
    this.render(index, 0);
    if (!this.dialog.open) {
      this.dialog.showModal();
      if (this.onOpenChange) this.onOpenChange(true);
    }
  }

  step(delta) {
    this.render(this.currentIndex + delta, delta);
  }

  close() {
    if (this.dialog.open) {
      this.dialog.close();
    }
  }
}
