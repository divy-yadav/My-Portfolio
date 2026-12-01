// One pending request per element. A recycled slot may receive a late rejection
// from its previous source, which must never block playback of the current post.
const attempts = new WeakMap();

export function stopPreview(video) {
  attempts.delete(video);
  if (!video.paused) video.pause();
  delete video.dataset.visible;
}

export function playPreview(video, now) {
  if (!video.paused || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) return;
  const previous = attempts.get(video);
  if (previous && now < previous.retryAt) return;
  const attempt = { retryAt: Infinity };
  attempts.set(video, attempt);
  video.play().then(() => {
    if (attempts.get(video) === attempt) attempts.delete(video);
  }).catch(() => {
    if (attempts.get(video) === attempt) attempt.retryAt = performance.now() + 1000;
  });
}
