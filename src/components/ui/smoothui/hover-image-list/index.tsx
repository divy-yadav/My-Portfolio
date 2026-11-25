"use client";

import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "framer-motion";
import type { FocusEvent, PointerEvent, ReactNode } from "react";
import { useCallback, useEffect, useRef, useState } from "react";

export interface HoverImageListItem {
  alt: string;
  href?: string;
  id: string;
  image: string;
  meta?: string;
  title: string;
}

export type HoverImageListRevealMode = "cursor" | "fixed";

export interface HoverImageListProps {
  className?: string;
  follow?: boolean;
  imageSize?: number;
  items: HoverImageListItem[];
  onActiveChange?: (item: HoverImageListItem, index: number) => void;
  revealMode?: HoverImageListRevealMode;
  onSelect?: (item: HoverImageListItem, index: number) => void;
}

type ActivationSource = "focus" | "pointer" | null;

const DEFAULT_IMAGE_SIZE = 240;
const SPRING_CONFIG = { damping: 26, stiffness: 260 };
const SKEW_SPRING_CONFIG = { damping: 18, stiffness: 220 };
const MAX_SKEW = 8;
const SKEW_FACTOR = 0.12;
const MAX_FRAME_DELTA_MS = 50;

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const HoverImageList = ({
  className,
  follow = true,
  imageSize = DEFAULT_IMAGE_SIZE,
  items,
  onActiveChange,
  revealMode = "cursor",
  onSelect,
}: HoverImageListProps) => {
  const shouldReduceMotion = useReducedMotion();
  const [isHoverDevice, setIsHoverDevice] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [activationSource, setActivationSource] =
    useState<ActivationSource>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const lastPointerRef = useRef<{ t: number; x: number; y: number } | null>(
    null
  );
  const pendingPointerRef = useRef<{ x: number; y: number } | null>(null);
  const frameRequestedRef = useRef(false);
  const rafIdRef = useRef<number | null>(null);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const skew = useMotionValue(0);
  const springX = useSpring(x, SPRING_CONFIG);
  const springY = useSpring(y, SPRING_CONFIG);
  const springSkew = useSpring(skew, SKEW_SPRING_CONFIG);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
    setIsHoverDevice(mediaQuery.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setIsHoverDevice(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  useEffect(
    () => () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    },
    []
  );

  const isFixedPosition =
    shouldReduceMotion ||
    !isHoverDevice ||
    activationSource === "focus" ||
    revealMode === "fixed";

  const activateRow = (index: number, source: ActivationSource) => {
    setActiveIndex(index);
    setActivationSource(source);
  };

  const deactivateRow = (source: ActivationSource) => {
    setActiveIndex((current) => (current === null ? current : null));
    setActivationSource((current) => (current === source ? null : current));
  };

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      if (isFixedPosition) {
        return;
      }

      pendingPointerRef.current = { x: event.clientX, y: event.clientY };

      if (frameRequestedRef.current) {
        return;
      }
      frameRequestedRef.current = true;

      rafIdRef.current = requestAnimationFrame((now) => {
        frameRequestedRef.current = false;
        const pending = pendingPointerRef.current;
        const container = containerRef.current;
        if (!(pending && container)) {
          return;
        }

        const rect = container.getBoundingClientRect();
        const localX = pending.x - rect.left;
        const localY = pending.y - rect.top;

        if (follow) {
          let vx = 0;
          if (lastPointerRef.current) {
            const dt = Math.min(
              now - lastPointerRef.current.t,
              MAX_FRAME_DELTA_MS
            );
            if (dt > 0) {
              vx = (localX - lastPointerRef.current.x) / dt;
            }
          }
          lastPointerRef.current = { t: now, x: localX, y: localY };
          skew.set(clamp(vx * SKEW_FACTOR, -MAX_SKEW, MAX_SKEW));
        }

        x.set(localX - imageSize / 2);
        y.set(localY - imageSize / 2);
      });
    },
    [isFixedPosition, follow, imageSize, skew, x, y]
  );

  const handleListPointerLeave = () => {
    deactivateRow("pointer");
    lastPointerRef.current = null;
  };

  const handleListBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (
      activationSource === "focus" &&
      !event.currentTarget.contains(event.relatedTarget)
    ) {
      deactivateRow("focus");
    }
  };

  const activeItem = activeIndex === null ? null : items[activeIndex];

  const previewPositionStyle = isFixedPosition
    ? { height: imageSize, width: imageSize }
    : {
        height: imageSize,
        left: 0,
        top: 0,
        width: imageSize,
        x: follow ? springX : x,
        y: follow ? springY : y,
      };

  const renderRowContent = (item: HoverImageListItem, index: number): ReactNode => (
    <>
      <span className="mom-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <span className="mom-name">
          {item.title}
      </span>
    </>
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: only tracks pointer/focus leaving the list bounds to clear the preview
    <div
      className={`mom-list-root ${className ?? ""}`.trim()}
      onBlur={handleListBlur}
      onPointerLeave={handleListPointerLeave}
      onPointerMove={handlePointerMove}
      ref={containerRef}
    >
      <ul className="mom-list">
        {items.map((item, index) => (
          <li className="mom-list-item" key={item.id}>
            {item.href ? (
              <a
                className="mom-row"
                href={item.href}
                onFocus={() => { activateRow(index, "focus"); onActiveChange?.(item, index); }}
                onMouseEnter={() => {
                  if (isHoverDevice) {
                    activateRow(index, "pointer");
                    onActiveChange?.(item, index);
                  }
                }}
                data-role={item.id}
                onClick={() => onSelect?.(item, index)}
              >
                {renderRowContent(item, index)}
              </a>
            ) : (
              <button
                className="mom-row"
                aria-pressed={selectedIndex === index}
                onFocus={() => { activateRow(index, "focus"); onActiveChange?.(item, index); }}
                onMouseEnter={() => {
                  if (isHoverDevice) {
                    activateRow(index, "pointer");
                    onActiveChange?.(item, index);
                  }
                }}
                data-role={item.id}
                onClick={() => { setSelectedIndex(index); onSelect?.(item, index); }}
                type="button"
              >
                {renderRowContent(item, index)}
              </button>
            )}
          </li>
        ))}
      </ul>

      <div
        aria-hidden="true"
        className="mom-preview-layer"
      >
        <motion.div
          animate={
            shouldReduceMotion
              ? { opacity: activeItem ? 1 : 0 }
              : { opacity: activeItem ? 1 : 0, scale: activeItem ? 1 : 0.94 }
          }
          className={`mom-preview${isFixedPosition ? " mom-preview--fixed" : ""}`}
          initial={{ opacity: 0, scale: shouldReduceMotion ? 1 : 0.94 }}
          style={{
            ...previewPositionStyle,
            skewX: shouldReduceMotion || isFixedPosition ? 0 : springSkew,
          }}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { bounce: 0.1, duration: 0.25, type: "spring" }
          }
        >
          <AnimatePresence initial={false}>
            {activeItem ? (
              <motion.img
                alt={activeItem.alt}
                animate={
                  shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
                }
                className="mom-preview-image"
                exit={
                  shouldReduceMotion
                    ? { opacity: 0, transition: { duration: 0 } }
                    : { opacity: 0, scale: 0.96 }
                }
                initial={
                  shouldReduceMotion
                    ? { opacity: 0 }
                    : { opacity: 0, scale: 0.96 }
                }
                key={activeItem.id}
                src={activeItem.image}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : { bounce: 0.1, duration: 0.25, type: "spring" }
                }
              />
            ) : null}
          </AnimatePresence>
        </motion.div>
      </div>
    </div>
  );
};

export default HoverImageList;
