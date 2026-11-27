import { useLayoutEffect } from "react";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const radians = Math.PI / 180;

// Exact solution for a critically damped spring with a constant target during dt.
function advance(axis, target, frequency, dt) {
  const offset = axis.value - target;
  const impulse = axis.velocity + frequency * offset;
  const decay = Math.exp(-frequency * dt);
  axis.value = target + (offset + impulse * dt) * decay;
  axis.velocity = (axis.velocity - frequency * impulse * dt) * decay;
  return axis.value;
}

export function useCursorRepulsion(fieldRef, { radius = 250, maxDistance = 140, maxRotation = 15 } = {}) {
  useLayoutEffect(() => {
    const field = fieldRef.current;
    const gsap = window.gsap;
    if (!field || !gsap) return;
    const board = field.closest(".mental-board") || field.parentElement;
    const media = gsap.matchMedia();

    media.add("(prefers-reduced-motion: no-preference)", () => {
      const hover = window.matchMedia("(any-hover: hover) and (any-pointer: fine)");
      const items = Array.from(field.querySelectorAll("[data-floating-object]"), (anchor, index) => {
        const idle = anchor.querySelector("[data-idle-layer]");
        const force = anchor.querySelector("[data-force-layer]");
        return {
          anchor, idle, force,
          weight: Number(anchor.dataset.strength),
          baseAngle: Number(anchor.dataset.angle),
          phase: index * 2.39996,
          period: 3 + ((index * 7) % 17) * 3 / 16,
          amplitude: 4 + (index % 5),
          x: { value: 0, velocity: 0 }, y: { value: 0, velocity: 0 },
          rotation: { value: 0, velocity: 0 },
          directionX: Math.cos(index * 2.39996), directionY: Math.sin(index * 2.39996),
          idleX: gsap.quickSetter(idle, "x", "px"), idleY: gsap.quickSetter(idle, "y", "px"),
          forceX: gsap.quickSetter(force, "x", "px"), forceY: gsap.quickSetter(force, "y", "px"),
          turn: gsap.quickSetter(force, "rotation", "deg"),
        };
      });
      let width, height, elapsed = 0, visible = false, running = false;
      let pointer = null, speed = 0;

      function measure() {
        const bounds = field.getBoundingClientRect();
        width = bounds.width;
        height = bounds.height;
        for (const item of items) {
          // Only the children move. The anchor is always the original Figma box.
          const rect = item.anchor.getBoundingClientRect();
          item.cx = rect.left - bounds.left + rect.width / 2;
          item.cy = rect.top - bounds.top + rect.height / 2;
          item.halfW = rect.width / 2;
          item.halfH = rect.height / 2;
        }
      }
      function forgetPointer() { pointer = null; speed = 0; }
      function move(event) {
        if (event.pointerType === "touch" || !hover.matches) return;
        if (pointer) {
          const seconds = Math.max(.004, (event.timeStamp - pointer.time) / 1000);
          const velocity = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) / seconds;
          speed = Math.max(speed, Math.min(1, velocity / 1500));
        }
        pointer = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      }

      function tick(_time, deltaMs) {
        const dt = Math.min(deltaMs / 1000, .05);
        elapsed += dt;
        speed *= Math.exp(-dt * 7);
        // One viewport read also keeps a stationary mouse accurate during native or smooth scrolling.
        const rect = pointer && field.getBoundingClientRect();
        if (pointer && (pointer.x < rect.left || pointer.x > rect.right ||
            pointer.y < rect.top || pointer.y > rect.bottom)) forgetPointer();
        const idleFade = Math.min(1, elapsed / .8);
        for (const item of items) {
          let magnitude = 0;
          if (pointer) {
            const dx = item.cx - (pointer.x - rect.left);
            const dy = item.cy - (pointer.y - rect.top);
            const distance = Math.hypot(dx, dy);
            if (distance > .001) {
              item.directionX = dx / distance;
              item.directionY = dy / distance;
            }
            const proximity = Math.max(0, 1 - distance / radius);
            const influence = proximity * (2 - proximity);
            magnitude = maxDistance * Math.min(1, influence * item.weight * (1.2 + .8 * speed));
          }
          const targetX = item.directionX * magnitude;
          const targetY = item.directionY * magnitude;
          // About one second to settle on release; slightly quicker to respond on approach.
          const frequency = 8 + 12 * magnitude / maxDistance;
          const x = advance(item.x, targetX, frequency, dt);
          const y = advance(item.y, targetY, frequency, dt);
          const turn = advance(item.rotation, maxRotation * (targetX + .3 * targetY) /
            (maxDistance * Math.hypot(1, .3)), frequency, dt);
          const phase = elapsed * 2 * Math.PI / item.period + item.phase;
          const floatX = idleFade * item.amplitude * .65 * Math.cos(phase);
          const floatY = idleFade * item.amplitude * Math.sin(phase);
          const rotation = clamp(turn, -maxRotation, maxRotation);
          const angle = (item.baseAngle + rotation) * radians;
          const cos = Math.abs(Math.cos(angle)), sin = Math.abs(Math.sin(angle));
          const extentX = item.halfW * cos + item.halfH * sin;
          const extentY = item.halfW * sin + item.halfH * cos;
          // Constrain the combined drift and force, including the rotated corners.
          const limit = Math.min(1, maxDistance / (Math.hypot(x + floatX, y + floatY) || 1));
          const shiftedX = clamp((x + floatX) * limit, extentX - item.cx, width - extentX - item.cx);
          const shiftedY = clamp((y + floatY) * limit, extentY - item.cy, height - extentY - item.cy);
          item.idleX(floatX); item.idleY(floatY);
          item.forceX(shiftedX - floatX); item.forceY(shiftedY - floatY);
          item.turn(rotation);
        }
      }

      function syncTicker() {
        const active = visible && !document.hidden;
        if (active === running) return;
        running = active;
        if (active) { measure(); gsap.ticker.add(tick); }
        else { gsap.ticker.remove(tick); forgetPointer(); }
      }
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        syncTicker();
      });
      const resize = new ResizeObserver(measure);
      resize.observe(field);
      for (const item of items) resize.observe(item.anchor);
      observer.observe(field);
      board.addEventListener("pointermove", move, { passive: true });
      board.addEventListener("pointerleave", forgetPointer);
      board.addEventListener("pointercancel", forgetPointer);
      window.addEventListener("blur", forgetPointer);
      hover.addEventListener("change", forgetPointer);
      document.addEventListener("visibilitychange", syncTicker);
      return () => {
        observer.disconnect();
        resize.disconnect();
        gsap.ticker.remove(tick);
        board.removeEventListener("pointermove", move);
        board.removeEventListener("pointerleave", forgetPointer);
        board.removeEventListener("pointercancel", forgetPointer);
        window.removeEventListener("blur", forgetPointer);
        hover.removeEventListener("change", forgetPointer);
        document.removeEventListener("visibilitychange", syncTicker);
        for (const { idle, force } of items) gsap.set([idle, force], { clearProps: "transform" });
      };
    });
    return () => media.revert();
  }, [fieldRef, radius, maxDistance, maxRotation]);
}
