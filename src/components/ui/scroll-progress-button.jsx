import { useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import "./scroll-progress-button.css";

gsap.registerPlugin(ScrollToPlugin);

const colors = { light: "#AD0825", dark: "#FFFFFF" };

export function ScrollProgressButton() {
  const control = useRef(null);
  const ring = useRef(null);
  const tooltip = useRef(null);
  const returnTween = useRef(null);

  useLayoutEffect(() => {
    const node = control.current;
    const scroller = document.scrollingElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let visible;
    let color;

    function update() {
      frame = 0;
      const limit = scroller.scrollHeight - scroller.clientHeight;
      const progress = limit > 0 ? gsap.utils.clamp(0, 1, scroller.scrollTop / limit) : 0;
      ring.current.style.strokeDashoffset = String(1 - progress);
      const percentage = Math.round(progress * 100) + "%";
      if (tooltip.current.textContent !== percentage) tooltip.current.textContent = percentage;

      const show = scroller.scrollTop > 20 && limit > 20;
      if (show !== visible) {
        visible = show;
        node.dataset.visible = String(show);
        gsap.to(node, { autoAlpha: show ? 1 : 0, duration: reduced.matches ? 0 : 0.24, overwrite: "auto" });
      }
      if (!show) return;

      const { left, top, width, height } = node.getBoundingClientRect();
      const surface = document.elementsFromPoint(left + width / 2, top + height / 2)
        .find(element => !node.contains(element) && element.closest("[data-scroll-surface]"));
      const tone = surface?.closest("[data-scroll-surface]")?.dataset.scrollSurface;
      const nextColor = colors[tone] ?? colors.dark;
      if (nextColor !== color) {
        color = nextColor;
        gsap.to(node, { color, duration: reduced.matches ? 0 : 0.25, overwrite: "auto" });
      }
    }

    function scheduleUpdate() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.body);
    observer.observe(document.documentElement);
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    update();

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      cancelAnimationFrame(frame);
      gsap.killTweensOf(node);
      returnTween.current?.kill();
    };
  }, []);

  function backToTop() {
    if (document.activeElement === control.current) {
      const main = document.querySelector("main");
      if (main) {
        if (!main.hasAttribute("tabindex")) {
          main.tabIndex = -1;
          main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
        }
        main.focus({ preventScroll: true });
      }
    }
    returnTween.current?.kill();
    returnTween.current = gsap.to(window, {
      scrollTo: { y: 0, autoKill: true },
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 0.8,
      ease: "power3.out",
    });
  }

  return <button type="button" className="scroll-progress-button" ref={control}
    aria-label="Back to top" onClick={backToTop}>
    <svg className="scroll-progress-icon" viewBox="0 0 48 48" aria-hidden="true">
      <circle className="scroll-progress-track" cx="24" cy="24" r="21" />
      <circle className="scroll-progress-ring" ref={ring} cx="24" cy="24" r="21"
        pathLength="1" transform="rotate(-90 24 24)" />
      <path className="scroll-progress-arrow" d="M24 31V17m-5 5 5-5 5 5" />
    </svg>
    <span className="scroll-progress-tooltip" aria-hidden="true" ref={tooltip}>0%</span>
  </button>;
}
