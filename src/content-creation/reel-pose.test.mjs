import test from "node:test";
import assert from "node:assert/strict";
import { reelPose, reelScene, reelIndex, reelWidth, intersectsFrame, SLOT_COUNT } from "./reel-pose.mjs";

const angles = Array.from({length: SLOT_COUNT}, (_, n) => n * 360 / SLOT_COUNT);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8);

test("both formats leave sky between neighboring cards throughout expansion", () => {
  for (const e of [0, .25, .5, .75, 1]) {
    const scene = reelScene(e);
    for (const wide of [true, false]) {
      const half = reelWidth(scene, wide) * scene.scale / 2;
      assert.ok(2 * Math.atan(half / scene.radius) < 2 * Math.PI / SLOT_COUNT);
    }
  }
});
test("a partially visible outer reel still qualifies for playback", () => {
  const scene = reelScene(1);
  const pose = reelPose(67.5, 1, scene);
  const width = 2 * Math.abs(pose.x * scene.perspective / (scene.perspective - pose.z)) - 8;
  assert.ok(intersectsFrame(pose, scene, reelWidth(scene, true), 1, width));
  assert.equal(intersectsFrame(pose, scene, reelWidth(scene, true), 1, 160), false);
});

test("all cards start at the front and just one is visible", () => {
  const poses = angles.map(a => reelPose(a, 0, reelScene(0)));
  poses.forEach(p => { close(p.x, 0); close(p.z, 460); });
  assert.equal(poses.filter(p => p.appear > 0).length, 1);
});
test("cards deal in angular order", () => {
  const scene = reelScene(0);
  assert.ok(reelPose(-157.5, 0.1, scene).appear > 0);
  assert.equal(reelPose(90, 0.1, scene).appear, 0);
});
test("every dealt card lands on its circle, faces inward, and follows the turn", () => {
  const scene = reelScene(1, 45);
  angles.forEach(a => {
    const p = reelPose(a, 1, scene);
    close(p.x, -1800 * Math.sin((a + 45) * Math.PI / 180));
    close(p.z, -1800 * Math.cos((a + 45) * Math.PI / 180));
    close(p.y, 0); close(p.appear, 1); close(p.scale, 2.3);
  });
  assert.equal(reelPose(-45, 1, scene).behindCamera, false);
  assert.equal(reelPose(135, 1, scene).behindCamera, true);
});
test("camera interpolates continuously between the two views", () => {
  const mid = reelScene(0.5);
  assert.deepEqual([mid.radius, mid.tilt, mid.roll, mid.perspective], [1130, -11, -10, 725]);
});
test("sixteen slots expose all eighteen posts in either direction and only swap behind the camera", () => {
  for (const sign of [-1, 1]) {
    const seen = new Set();
    for (let t = 1; t <= 720; t++) {
      angles.forEach((a, slot) => {
        const index = reelIndex(slot, sign * t, 18);
        const pose = reelPose(a, 1, reelScene(1, sign * t));
        if (!pose.behindCamera) seen.add(index);
        if (index !== reelIndex(slot, sign * (t - 1), 18)) assert.ok(pose.behindCamera);
      });
    }
    assert.equal(seen.size, 18);
  }
});
