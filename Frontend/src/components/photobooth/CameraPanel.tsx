import React, { useEffect, useRef, useState } from 'react';

interface Props {
  onCapture: (dataUrl: string) => void;
  countdown: number | null;
  setCountdown: (v: number | null) => void;
  shots?: number;
  onSequenceComplete?: (dataUrls: string[]) => void;
  emitIndividualShots?: boolean;
}

const FILTERS = [
  { key: 'none', label: 'None' },
  { key: 'bw', label: 'B&W' },
  { key: 'sepia', label: 'Sepia' },
  { key: 'vivid', label: 'Vivid' },
];

export default function CameraPanel({ onCapture, countdown, setCountdown, shots, onSequenceComplete, emitIndividualShots = true }: Props) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [frozenImage, setFrozenImage] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<string>('none');
  const [selectedCountdown, setSelectedCountdown] = useState<number>(3);
  const [multiCapturing, setMultiCapturing] = useState<boolean>(false);
  const [currentShot, setCurrentShot] = useState<number>(0);

  useEffect(() => {
    let mounted = true;
    const start = async () => {
      try {
        setLoading(true);
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        if (!mounted) return;
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setError(null);
      } catch (err: any) {
        setError(err?.message || 'Camera access denied');
      } finally {
        setLoading(false);
      }
    };

    start();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(t => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const doCapture = async (): Promise<string | null> => {
    const video = videoRef.current;
    if (!video) return null;

    const canvas = document.createElement('canvas');
    const w = video.videoWidth || video.clientWidth || 1280;
    const h = video.videoHeight || video.clientHeight || Math.round(w * 0.75);
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    if (selectedFilter === 'bw') ctx.filter = 'grayscale(100%) contrast(1.05)';
    if (selectedFilter === 'sepia') ctx.filter = 'sepia(70%)';
    if (selectedFilter === 'vivid') ctx.filter = 'saturate(1.4) contrast(1.05)';

    ctx.drawImage(video, 0, 0, w, h);
    const dataUrl = canvas.toDataURL('image/png');

    setFrozenImage(dataUrl);
    try { video.pause(); } catch (e) {}

    if (!multiCapturing || emitIndividualShots) {
      onCapture(dataUrl);
    }

    // Auto-resume after 800ms
    setTimeout(async () => {
      setFrozenImage(null);
      try { if (videoRef.current && streamRef.current) await videoRef.current.play(); } catch (e) {}
    }, 800);

    return dataUrl;
  };

  const startCountdownAndCapture = (seconds = 3): Promise<string | null> => {
    return new Promise<string | null>((resolve) => {
      if (loading || error) {
        resolve(null);
        return;
      }

      if (!seconds || seconds <= 0) {
        doCapture().then((d) => resolve(d));
        return;
      }

      setCountdown(seconds);
      let s = seconds;
      const id = setInterval(() => {
        s -= 1;
        setCountdown(s > 0 ? s : 0);
        if (s <= 0) {
          clearInterval(id);
          setCountdown(null);
          doCapture().then((d) => resolve(d));
        }
      }, 1000);
    });
  };

  const startMultiCapture = async (count = 1) => {
    const c = Math.max(1, Math.floor(count || 1));
    setMultiCapturing(true);
    setCurrentShot(0);
    const captured: string[] = [];
    for (let i = 0; i < c; i++) {
      setCurrentShot(i + 1);
      const data = await startCountdownAndCapture(selectedCountdown);
      if (data) captured.push(data);
      await new Promise((r) => setTimeout(r, 300));
      try { if (videoRef.current && streamRef.current) await videoRef.current.play(); } catch (e) {}
    }
    setMultiCapturing(false);
    setCurrentShot(0);

    if (typeof onSequenceComplete === 'function') onSequenceComplete(captured);
  };

  const retry = async () => {
    setError(null);
    setLoading(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
    } catch (e: any) {
      setError(e?.message || 'Camera access denied');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="relative rounded-xl bg-black flex-1 overflow-hidden shadow-inner">
        {loading && (
          <div className="absolute inset-0 flex items-center justify-center z-20 bg-black/60 text-white">Initializing camera...</div>
        )}
        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center z-20 bg-red-50 text-red-700 p-6">
            <div className="font-semibold mb-2">Camera Error</div>
            <div className="text-sm mb-4">{error}</div>
            <div className="flex gap-2">
              <button onClick={retry} className="px-4 py-2 bg-blue-600 text-white rounded">Retry</button>
            </div>
          </div>
        )}

        <video ref={videoRef} className="w-full h-full object-cover aspect-video" playsInline muted />

        {/* countdown overlay */}
        {countdown != null && (
          <div className="absolute inset-0 flex items-center justify-center z-30 pointer-events-none">
            <div className="text-white text-8xl font-extrabold bg-black/50 px-8 py-4 rounded-lg animate-pulse">{countdown > 0 ? countdown : ''}</div>
          </div>
        )}

        {frozenImage && (
          <div className="absolute inset-0 z-25">
            <img src={frozenImage} alt="captured" className="w-full h-full object-cover" />
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        {/* Filters */}
        <div className="flex items-center gap-2">
          {FILTERS.map(f => (
            <button
              key={f.key}
              onClick={() => setSelectedFilter(f.key)}
              className={`px-3 py-1 rounded-md text-sm border ${selectedFilter === f.key ? 'bg-gray-900 text-white border-gray-900' : 'bg-white text-gray-700'}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-600">Countdown</label>
            <select
              value={String(selectedCountdown)}
              onChange={(e) => setSelectedCountdown(Number(e.target.value))}
              className="text-sm px-2 py-1 border rounded bg-white"
            >
              <option value="0">Off</option>
              <option value="1">1s</option>
              <option value="2">2s</option>
              <option value="3">3s</option>
              <option value="5">5s</option>
            </select>
          </div>

            <div className="text-xs text-gray-500 hidden sm:block">Press <kbd className="px-2 py-0.5 bg-gray-100 rounded">C</kbd> to capture</div>

            <div className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                
                {/* UPDATED BUTTON: 
                   1. Removed gradients. Uses explicit solid color 'bg-indigo-600' to ensure visibility.
                   2. Removed Camera Icon.
                   3. Removed 'Resume' button (it was below this).
                */}
                <button
                  onClick={() => startMultiCapture(shots || 1)}
                  disabled={multiCapturing}
                  aria-busy={multiCapturing}
                  style={{ backgroundColor: '#4f46e5' }} // Force solid Indigo color
                  className={`text-white px-6 py-2 rounded-full shadow-lg flex items-center gap-2 hover:opacity-90 ${multiCapturing ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <span className="font-semibold">{multiCapturing ? 'Capturing...' : 'Capture'}</span>
                </button>

                {multiCapturing && (
                  <div className="text-sm text-gray-600 mt-2">Shot {currentShot} of {shots || 1}</div>
                )}
                
                {multiCapturing && (
                  <div className="w-40 h-2 bg-gray-200 rounded mt-2 overflow-hidden">
                    <div className="h-full bg-indigo-500" style={{ width: `${Math.round(((currentShot - 1) / (shots || 1)) * 100)}%` }} />
                  </div>
                )}
              </div>
            </div>
        </div>
      </div>
    </div>
  );
}