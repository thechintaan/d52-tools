import { useCallback, useEffect, useRef, useState } from "react";

/** Front camera stream with mirrored frame grabs. Errors are plain-language messages. */
export function useCamera() {
  const video = useRef<HTMLVideoElement | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const [active, setActive] = useState(false);

  const stop = useCallback(() => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; if (video.current) video.current.srcObject = null; setActive(false); }, []);

  const start = useCallback(async (): Promise<string | null> => {
    if (!navigator.mediaDevices?.getUserMedia) return "No camera is available in this browser.";
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (!video.current) { const v = document.createElement("video"); v.playsInline = true; v.muted = true; video.current = v; }
      video.current.srcObject = s; await video.current.play().catch(() => {});
      setActive(true); return null;
    } catch (e) {
      return (e as Error).name === "NotAllowedError" ? "Camera permission was declined. You can allow it in your browser’s site settings." : "Couldn’t start a camera here. Try another browser, or use a photo.";
    }
  }, []);

  /** Current frame, mirrored, scaled so its long side is at most `maxSide`. Null until the camera has a frame. */
  const grab = useCallback((maxSide: number) => {
    const v = video.current; if (!v || !v.videoWidth) return null;
    const k = Math.min(1, maxSide / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k);
    const x = c.getContext("2d")!; x.setTransform(-1, 0, 0, 1, c.width, 0); x.drawImage(v, 0, 0, c.width, c.height);
    return { canvas: c, w: v.videoWidth, h: v.videoHeight };
  }, []);

  useEffect(() => stop, [stop]);
  return { active, start, stop, grab };
}
