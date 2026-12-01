import dimensions from "../../assets/reels/dimensions.json";
import sky from "../../assets/img/Palette-Knife Starry Night Village.webp";

const covers = import.meta.glob("../../assets/reels/*.webp", { eager: true, import: "default" });
const previews = import.meta.glob("../../assets/reels/*.mp4", { eager: true, import: "default" });
// Start on a landscape reel, flanked by two portraits. The remaining posts are
// sequenced for a mix of formats as the visitor turns the cylinder.
const sequence = [
  "DZxf5fkT_7k", "Dbv4_6KTpgr", "DaC_WJ-s0KK", "Db8xZNwzusW",
  "DasAjrkzDoB", "DdZuB0lTQZz", "Db5KU5IsYP4", "DfU3PLLNsSx",
  "Dc75dFbTzgJ", "DfVOb_YT031", "DdTOE0HTW1q", "DfocDpyIE7H",
  "DfjziFVobfT", "DfZ82CyBHM-", "DfrwAduzkys", "Df4ueg5Tlat",
  "DZZNvzZMnDx", "DdRI6khTXS-",
];
export { sky };
export const reels = sequence.map((code, index) => ({
  code, url: "https://www.instagram.com/p/" + code + "/",
  label: "Open Becoming Divy post " + (index + 1) + " on Instagram",
  landscape: dimensions[code][0] > dimensions[code][1],
  cover: covers["../../assets/reels/" + code + ".webp"],
  preview: previews["../../assets/reels/" + code + ".mp4"],
}));

export const entranceAssets = new Set([sky]);
for (const index of [0, 1, 2, reels.length - 1, reels.length - 2]) {
  const reel = reels[index];
  entranceAssets.add(reel.cover);
  if (reel.preview) entranceAssets.add(reel.preview);
}
