export const SLOT_COUNT = 16;
const step = 360 / SLOT_COUNT;
const radians = Math.PI / 180;
export const wrap = (n, size) => ((n % size) + size) % size;
const clamp = n => Math.min(1, Math.max(0, n));

export function reelScene(expansion, turn = 0) {
  const e = clamp(expansion);
  return {
    radius: 460 + 1340 * e, tilt: -22 * (1 - e), roll: -20 * (1 - e),
    perspective: 1000 - 550 * e, scale: 0.52 + 1.78 * e, turn,
  };
}

// The camera looks down the negative Z axis. A yaw of zero faces the viewer.
export function reelPose(angle, formation, scene) {
  const rest = wrap(angle + 180, 360) - 180;
  const rank = (rest + 180) / step;
  const dealt = clamp((formation - 0.66 * rank / (SLOT_COUNT - 1)) / 0.34);
  const yaw = -180 + (rest + 180) * (1 - (1 - dealt) ** 3) + scene.turn;
  const x = -Math.sin(yaw * radians) * scene.radius;
  const z = -Math.cos(yaw * radians) * scene.radius;
  return {
    x, y: 0, z, yaw, scale: scene.scale, appear: rank === 0 ? 1 : clamp(dealt * 4),
    behindCamera: z * Math.cos(scene.tilt * radians) >= scene.perspective,
  };
}

// A slot receives its next post as it crosses the hidden, camera-side seam.
export function reelIndex(slot, turn, count) {
  const signedSlot = wrap(slot + SLOT_COUNT / 2, SLOT_COUNT) - SLOT_COUNT / 2;
  const lap = Math.floor((signedSlot * step + turn + 180) / 360);
  return wrap(signedSlot - SLOT_COUNT * lap, count);
}

// Reserve a clear angular gutter even when two landscape posts meet at the seam.
export function reelWidth(scene, landscape) {
  const slotWidth = 2 * scene.radius * Math.tan(Math.PI / SLOT_COUNT);
  return Math.min(landscape ? 480 : 310, slotWidth * .98 / scene.scale);
}

export function intersectsFrame(pose, scene, width, fit, frameWidth) {
  if (pose.behindCamera) return false;
  const yaw = pose.yaw * radians;
  const half = width * pose.scale / 2;
  function project(edge) {
    const x = pose.x + edge * Math.cos(yaw);
    const z = pose.z - edge * Math.sin(yaw);
    return fit * x * scene.perspective / Math.max(1, scene.perspective - z);
  }
  const a = project(-half), b = project(half);
  return Math.min(a, b) < frameWidth / 2 && Math.max(a, b) > -frameWidth / 2;
}
