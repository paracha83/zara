import { useCallback, useEffect, useRef, useState } from 'react';

const MIN_SNAPSHOT_INTERVAL_MS = 3000;
const MAX_FRAME_WIDTH = 640;

/**
 * Opt-in camera awareness for a live voice session.
 * The camera never starts automatically. A still frame is shared only after
 * Zara detects a new user speech turn, and the stream is stopped with voice.
 */
export function useCameraAwareness() {
  const [isEnabled, setIsEnabled] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastSnapshotAtRef = useRef(0);

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!isEnabled || !video || !stream) return;
    video.srcObject = stream;
    void video.play().catch(() => undefined);
  }, [isEnabled]);

  const stopCameraAwareness = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
    lastSnapshotAtRef.current = 0;
    setIsEnabled(false);
  }, []);

  const startCameraAwareness = useCallback(async () => {
    setError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('Camera access is not available in this browser or desktop runtime.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: 'user',
          width: { ideal: MAX_FRAME_WIDTH },
          height: { ideal: 480 },
          frameRate: { ideal: 5, max: 10 },
        },
      });
      streamRef.current = stream;
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play().catch(() => undefined);
      }
      setIsEnabled(true);
      return true;
    } catch (cameraError) {
      const message =
        cameraError instanceof Error
          ? cameraError.message
          : 'Camera permission was not granted.';
      setError(message);
      setIsEnabled(false);
      return false;
    }
  }, []);

  const captureSnapshot = useCallback(() => {
    const stream = streamRef.current;
    const video = videoRef.current;
    if (
      !stream ||
      !video ||
      video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA
    ) {
      return null;
    }
    const now = Date.now();
    if (now - lastSnapshotAtRef.current < MIN_SNAPSHOT_INTERVAL_MS) return null;
    const sourceWidth = video.videoWidth;
    const sourceHeight = video.videoHeight;
    if (!sourceWidth || !sourceHeight) return null;
    const width = Math.min(sourceWidth, MAX_FRAME_WIDTH);
    const height = Math.max(1, Math.round((sourceHeight / sourceWidth) * width));
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    if (!context) return null;
    context.drawImage(video, 0, 0, width, height);
    const imageUrl = canvas.toDataURL('image/jpeg', 0.55);
    if (!imageUrl.startsWith('data:image/jpeg;base64,')) return null;
    lastSnapshotAtRef.current = now;
    return imageUrl;
  }, []);

  const sendCameraSnapshot = useCallback((channel: RTCDataChannel) => {
    if (channel.readyState !== 'open') return false;
    const imageUrl = captureSnapshot();
    if (!imageUrl) return false;
    try {
      channel.send(JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: 'A fresh camera snapshot is attached because the user enabled camera awareness. Use it as visual context for the current question. Describe only what is clearly visible; do not infer identity or sensitive traits.',
            },
            {
              type: 'input_image',
              image_url: imageUrl,
              detail: 'low',
            },
          ],
        },
      }));
      return true;
    } catch {
      return false;
    }
  }, [captureSnapshot]);

  return {
    isEnabled,
    error,
    videoRef,
    startCameraAwareness,
    stopCameraAwareness,
    sendCameraSnapshot,
    captureSnapshot,
  };
}
