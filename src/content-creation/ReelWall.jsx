import { useEffect, useRef, useState } from "react";
import { useAnimationFrame, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { reels, entranceAssets, sky } from "./reels";
import { SLOT_COUNT, reelIndex, reelPose, reelScene, reelWidth, intersectsFrame } from "./reel-pose.mjs";
import { playPreview, stopPreview } from "./playback";

const slots = Array.from({ length: SLOT_COUNT }, (_, i) => i);
function style(node, prop, value) {
  if (node.style.getPropertyValue(prop) !== value) node.style.setProperty(prop, value);
}
function bindPost(card, reel) {
  if (card.dataset.post === reel.code) return;
  card.dataset.post = reel.code;
  card.dataset.format = reel.landscape ? "wide" : "tall";
  card.dataset.media = reel.preview ? "video" : "photo";
  card.href = reel.url;
  card.setAttribute("aria-label", reel.label);
  card.firstElementChild.src = reel.cover;
  const video = card.lastElementChild;
  stopPreview(video);
  if (video.hasAttribute("src")) { video.removeAttribute("src"); video.load(); }
}

export function ReelWall({ formation, expansion, done, report, pageRef }) {
  const frame = useRef(null), ring = useRef(null), cards = useRef([]);
  const playHint = useRef(null);
  const target = useMotionValue(0);
  const rotation = useSpring(target, { stiffness: 135, damping: 27, mass: 0.85 });
  const reduced = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const state = useRef({
    drag: null, blockClick: false, hover: null, point: null, ticks: 0, onScreen: true,
    width: 1, height: 1, resumeAt: 0,
  }).current;

  useEffect(() => {
    const node = frame.current;
    const resize = () => { state.width = node.clientWidth; state.height = node.clientHeight; };
    resize();
    const size = new ResizeObserver(resize);
    size.observe(node);
    const pauseVideos = () => cards.current.forEach(card => { if (card) stopPreview(card.lastElementChild); });
    const visibility = new IntersectionObserver(([entry]) => {
      state.onScreen = entry.isIntersecting;
      if (!state.onScreen) pauseVideos();
    });
    visibility.observe(node);
    const onHide = () => { if (document.hidden) pauseVideos(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      size.disconnect(); visibility.disconnect();
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [state]);

  function steer(delta) {
    const next = target.get() + delta;
    state.resumeAt = performance.now() + 1100;
    target.set(next);
    if (reduced) rotation.jump(next);
  }
  useEffect(() => {
    if (!done) return;
    const node = pageRef.current;
    function wheel(e) {
      if (e.ctrlKey || e.metaKey) return;
      if (document.documentElement.scrollHeight <= window.innerHeight + 1) e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      steer(delta * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? state.height : 1) * 0.12);
    }
    let touch = null;
    function startTouch(e) {
      touch = e.touches.length === 1 && !frame.current.contains(e.target) ? e.touches[0] : null;
    }
    function moveTouch(e) {
      const next = e.touches[0];
      if (!touch || e.touches.length !== 1 || touch.identifier !== next.identifier) return;
      steer((touch.clientY - next.clientY) * 0.12);
      touch = next;
    }
    function endTouch() { touch = null; }
    node.addEventListener("wheel", wheel, { passive: false });
    node.addEventListener("touchstart", startTouch, { passive: true });
    node.addEventListener("touchmove", moveTouch, { passive: true });
    node.addEventListener("touchend", endTouch);
    node.addEventListener("touchcancel", endTouch);
    return () => {
      node.removeEventListener("wheel", wheel);
      node.removeEventListener("touchstart", startTouch);
      node.removeEventListener("touchmove", moveTouch);
      node.removeEventListener("touchend", endTouch);
      node.removeEventListener("touchcancel", endTouch);
    };
  }, [done, reduced, target, rotation, state, pageRef]);

  useAnimationFrame((_, dt) => {
    if (!state.onScreen || document.hidden || !ring.current) return;
    const e = expansion.get(), f = formation.get();
    if (done && !reduced && !paused && !state.drag &&
      !frame.current.querySelector(":focus-visible") && performance.now() > state.resumeAt) {
      target.set(target.get() + Math.min(dt, 45) * 0.014);
    }
    const turn = rotation.get();
    const scene = reelScene(e, turn);
    const node = ring.current;
    const startFit = Math.min(state.width / 1400, state.height / 930);
    const endFit = Math.min(state.width / (state.width < 600 ? 480 : 1650), state.height / 430);
    const fit = startFit + (endFit - startFit) * e;
    style(node, "--fit", fit.toFixed(4));
    style(node, "--perspective", scene.perspective.toFixed(2) + "px");
    style(node, "--tilt", scene.tilt.toFixed(3) + "deg");
    style(node, "--roll", scene.roll.toFixed(3) + "deg");
    style(node, "--card-scale", scene.scale.toFixed(4));
    const tallWidth = reelWidth(scene, false), wideWidth = reelWidth(scene, true);
    style(node, "--tall-width", tallWidth.toFixed(2) + "px");
    style(node, "--wide-width", wideWidth.toFixed(2) + "px");
    if (++state.ticks % 3 === 0 && state.point && !state.drag) {
      const { x, y } = state.point;
      state.hover = document.elementFromPoint(x, y)?.closest(".reel-card") ?? null;
    }
    const hint = state.hover?.dataset.media === "photo" ? "View on Instagram ↗" : "Watch on Instagram ↗";
    if (playHint.current.textContent !== hint) playHint.current.textContent = hint;
    playHint.current.toggleAttribute("data-visible", Boolean(done && state.point && !state.drag && state.hover));
    for (const slot of slots) {
      const card = cards.current[slot];
      if (!card) continue;
      const reel = reels[reelIndex(slot, turn, reels.length)];
      bindPost(card, reel);
      const pose = reelPose(slot * 360 / SLOT_COUNT, f, scene);
      const inFrame = intersectsFrame(pose, scene, reel.landscape ? wideWidth : tallWidth, fit, state.width);
      const hidden = pose.appear <= 0 || pose.behindCamera || (done && !inFrame);
      style(card, "visibility", hidden ? "hidden" : "visible");
      style(card, "opacity", String(+pose.appear.toFixed(3)));
      if (!hidden) {
        style(card, "--x", pose.x.toFixed(2) + "px");
        style(card, "--z", pose.z.toFixed(2) + "px");
        style(card, "--yaw", pose.yaw.toFixed(3) + "deg");
      }
      const facing = scene.radius + scene.perspective * Math.cos(pose.yaw * Math.PI / 180) > 0;
      const video = card.lastElementChild;
      const play = done && inFrame && facing && !paused && !reduced;
      if (reel.preview && !video.hasAttribute("src") && (play || (!done && entranceAssets.has(reel.preview)))) {
        video.src = reel.preview;
      }
      if (play && reel.preview) playPreview(video, performance.now());
      else stopPreview(video);
      const tab = done && inFrame && facing ? 0 : -1;
      if (card.tabIndex !== tab) card.tabIndex = tab;
    }
  });
  function endDrag(event) {
    if (state.drag?.id !== event.pointerId) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    state.drag = null;
  }
  return <section className="reel-frame" ref={frame} aria-label="Becoming Divy reel wall"
    tabIndex={done ? 0 : -1}
    onKeyDown={e => {
      if (!done || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
      e.preventDefault(); steer(e.key === "ArrowLeft" ? 22.5 : -22.5);
    }}
    onPointerDown={e => {
      if (!done || e.button !== 0 || !e.isPrimary || e.target.closest("button")) return;
      state.blockClick = false;
      state.drag = { id: e.pointerId, start: e.clientX, last: e.clientX };
    }}
    onPointerMove={e => {
      state.point = e.pointerType === "mouse" ? { x: e.clientX, y: e.clientY } : null;
      if (state.point) {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = Math.max(4, Math.min(e.clientX - rect.left + 12, rect.width - playHint.current.offsetWidth - 4));
        const y = Math.max(4, Math.min(e.clientY - rect.top + 14, rect.height - 26));
        style(playHint.current, "transform", `translate3d(${x}px,${y}px,0)`);
      }
      const d = state.drag;
      if (!d || d.id !== e.pointerId) return;
      if (!state.blockClick && Math.abs(e.clientX - d.start) < 5) return;
      state.blockClick = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      steer(-(e.clientX - d.last) * 100 / state.width);
      d.last = e.clientX;
    }}
    onPointerUp={endDrag} onPointerCancel={endDrag}
    onPointerLeave={() => { state.hover = null; state.point = null; if (!state.blockClick) state.drag = null; }}
    onClickCapture={e => { if (state.blockClick && e.detail && !e.target.closest("button")) { e.preventDefault(); state.blockClick = false; } }}>
    <img className="reel-sky" src={sky} alt="" onLoad={() => report(sky)} onError={() => report(sky, false)}/>
    <div className="camera-fit" ref={ring}><div className="camera"><div className="cylinder">
      {slots.map(slot => <a key={slot} ref={el => { cards.current[slot] = el; }}
        className="reel-card" href={reels[reelIndex(slot, 0, reels.length)].url}
        target="_blank" rel="noopener noreferrer" draggable="false" tabIndex={-1}>
        <img alt="" draggable="false" onLoad={e => report(e.currentTarget.getAttribute("src"))}
          onError={e => report(e.currentTarget.getAttribute("src"), false)}/>
        <video muted loop playsInline preload="auto" disablePictureInPicture
          onPlaying={e => { if (!e.currentTarget.paused) e.currentTarget.dataset.visible = "true"; }}
          onPause={e => { if (e.currentTarget.paused) delete e.currentTarget.dataset.visible; }}
          onLoadedData={e => report(e.currentTarget.getAttribute("src"))}
          onError={e => report(e.currentTarget.getAttribute("src"), false)}/>
      </a>)}
    </div></div></div>
    <span ref={playHint} className="reel-play-hint" aria-hidden="true">Watch on Instagram ↗</span>
    {done && !reduced && <button className="wall-pause" type="button" onClick={() => setPaused(!paused)}
      aria-label={paused ? "Resume reel wall" : "Pause reel wall"}>{paused ? "▶" : "Ⅱ"}</button>}
  </section>;
}
