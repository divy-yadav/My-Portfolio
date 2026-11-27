import { useRef } from "react";
import { objects } from "./objects";
import { useCursorRepulsion } from "./useCursorRepulsion";

const artwork = import.meta.glob("../../../assets/img/inside my mind/*.png", {
  eager: true, query: "?url", import: "default",
});

export function FloatingObject({ src, width, height, x, y, widthPercent, angle = 0, strength = 1 }) {
  return (
    <div data-floating-object data-strength={strength} data-angle={angle}
      className="mental-anchor"
      style={{ left: x + "%", top: y + "%", width: widthPercent + "%", "--angle": angle + "deg" }}>
      <div data-idle-layer>
        <div data-force-layer>
          <img src={src} width={width} height={height} loading="lazy" decoding="async" draggable={false} alt="" />
        </div>
      </div>
    </div>
  );
}

export default function MindObjects() {
  const field = useRef(null);
  useCursorRepulsion(field, { radius: 360, maxDistance: 230 });
  return (
    <div className="mental-field" ref={field}>
      {objects.map(({ file, ...placement }) => (
        <FloatingObject key={file} src={artwork["../../../assets/img/inside my mind/" + file]} {...placement} />
      ))}
    </div>
  );
}
