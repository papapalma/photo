import React, { useEffect, useRef, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { X, Image as ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import api from '../../services/api';

type Placeholder = { id: string; x: number; y: number; w: number; h: number };

type Props = { eventId?: string | number | null; open?: boolean; isOpen?: boolean; onClose: () => void; onSaved?: (data: any) => void };

export default function TemplateUploadModal({ eventId, open, isOpen, onClose, onSaved }: Props) {
  const visible = typeof open !== 'undefined' ? open : !!isOpen;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([]);
  const [overlayPreviews, setOverlayPreviews] = useState<string[]>([]);
  const [overlays, setOverlays] = useState<File[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const drawStartRef = useRef<{x:number;y:number}|null>(null);

  const lockedSizeRef = useRef<{w:number;h:number}|null>(null);
  useEffect(() => {
    if (!file || !canvasRef.current) return;
    const img = new Image();
    imgRef.current = img;
    img.onload = () => {
      const canvas = canvasRef.current!;
      // Lock initial canvas size to prevent zooming on subsequent edits
      if (!lockedSizeRef.current) {
        lockedSizeRef.current = { w: img.width, h: img.height };
      }
      const targetW = lockedSizeRef.current?.w ?? img.width;
      const targetH = lockedSizeRef.current?.h ?? img.height;
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0,0,canvas.width,canvas.height);
      // Draw scaled to the locked canvas size to avoid zoom jumps
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      drawAll();
    };
    img.src = URL.createObjectURL(file);
    return () => { 
      if (imgRef.current && imgRef.current.src.startsWith('blob:')) { 
        try { URL.revokeObjectURL(imgRef.current.src); } catch {}
      }
    };
  }, [file]);

  const setFileAndReset = (f: File | null) => { setFile(f); setPlaceholders([]); setSelected(null); lockedSizeRef.current = null; };

  const drawAll = () => {
    const canvas = canvasRef.current; const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    // Draw overlays
    overlayPreviews.forEach((url) => {
      const ov = new Image(); ov.src = url; ov.onload = () => {
        const ratio = Math.min(canvas.width/ov.width, canvas.height/ov.height, 1);
        const w = ov.width * ratio; const h = ov.height * ratio;
        ctx.drawImage(ov, (canvas.width - w)/2, (canvas.height - h)/2, w, h);
      };
    });
    placeholders.forEach((p) => {
      const x = p.x * canvas.width; const y = p.y * canvas.height; const w = p.w * canvas.width; const h = p.h * canvas.height;
      ctx.save();
      const isSel = selected === p.id;
      ctx.strokeStyle = isSel ? 'rgba(0,122,255,0.95)' : 'rgba(255,0,120,0.9)';
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.strokeRect(x,y,w,h);
      ctx.fillStyle = isSel ? 'rgba(0,122,255,0.06)' : 'rgba(255,0,120,0.06)';
      ctx.fillRect(x,y,w,h);
      if (isSel) {
        const s = 8; ctx.fillStyle = 'rgba(0,122,255,0.95)';
        ctx.fillRect(x-s/2,y-s/2,s,s); ctx.fillRect(x+w-s/2,y-s/2,s,s); ctx.fillRect(x-s/2,y+h-s/2,s,s); ctx.fillRect(x+w-s/2,y+h-s/2,s,s);
      }
      ctx.restore();
    });
  };

  useEffect(() => { if (imgRef.current && canvasRef.current) drawAll(); }, [placeholders, overlayPreviews, selected]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    // convert client coords -> canvas pixel coords (handle CSS scaling)
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const cx = (e.clientX - rect.left) * scaleX;
    const cy = (e.clientY - rect.top) * scaleY;

    let hit: string | null = null;
    for (let i = placeholders.length -1; i >= 0; i--) {
      const p = placeholders[i];
      const px = p.x * canvas.width;
      const py = p.y * canvas.height;
      const pw = p.w * canvas.width;
      const ph = p.h * canvas.height;
      if (cx >= px && cx <= px + pw && cy >= py && cy <= py + ph) { hit = p.id; break; }
    }
    if (hit) { setSelected(hit); return; }
    // store client coords for preview drawing but also store pixel start
    drawStartRef.current = { x: cx, y: cy };
    setDrawing(true);
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing || !canvasRef.current || !drawStartRef.current) return;
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x2 = (e.clientX - rect.left) * scaleX;
    const y2 = (e.clientY - rect.top) * scaleY;
    const sx = drawStartRef.current.x; const sy = drawStartRef.current.y;
    const x = Math.min(sx, x2), y = Math.min(sy, y2), w = Math.abs(sx - x2), h = Math.abs(sy - y2);
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    drawAll(); ctx.save(); ctx.setLineDash([6, 4]); ctx.strokeStyle = 'rgba(0,122,255,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    if (!drawing || !drawStartRef.current) { try { canvasRef.current.releasePointerCapture(e.pointerId); } catch {} return; }
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x2 = (e.clientX - rect.left) * scaleX;
    const y2 = (e.clientY - rect.top) * scaleY;
    const sx = drawStartRef.current.x; const sy = drawStartRef.current.y;
    const x = Math.min(sx, x2), y = Math.min(sy, y2), w = Math.abs(sx - x2), h = Math.abs(sy - y2);
    if (w > 8 && h > 8) {
      const ph: Placeholder = { id: 'ph-' + Date.now(), x: +(x / canvas.width).toFixed(6), y: +(y / canvas.height).toFixed(6), w: +(w / canvas.width).toFixed(6), h: +(h / canvas.height).toFixed(6) };
      setPlaceholders((s) => [...s, ph]); setSelected(ph.id);
    }
    setDrawing(false); drawStartRef.current = null; try { canvas.releasePointerCapture(e.pointerId); } catch {}
  };

  const handleOverlayFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    const imgs = files.filter(f => /^image\//.test(f.type)); if (!imgs.length) return;
    const urls = imgs.map(f => URL.createObjectURL(f)); setOverlays((s)=>[...s, ...imgs]); setOverlayPreviews((s)=>[...s, ...urls]);
  };

  const removeOverlay = (i:number) => { const url = overlayPreviews[i]; try { URL.revokeObjectURL(url); } catch {} setOverlayPreviews(s=>s.filter((_,j)=>j!==i)); setOverlays(s=>s.filter((_,j)=>j!==i)); };

  const updatePlaceholderField = (id:string, key: keyof Placeholder, percent: number) => { const n = Math.max(0, Math.min(100, percent))/100; setPlaceholders(prev => prev.map(p => p.id===id ? ({ ...p, [key]: n } as Placeholder) : p)); };

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number|null>(null);

  const handleSave = async () => {
    if (!file || !eventId) { toast.error('Select image and event'); return; }
    // include meta information so consumers know how many placeholders exist
    const config = {
      canvas: { w: imgRef.current?.width||0, h: imgRef.current?.height||0 },
      placeholders,
      overlays: overlays.map(f=>f.name),
      meta: { placeholderCount: placeholders?.length || 0 }
    };
    try {
      const fd = new FormData(); fd.append('background', file); overlays.forEach(f=>fd.append('overlays[]', f)); fd.append('config_json', JSON.stringify(config));
      setUploading(true); setUploadProgress(0);
      const resp = await api.post(`/events/${eventId}/templates`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('Template uploaded'); onSaved?.(resp?.data ?? resp); onClose();
    } catch (err:any) { console.error(err); toast.error(err?.message ?? 'Upload failed'); }
    finally { setUploading(false); setUploadProgress(null); }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-start justify-center p-6" onClick={onClose}>
      <Card className="w-full max-w-4xl mt-12" onClick={(e)=>e.stopPropagation()}>
        <div className="flex items-center justify-between p-4 border-b">
          <h3 className="text-lg font-semibold flex items-center gap-2"><ImageIcon className="w-5 h-5" /> Upload Template</h3>
          <div><Button variant="ghost" onClick={onClose}><X className="w-4 h-4" /></Button></div>
        </div>

        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <div className="mb-3"><input type="file" accept="image/*" onChange={(e)=>setFileAndReset(e.target.files?.[0]??null)} /></div>
            <div className="border rounded overflow-auto bg-gray-50">
              {file ? (
                <canvas
                  ref={canvasRef}
                  onPointerDown={onPointerDown}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                  style={{ touchAction: 'none', width: '100%', height: 'auto' }}
                />
              ) : (
                <div className="p-12 text-center text-gray-500">No image selected</div>
              )}
            </div>
          </div>

          <div className="md:col-span-1 space-y-3">
            <div><div className="font-medium">Placeholders</div><div className="text-xs text-gray-500">Draw rectangles on image</div></div>
            <div className="max-h-48 overflow-auto border rounded p-2 bg-white">
              {placeholders.length===0 && <div className="text-sm text-gray-400">No placeholders</div>}
              {placeholders.map(p=> (
                <div key={p.id} className={`flex items-center justify-between gap-2 p-2 rounded hover:bg-gray-50 ${selected===p.id ? 'bg-blue-50':''}`} onClick={()=>setSelected(p.id)}>
                  <div className="text-xs"><div className="font-medium">{p.id}</div><div className="text-gray-500">x:{(p.x*100).toFixed(1)}% y:{(p.y*100).toFixed(1)}% w:{(p.w*100).toFixed(1)}% h:{(p.h*100).toFixed(1)}%</div></div>
                  <div><Button size="sm" variant="ghost" onClick={()=>{ setPlaceholders(s=>s.filter(pp=>pp.id!==p.id)); if (selected===p.id) setSelected(null); }}>Remove</Button></div>
                </div>
              ))}
            </div>

            <div className="mt-2">
              {selected ? (
                (() => {
                  const ph = placeholders.find(pp => pp.id === selected)!;
                  return (
                    <div className="p-2 border rounded bg-white space-y-2">
                      <div className="font-medium">Edit Placeholder</div>
                      <div className="grid grid-cols-2 gap-2">
                        <label className="text-xs">X (%)<input className="w-full mt-1 p-1 border rounded text-sm" value={(ph.x*100).toFixed(2)} onChange={(e)=>updatePlaceholderField(ph.id,'x',parseFloat(e.target.value)||0)} /></label>
                        <label className="text-xs">Y (%)<input className="w-full mt-1 p-1 border rounded text-sm" value={(ph.y*100).toFixed(2)} onChange={(e)=>updatePlaceholderField(ph.id,'y',parseFloat(e.target.value)||0)} /></label>
                        <label className="text-xs">W (%)<input className="w-full mt-1 p-1 border rounded text-sm" value={(ph.w*100).toFixed(2)} onChange={(e)=>updatePlaceholderField(ph.id,'w',parseFloat(e.target.value)||0)} /></label>
                        <label className="text-xs">H (%)<input className="w-full mt-1 p-1 border rounded text-sm" value={(ph.h*100).toFixed(2)} onChange={(e)=>updatePlaceholderField(ph.id,'h',parseFloat(e.target.value)||0)} /></label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="sm" onClick={() => { setPlaceholders(prev=> prev.map(p=> p.id===ph.id?({...p, x: +(0.5 - p.w/2).toFixed(6), y: +(0.5 - p.h/2).toFixed(6)}) : p)); }}>Center</Button>
                        <Button size="sm" onClick={() => { setPlaceholders(prev=> prev.map(p=> p.id===ph.id?({...p, x:0, w:1, y: +(0.5 - p.h/2).toFixed(6)}) : p)); }}>Full Width</Button>
                        <Button size="sm" variant="destructive" onClick={() => { setPlaceholders(s=>s.filter(pp=>pp.id!==ph.id)); setSelected(null); }}>Delete</Button>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="text-sm text-gray-400">Select a placeholder to edit</div>
              )}
            </div>

            <div className="mt-2">
              <div className="font-medium">Overlays</div>
              <input type="file" accept="image/*" multiple onChange={handleOverlayFiles} />
              <div className="mt-2 space-y-2 max-h-36 overflow-auto">
                {overlays.map((o,i)=> (
                  <div key={i} className="flex items-center justify-between gap-2 p-2 rounded hover:bg-gray-50">
                    <div className="flex items-center gap-2"><img src={overlayPreviews[i]} className="w-12 h-8 object-cover rounded" alt={o.name} /><div className="text-xs"><div className="font-medium">{o.name}</div><div className="text-gray-500">{(o.size/1024).toFixed(0)} KB</div></div></div>
                    <div><Button size="sm" variant="ghost" onClick={()=>removeOverlay(i)}>Remove</Button></div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2 mt-3">
              <Button onClick={handleSave} className="w-full" disabled={uploading}>{uploading ? 'Uploading...' : 'Save Template'}</Button>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
}
