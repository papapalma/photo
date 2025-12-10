self.addEventListener('message', async (ev) => {
  const { id, type, payload } = ev.data || {};

  function post(data) {
    self.postMessage(Object.assign({ id }, data));
  }

  try {
    if (type === 'init') {
      post({ type: 'ready' });
      return;
    }

    if (type === 'processBitmap') {
      const { bitmap, ops } = payload;
      const w = bitmap.width;
      const h = bitmap.height;
      const canvas = new OffscreenCanvas(w, h);
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);

      for (const op of ops || []) {
        if (op.name === 'grayscale' && op.value) {
          const img = ctx.getImageData(0, 0, w, h);
          const d = img.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            const v = 0.2126 * r + 0.7152 * g + 0.0722 * b;
            d[i] = d[i + 1] = d[i + 2] = v;
          }
          ctx.putImageData(img, 0, 0);
        }
        if (op.name === 'brightness') {
          const img = ctx.getImageData(0, 0, w, h);
          const d = img.data;
          const delta = Math.round(255 * (op.value || 0));
          for (let i = 0; i < d.length; i += 4) {
            d[i] = Math.min(255, Math.max(0, d[i] + delta));
            d[i + 1] = Math.min(255, Math.max(0, d[i + 1] + delta));
            d[i + 2] = Math.min(255, Math.max(0, d[i + 2] + delta));
          }
          ctx.putImageData(img, 0, 0);
        }
      }

      const blob = await canvas.convertToBlob({ type: 'image/png', quality: 0.92 });
      post({ type: 'processed', blob });
      if (bitmap.close) bitmap.close();
      return;
    }

    if (type === 'exportPNG') {
      const { width, height, drawCommands } = payload;
      const canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      for (const cmd of drawCommands || []) {
        if (cmd.kind === 'image' && cmd.imageBitmap) {
          ctx.drawImage(cmd.imageBitmap, cmd.x || 0, cmd.y || 0, cmd.w || cmd.imageBitmap.width, cmd.h || cmd.imageBitmap.height);
        } else if (cmd.kind === 'rect') {
          ctx.fillStyle = cmd.fill || 'rgba(0,0,0,0)';
          ctx.fillRect(cmd.x || 0, cmd.y || 0, cmd.w || 0, cmd.h || 0);
        }
      }
      const outBlob = await canvas.convertToBlob({ type: 'image/png' });
      post({ type: 'exported', blob: outBlob });
      return;
    }

    post({ type: 'error', message: 'unknown type ' + type });
  } catch (e) {
    post({ type: 'error', message: e && e.message ? e.message : String(e) });
  }
});

export {};
