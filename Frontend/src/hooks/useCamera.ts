import { useCallback, useEffect, useRef, useState } from 'react';

type PermissionState = 'granted' | 'denied' | 'pending';

export default function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [cameraPermission, setCameraPermission] = useState<PermissionState>('pending');
  const [error, setError] = useState<string | null>(null);

  const startCamera = useCallback(async (constraints: MediaStreamConstraints = { video: { width: 1280, height: 720 } }) => {
    try {
      setError(null);
      const ms = await navigator.mediaDevices.getUserMedia(constraints);
      setStream(ms);
      setCameraPermission('granted');

      if (videoRef.current) {
        try {
          videoRef.current.muted = true;
          videoRef.current.srcObject = ms;
          const p = videoRef.current.play();
          if (p && typeof (p as any).then === 'function') p.catch(() => {});
        } catch (e) {
          // ignore
        }
      }

      return ms;
    } catch (err: any) {
      setCameraPermission('denied');
      if (err && err.name === 'NotAllowedError') {
        setError('Camera permission denied. Please allow camera access in your browser settings.');
      } else if (err && err.name === 'NotFoundError') {
        setError('No camera found.');
      } else if (err && err.name === 'NotReadableError') {
        setError('Camera is already in use.');
      } else {
        setError('Unable to access camera.');
      }
      throw err;
    }
  }, []);

  const stopCamera = useCallback(() => {
    try {
      if (stream) stream.getTracks().forEach((t) => t.stop());
    } catch (e) {
      // ignore
    } finally {
      setStream(null);
      if (videoRef.current) {
        try { videoRef.current.pause(); } catch {}
        try { (videoRef.current as any).srcObject = null; } catch {}
      }
      setCameraPermission('pending');
    }
  }, [stream]);

  const captureFromCamera = useCallback((width = 640, height = 480): string | null => {
    const video = videoRef.current;
    if (!video) return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, width, height);
    return canvas.toDataURL('image/png');
  }, []);

  useEffect(() => {
    return () => {
      try {
        if (stream) stream.getTracks().forEach((t) => t.stop());
      } catch (e) {
        // ignore
      }
    };
  }, [stream]);

  return {
    videoRef,
    stream,
    cameraPermission,
    error,
    startCamera,
    stopCamera,
    captureFromCamera,
  } as const;
}
