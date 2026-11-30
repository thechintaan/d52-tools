/* Pookie Memo — hand tracking for the globe. On-device only (MediaPipe Tasks
   Vision, bundled locally under js/vendor/vision — no network calls). Reads
   the live camera feed already running for the globe backdrop; emits a
   per-frame { present, dx, dy, openness, point } reading via a callback so
   globe.js can drive its existing rotation/zoom state from a hand instead of
   (or alongside) pointer drag. This file is an ES module (needs a real
   `import`); it publishes itself as window.Gesture for the classic-script
   rest of the app to consume, same pattern as Store/Capture/Wall. */
import { FilesetResolver, HandLandmarker } from "./vendor/vision/vision_bundle.mjs";

const WASM_PATH = "js/vendor/vision/wasm";
const MODEL_PATH = "js/vendor/vision/hand_landmarker.task";

let landmarkerPromise = null;

function loadLandmarker() {
  if (landmarkerPromise) return landmarkerPromise;
  landmarkerPromise = (async () => {
    const fileset = await FilesetResolver.forVisionTasks(WASM_PATH);
    const base = { modelAssetPath: MODEL_PATH };
    try {
      return await HandLandmarker.createFromOptions(fileset, {
        baseOptions: Object.assign({ delegate: "GPU" }, base),
        runningMode: "VIDEO",
        numHands: 1,
      });
    } catch (e) {
      // No WebGL / GPU delegate unavailable — CPU still works, just slower.
      return await HandLandmarker.createFromOptions(fileset, {
        baseOptions: Object.assign({ delegate: "CPU" }, base),
        runningMode: "VIDEO",
        numHands: 1,
      });
    }
  })();
  return landmarkerPromise;
}

// Thumb-tip-to-index-tip distance, normalized by the hand's own wrist→middle-
// knuckle span so it reads the same regardless of how far the hand is from
// the camera. ~0 = pinched shut, ~1 = fully spread.
function pinchOpenness(pts) {
  const thumb = pts[4], index = pts[8], wrist = pts[0], midMcp = pts[9];
  const handSpan = Math.hypot(wrist.x - midMcp.x, wrist.y - midMcp.y) || 0.001;
  const raw = Math.hypot(thumb.x - index.x, thumb.y - index.y) / handSpan;
  return Math.max(0, Math.min(1, (raw - 0.3) / 1.3));
}

// A "point" gesture: index finger extended, the other three curled in. Each
// finger's state is judged by comparing wrist→tip distance against
// wrist→knuckle distance — orientation-agnostic (works with the hand held
// any which way), unlike comparing raw y-coordinates.
function dist3(a, b) { return Math.hypot(a.x - b.x, a.y - b.y, (a.z || 0) - (b.z || 0)); }
function isPointing(pts) {
  const wrist = pts[0];
  const extended = (tip, mcp) => dist3(wrist, pts[tip]) > dist3(wrist, pts[mcp]) * 1.25;
  const curled = (tip, mcp) => dist3(wrist, pts[tip]) < dist3(wrist, pts[mcp]) * 1.15;
  return extended(8, 5) && curled(12, 9) && curled(16, 13) && curled(20, 17);
}

// Tracks one <video> element's hand over time. Calls onFrame(reading) every
// animation frame; stop() tears down the loop (does not touch the camera
// stream itself — that's owned by whoever passed in the video).
function createTracker(video, onFrame) {
  let stopped = false;
  let raf = null;
  let lastPoint = null;
  let smoothedOpenness = 0.5;

  async function loop() {
    if (stopped) return;
    let lm;
    try { lm = await loadLandmarker(); } catch (e) { lm = null; }
    if (!lm || video.readyState < 2 || !video.videoWidth) {
      raf = requestAnimationFrame(loop);
      return;
    }
    let result = null;
    try { result = lm.detectForVideo(video, performance.now()); } catch (e) { result = null; }

    if (result && result.landmarks && result.landmarks.length) {
      const pts = result.landmarks[0];
      const midMcp = pts[9]; // roughly the palm centre — stabler than the wrist point
      const point = { x: midMcp.x, y: midMcp.y }; // normalized 0..1, raw (unmirrored) video space
      const openness = pinchOpenness(pts);
      smoothedOpenness += (openness - smoothedOpenness) * 0.25;

      let dx = 0, dy = 0;
      if (lastPoint) { dx = point.x - lastPoint.x; dy = point.y - lastPoint.y; }
      lastPoint = point;

      onFrame({ present: true, dx, dy, openness: smoothedOpenness, point, pointing: isPointing(pts) });
    } else {
      lastPoint = null;
      onFrame({ present: false });
    }
    if (!stopped) raf = requestAnimationFrame(loop);
  }
  raf = requestAnimationFrame(loop);
  return { stop() { stopped = true; if (raf) cancelAnimationFrame(raf); } };
}

window.Gesture = { loadLandmarker, createTracker };
