"use client";

// Adapted from the Componentry fisheye-infinite-grid registry component.
import {
  type HTMLAttributes,
  useEffect,
  useRef,
  useState,
} from "react";

export interface FisheyeGridItem {
  /** Image displayed inside the tile. */
  image: string;
  /** Accessible description for the image. */
  alt: string;
  /** Primary tile label. */
  title?: string;
  /** Secondary tile label, such as a year or category. */
  meta?: string;
}

export interface FisheyeInfiniteGridProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** Items repeated across the infinite field. */
  items: FisheyeGridItem[];
  onItemOpen: (index: number) => void;
  /** Width of each tile in CSS pixels. */
  tileWidth?: number;
  /** Height of each tile in CSS pixels. */
  tileHeight?: number;
  /** Expand the cells on wide fields to show roughly this many across. */
  visibleColumns?: number;
  /** Space between tiles in CSS pixels. */
  gap?: number;
  /** Strength of the lens warp. Set to 0 for a flat grid. */
  lensStrength?: number;
  /** Visual treatment for the grid surface and tile chrome. */
  theme?: "dark" | "light" | "system";
  /** Distance of the subtle ambient hover drift in CSS pixels. */
  hoverNudge?: number;
  /** Momentum retained after releasing a drag, from 0 to 1. */
  inertia?: number;
  /** Amount of movement produced by trackpad or mouse-wheel input. */
  wheelSensitivity?: number;
  /** Additional classes applied to the root container. */
  className?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const VERTEX_SHADER = `
  attribute vec2 a_position;
  varying vec2 v_uv;

  void main() {
    v_uv = a_position * 0.5 + 0.5;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform sampler2D u_texture;
  uniform vec2 u_resolution;
  uniform vec2 u_atlas_size;
  uniform vec2 u_offset;
  uniform float u_curvature;
  varying vec2 v_uv;

  vec4 sampleField(vec2 world) {
    vec2 uv = fract(world / u_atlas_size);
    return texture2D(u_texture, vec2(uv.x, 1.0 - uv.y));
  }

  float gaussianWeight(int tap) {
    if (tap == 0) return 6.0;
    if (tap == 1 || tap == -1) return 4.0;
    return 1.0;
  }

  void main() {
    vec2 centered = v_uv * 2.0 - 1.0;
    float aspect = u_resolution.x / max(u_resolution.y, 1.0);
    vec2 lens = vec2(centered.x * aspect, centered.y);
    float radius = dot(lens, lens) / (aspect * aspect + 1.0);
    float curve = u_curvature * (0.34 * radius + 0.12 * radius * radius);
    vec2 warped = lens / (1.0 + curve);
    vec2 warped_uv = vec2(warped.x / aspect, warped.y) * 0.5 + 0.5;
    vec2 world = vec2(
      warped_uv.x * u_resolution.x - u_offset.x,
      (1.0 - warped_uv.y) * u_resolution.y - u_offset.y
    );
    // Measure distance in screen pixels so the sharp center stays circular on resize.
    float focusDistance = length(centered * u_resolution) / min(u_resolution.x, u_resolution.y);
    float edge = smoothstep(0.322, 1.14, focusDistance);
    if (edge == 0.0) {
      gl_FragColor = sampleField(world);
      return;
    }
    float spread = edge * 2.4;
    vec4 sum = vec4(0.0);
    for (int y = -2; y <= 2; y++) {
      for (int x = -2; x <= 2; x++) {
        vec2 delta = vec2(float(x), float(y)) * spread;
        sum += sampleField(world + delta) * gaussianWeight(x) * gaussianWeight(y);
      }
    }
    vec4 blurred = sum / 256.0;
    // Anchor the fine dot screen to the lens so dragging the field doesn't make it shimmer.
    vec2 pixel = v_uv * u_resolution;
    vec2 dotCell = mod(pixel, 4.0) - vec2(2.0);
    float dotMask = 1.0 - smoothstep(0.45, 1.2, length(dotCell));
    float luminance = dot(blurred.rgb, vec3(0.2126, 0.7152, 0.0722));
    float ink = 1.0 - smoothstep(0.2, 0.7, luminance);
    gl_FragColor = vec4(mix(blurred.rgb, vec3(ink), 0.09 * edge * dotMask), blurred.a);
  }
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createProgram(gl: WebGLRenderingContext) {
  const vertex = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragment = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertex || !fragment) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function drawCoverImage(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const sourceWidth = width / scale;
  const sourceHeight = height / scale;
  const sourceX = (image.naturalWidth - sourceWidth) / 2;
  const sourceY = (image.naturalHeight - sourceHeight) / 2;
  context.drawImage(
    image,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    x,
    y,
    width,
    height,
  );
}

export function FisheyeInfiniteGrid({
  items: resolvedItems,
  onItemOpen,
  tileWidth = 238,
  tileHeight = 272,
  visibleColumns,
  gap = 0,
  lensStrength = 0.24,
  theme = "system",
  hoverNudge = 16,
  inertia = 0.94,
  wheelSensitivity = 0.42,
  className,
  style,
  "aria-label": ariaLabel = "Infinite draggable image grid",
  ...rest
}: FisheyeInfiniteGridProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const positionRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    x: 0,
    y: 0,
    time: 0,
  });
  const nudgeRef = useRef<{
    startedAt: number;
    x: number;
    y: number;
  } | null>(null);
  const reducedMotionRef = useRef(false);
  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">(
    theme === "light" ? "light" : "dark",
  );
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    if (theme !== "system") {
      setResolvedTheme(theme);
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const resolveSystemTheme = () => {
      const root = document.documentElement;
      setResolvedTheme(
        root.classList.contains("dark") ||
          (!root.classList.contains("light") && mediaQuery.matches)
          ? "dark"
          : "light",
      );
    };
    const observer = new MutationObserver(resolveSystemTheme);

    resolveSystemTheme();
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    mediaQuery.addEventListener("change", resolveSystemTheme);

    return () => {
      observer.disconnect();
      mediaQuery.removeEventListener("change", resolveSystemTheme);
    };
  }, [theme]);

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      powerPreference: "high-performance",
    });
    if (!gl) { setFallback(true); return; }

    const program = createProgram(gl);
    if (!program) { setFallback(true); return; }

    const positionBuffer = gl.createBuffer();
    const texture = gl.createTexture();
    if (!positionBuffer || !texture) { setFallback(true); return; }

    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const atlasSizeLocation = gl.getUniformLocation(program, "u_atlas_size");
    const offsetLocation = gl.getUniformLocation(program, "u_offset");
    const curvatureLocation = gl.getUniformLocation(program, "u_curvature");
    const textureLocation = gl.getUniformLocation(program, "u_texture");

    const safeTileWidth = Math.max(140, tileWidth);
    const safeTileHeight = Math.max(150, tileHeight);
    const safeGap = Math.max(0, gap);
    const cellWidth = safeTileWidth + safeGap;
    const cellHeight = safeTileHeight + safeGap;
    const atlasColumns = Math.max(2, Math.min(4, resolvedItems.length));
    const atlasRows = Math.max(
      2,
      Math.ceil(resolvedItems.length / atlasColumns),
    );
    const atlas = document.createElement("canvas");
    const atlasWidth = Math.ceil(atlasColumns * cellWidth);
    const atlasHeight = Math.ceil(atlasRows * cellHeight);
    const textureLimit = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    const density = Math.min(2, textureLimit / Math.max(atlasWidth, atlasHeight));
    atlas.width = Math.floor(atlasWidth * density);
    atlas.height = Math.floor(atlasHeight * density);
    const atlasContext = atlas.getContext("2d");
    if (!atlasContext) return;
    atlasContext.scale(atlas.width / atlasWidth, atlas.height / atlasHeight);

    const loadedImages: Array<HTMLImageElement | null> = Array.from(
      { length: resolvedItems.length },
      () => null,
    );
    let disposed = false;
    let animationFrame = 0;
    let previousFrame = performance.now();
    let viewWidth = 1;
    let viewHeight = 1;
    let fieldScale = 1;

    const uploadAtlas = () => {
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        atlas,
      );
    };

    const light = resolvedTheme === "light";
    const styles = getComputedStyle(root);
    const tileColor = (name: string, fallback: string) =>
      styles.getPropertyValue("--fisheye-" + name).trim() || fallback;
    const paper = tileColor("paper", light ? "#ffffff" : "#080808");
    const panel = tileColor("panel", light ? "#f4f4f2" : "#141414");
    const rule = tileColor("rule", light ? "#dededb" : "#323232");
    const label = tileColor("label", light ? "#343432" : "#b4b3af");

    const drawAtlas = () => {
      atlasContext.fillStyle = paper;
      atlasContext.fillRect(0, 0, atlasWidth, atlasHeight);
      atlasContext.textBaseline = "middle";
      atlasContext.font = '600 11px "Courier New", monospace';
      const inset = Math.round(safeTileWidth * 0.07);
      const imageWidth = safeTileWidth - inset * 2;
      const imageHeight = safeTileHeight - inset - 50;

      for (let index = 0; index < atlasColumns * atlasRows; index += 1) {
        const item = resolvedItems[index % resolvedItems.length]!;
        const image = loadedImages[index % resolvedItems.length];
        const column = index % atlasColumns;
        const row = Math.floor(index / atlasColumns);
        const x = column * cellWidth;
        const y = row * cellHeight;
        atlasContext.fillStyle = rule;
        atlasContext.fillRect(x, y, cellWidth, 1);
        atlasContext.fillRect(x, y, 1, cellHeight);
        atlasContext.fillStyle = panel;
        atlasContext.fillRect(x + inset, y + inset, imageWidth, imageHeight);
        if (image?.naturalWidth) {
          drawCoverImage(atlasContext, image, x + inset, y + inset, imageWidth, imageHeight);
        }
        const baseline = y + safeTileHeight - 25;
        atlasContext.fillStyle = label;
        atlasContext.textAlign = "left";
        atlasContext.fillText((item.title ?? item.alt).toUpperCase(), x + inset, baseline, imageWidth - 32);
        atlasContext.textAlign = "right";
        atlasContext.fillText(item.meta ?? String(index % resolvedItems.length + 1).padStart(2, "0"), x + safeTileWidth - inset, baseline);
      }

      uploadAtlas();
    };

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const syncMotionPreference = () => {
      reducedMotionRef.current = motionQuery.matches;
    };
    syncMotionPreference();
    motionQuery.addEventListener("change", syncMotionPreference);

    const safeInertia = clamp(inertia, 0, 0.98);

    const currentNudge = (time: number) => {
      const nudge = nudgeRef.current;
      if (!nudge) return { x: 0, y: 0, active: false };

      const elapsed = Math.max(0, time - nudge.startedAt);
      const progress = clamp(elapsed / 520, 0, 1);
      const settled = 1 - Math.pow(1 - progress, 3);
      const breathing = 1 + Math.sin(elapsed * 0.0042) * 0.07;
      const amount = settled * breathing;

      return {
        x: nudge.x * amount,
        y: nudge.y * amount,
        active: true,
      };
    };

    const renderGrid = (time: number) => {
      const nudge = currentNudge(time);
      gl.useProgram(program);
      gl.uniform2f(resolutionLocation, viewWidth, viewHeight);
      gl.uniform2f(atlasSizeLocation, atlasWidth * fieldScale, atlasHeight * fieldScale);
      gl.uniform2f(
        offsetLocation,
        positionRef.current.x + nudge.x,
        positionRef.current.y + nudge.y,
      );
      gl.uniform1f(curvatureLocation, clamp(lensStrength, 0, 2.5));
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.uniform1i(textureLocation, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      return nudge.active;
    };

    const tick = (time: number) => {
      const delta = Math.min(32, time - previousFrame);
      previousFrame = time;
      const drag = dragRef.current;
      const velocity = velocityRef.current;

      if (!drag.active && !reducedMotionRef.current) {
        positionRef.current.x += velocity.x * delta;
        positionRef.current.y += velocity.y * delta;
        const decay = Math.pow(safeInertia, delta / 16.667);
        velocity.x *= decay;
        velocity.y *= decay;
      } else if (!drag.active) {
        velocity.x = 0;
        velocity.y = 0;
      }

      const nudgeActive = renderGrid(time);
      const hasVelocity = Math.hypot(velocity.x, velocity.y) > 0.006;

      if (drag.active || hasVelocity || nudgeActive) {
        animationFrame = requestAnimationFrame(tick);
      } else {
        velocity.x = 0;
        velocity.y = 0;
        animationFrame = 0;
      }
    };

    const requestRender = () => {
      if (animationFrame) return;
      previousFrame = performance.now();
      animationFrame = requestAnimationFrame(tick);
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      viewWidth = Math.max(1, rect.width);
      viewHeight = Math.max(1, rect.height);
      fieldScale = visibleColumns && visibleColumns > 0
        ? Math.max(1, viewWidth / (cellWidth * visibleColumns))
        : 1;
      canvas.width = Math.max(1, Math.round(viewWidth * dpr));
      canvas.height = Math.max(1, Math.round(viewHeight * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      requestRender();
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(root);
    resize();

    resolvedItems.forEach((item, index) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.onload = () => {
        if (disposed) return;
        loadedImages[index] = image;
        drawAtlas();
        requestRender();
      };
      image.onerror = () => {
        if (disposed) return;
        drawAtlas();
        requestRender();
      };
      image.src = item.image;
    });
    drawAtlas();

    const commitNudge = (time: number) => {
      const nudge = currentNudge(time);
      if (!nudgeRef.current && !nudge.active) return;
      positionRef.current.x += nudge.x;
      positionRef.current.y += nudge.y;
      nudgeRef.current = null;
    };

    const onPointerEnter = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        event.buttons !== 0 ||
        reducedMotionRef.current ||
        dragRef.current.active ||
        hoverNudge <= 0
      ) {
        return;
      }

      const rect = root.getBoundingClientRect();
      const fromLeft = event.clientX < rect.left + rect.width / 2;
      const fromTop = event.clientY < rect.top + rect.height / 2;
      nudgeRef.current = {
        startedAt: performance.now(),
        x: (fromLeft ? 1 : -1) * hoverNudge,
        y: (fromTop ? 1 : -1) * hoverNudge * 0.42,
      };
      requestRender();
    };

    const onPointerLeave = () => {
      if (dragRef.current.active) return;
      commitNudge(performance.now());
    };

    // Use the same projection as the fragment shader to pick a tile, including
    // the negative coordinates produced by wrapping the field in either direction.
    const pickTile = (clientX: number, clientY: number) => {
      const rect = root.getBoundingClientRect();
      const x = 2 * (clientX - rect.left) / viewWidth - 1;
      const y = 2 * (clientY - rect.top) / viewHeight - 1;
      const aspect = viewWidth / viewHeight;
      const radius = (x*x*aspect*aspect + y*y) / (aspect*aspect + 1);
      const warp = 1 + clamp(lensStrength, 0, 2.5) * (0.34*radius + 0.12*radius*radius);
      const nudge = currentNudge(performance.now());
      const wrap = (v: number, size: number) => ((v % size) + size) % size;
      const u = wrap(((x/warp + 1)*viewWidth/2 - positionRef.current.x - nudge.x) / fieldScale, atlasWidth);
      const v = wrap(((y/warp + 1)*viewHeight/2 - positionRef.current.y - nudge.y) / fieldScale, atlasHeight);
      if (u % cellWidth >= safeTileWidth || v % cellHeight >= safeTileHeight) return;
      const index = Math.floor(v/cellHeight)*atlasColumns + Math.floor(u/cellWidth);
      onItemOpen(index % resolvedItems.length);
    };
    let pressX = 0, pressY = 0, moved = false;
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary || (event.target as Element).closest("button")) return;
      commitNudge(performance.now());
      pressX = event.clientX; pressY = event.clientY; moved = false;
      dragRef.current = {
        active: true,
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        time: performance.now(),
      };
      velocityRef.current = { x: 0, y: 0 };
      root.dataset.dragging = "true";
      root.setPointerCapture(event.pointerId);
      requestRender();
    };

    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) return;

      if (Math.hypot(event.clientX - pressX, event.clientY - pressY) > 6) moved = true;
      const bounds = root.getBoundingClientRect();
      const outsidePreview =
        event.clientX <= bounds.left ||
        event.clientY <= bounds.top ||
        event.clientX >= bounds.right ||
        event.clientY >= bounds.bottom;
      if (outsidePreview) {
        drag.active = false;
        root.dataset.dragging = "false";
        if (root.hasPointerCapture(event.pointerId)) {
          root.releasePointerCapture(event.pointerId);
        }
        requestRender();
        return;
      }

      const time = performance.now();
      const deltaTime = Math.max(8, time - drag.time);
      const deltaX = event.clientX - drag.x;
      const deltaY = event.clientY - drag.y;
      positionRef.current.x += deltaX;
      positionRef.current.y += deltaY;
      velocityRef.current.x = clamp(deltaX / deltaTime, -2.4, 2.4);
      velocityRef.current.y = clamp(deltaY / deltaTime, -2.4, 2.4);
      drag.x = event.clientX;
      drag.y = event.clientY;
      drag.time = time;
      requestRender();
    };

    const endDrag = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || drag.pointerId !== event.pointerId) return;
      drag.active = false;
      root.dataset.dragging = "false";
      if (root.hasPointerCapture(event.pointerId)) {
        root.releasePointerCapture(event.pointerId);
      }
      if (!moved && event.type === "pointerup") {
        velocityRef.current = { x: 0, y: 0 };
        pickTile(event.clientX, event.clientY);
      }
      requestRender();
    };

    const cancelDrag = () => {
      const drag = dragRef.current;
      if (!drag.active) return;
      drag.active = false;
      root.dataset.dragging = "false";
      if (root.hasPointerCapture(drag.pointerId)) {
        root.releasePointerCapture(drag.pointerId);
      }
      requestRender();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const directions: Record<string, [number, number]> = {
        ArrowLeft: [42, 0],
        ArrowRight: [-42, 0],
        ArrowUp: [0, 42],
        ArrowDown: [0, -42],
      };
      const direction = directions[event.key];
      if (!direction) return;
      event.preventDefault();
      commitNudge(performance.now());
      positionRef.current.x += direction[0];
      positionRef.current.y += direction[1];
      velocityRef.current = { x: 0, y: 0 };
      requestRender();
    };

    const onWheel = (event: WheelEvent) => {
      if (dragRef.current.active) return;
      event.preventDefault();
      commitNudge(performance.now());

      const modeMultiplier =
        event.deltaMode === WheelEvent.DOM_DELTA_LINE
          ? 16
          : event.deltaMode === WheelEvent.DOM_DELTA_PAGE
            ? Math.max(viewHeight, 1)
            : 1;
      const impulse = Math.max(0, wheelSensitivity) * 0.003;
      velocityRef.current.x = clamp(
        velocityRef.current.x - event.deltaX * modeMultiplier * impulse,
        -1.25,
        1.25,
      );
      velocityRef.current.y = clamp(
        velocityRef.current.y - event.deltaY * modeMultiplier * impulse,
        -1.25,
        1.25,
      );
      requestRender();
    };

    root.addEventListener("pointerenter", onPointerEnter);
    root.addEventListener("pointerleave", onPointerLeave);
    root.addEventListener("pointerdown", onPointerDown);
    root.addEventListener("pointermove", onPointerMove);
    root.addEventListener("pointerup", endDrag);
    root.addEventListener("pointercancel", endDrag);
    window.addEventListener("blur", cancelDrag);
    root.addEventListener("keydown", onKeyDown);
    root.addEventListener("wheel", onWheel, { passive: false });
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      motionQuery.removeEventListener("change", syncMotionPreference);
      root.removeEventListener("pointerenter", onPointerEnter);
      root.removeEventListener("pointerleave", onPointerLeave);
      root.removeEventListener("pointerdown", onPointerDown);
      root.removeEventListener("pointermove", onPointerMove);
      root.removeEventListener("pointerup", endDrag);
      root.removeEventListener("pointercancel", endDrag);
      window.removeEventListener("blur", cancelDrag);
      root.removeEventListener("keydown", onKeyDown);
      root.removeEventListener("wheel", onWheel);
      gl.deleteTexture(texture);
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
    };
  }, [
    gap,
    hoverNudge,
    inertia,
    lensStrength,
    resolvedItems,
    onItemOpen,
    resolvedTheme,
    tileHeight,
    tileWidth,
    visibleColumns,
    wheelSensitivity,
  ]);

  return (
    <div
      {...rest}
      ref={rootRef}
      role="region"
      tabIndex={0}
      aria-label={ariaLabel}
      data-dragging="false"
      className={["fisheye-field", className].filter(Boolean).join(" ")}
      style={style}
    >
      <canvas ref={canvasRef} aria-hidden="true" hidden={fallback} />
      <div className={fallback ? "art-index fallback" : "art-index"}>
        {resolvedItems.map((item, index) => (
          <button type="button" key={item.image} onClick={() => onItemOpen(index)}>
            {fallback && <img src={item.image} alt="" />}
            <span>{item.title}</span>
            {fallback && <span>{item.meta ?? String(index + 1).padStart(2, "0")}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}
