import { useEffect, useRef } from 'react';

type Pending = {
  resolve: (value: any) => void;
  reject: (err: any) => void;
};

export default function useImageWorker() {
  const workerRef = useRef<Worker | null>(null);
  const pendingRef = useRef<Record<string, Pending>>({});
  const idCounter = useRef(0);

  useEffect(() => {
    // Use Vite-friendly worker import
    const w = new Worker(new URL('../workers/imageWorker.ts', import.meta.url), { type: 'module' });
    workerRef.current = w;

    w.onmessage = (ev) => {
      const { id, type, ...rest } = ev.data || {};
      if (!id) return;
      const p = pendingRef.current[String(id)];
      if (!p) return;
      if (type === 'processed' || type === 'exported') {
        p.resolve(rest.blob);
        delete pendingRef.current[String(id)];
        return;
      }
      if (type === 'error') {
        p.reject(new Error(rest.message || 'worker error'));
        delete pendingRef.current[String(id)];
        return;
      }
      if (type === 'ready') {
        p.resolve(true);
        delete pendingRef.current[String(id)];
        return;
      }
    };

    w.onerror = (err) => {
      // reject all pending
      Object.values(pendingRef.current).forEach((p) => p.reject(err));
      pendingRef.current = {};
    };

    // initialize
    const initId = String(++idCounter.current);
    pendingRef.current[initId] = { resolve: () => {}, reject: () => {} };
    w.postMessage({ id: initId, type: 'init' });

    return () => {
      w.terminate();
      workerRef.current = null;
      pendingRef.current = {};
    };
  }, []);

  function postAndWait(type: string, payload: any) {
    return new Promise<Blob>((resolve, reject) => {
      const id = String(++idCounter.current);
      pendingRef.current[id] = { resolve, reject };
      workerRef.current?.postMessage({ id, type, payload }, payload && payload.transfer || []);
    });
  }

  async function processBitmap(bitmap: ImageBitmap, ops: Array<{ name: string; value: any }> = []) {
    // Transfer ImageBitmap
    return postAndWait('processBitmap', { bitmap, ops, transfer: [bitmap] });
  }

  async function exportPNG(width: number, height: number, drawCommands: any[]) {
    return postAndWait('exportPNG', { width, height, drawCommands });
  }

  return { processBitmap, exportPNG };
}
