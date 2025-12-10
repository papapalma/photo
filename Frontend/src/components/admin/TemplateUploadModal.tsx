import React, { useEffect, useRef, useState } from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../ui/dialog';
import { Label } from '../ui/label';
import mockUploadTemplate from '../../api/mockTemplates';
import { templatesAPI } from '../../services/api';
import { toast } from 'sonner';
import { useEventsContext } from '../../contexts/EventsContext';

// Icon components (you can replace with your preferred icon library)
const UploadIcon = () => (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>);
const ImageIcon = () => (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>);
const LayersIcon = () => (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 8h10l4 4-4 4H7l-4-4 4-4z" /></svg>);
const GridIcon = () => (<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM14 5a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zM14 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" /></svg>);
const CloseIcon = () => (<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>);

type Props = {
  isOpen: boolean;
  onClose: () => void;
  eventId?: string | number;
  initialTemplate?: any; // optional existing template to edit
};

export default function TemplateUploadModal({ isOpen, onClose, eventId, initialTemplate }: Props) {
    const { events: availableEvents, activeEvent } = useEventsContext();
  type Placeholder = { id: string; x: number; y: number; w: number; h: number; label?: string };

  const [bgFile, setBgFile] = useState<File | null>(null);
  const [overlays, setOverlays] = useState<File[]>([]);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadedTemplateId, setUploadedTemplateId] = useState<number | null>(null);
  const [placeholders, setPlaceholders] = useState<Placeholder[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; px: number; py: number } | null>(null);
  const [layoutLabel, setLayoutLabel] = useState<string>('Custom');
  const [autoLayoutLocked, setAutoLayoutLocked] = useState<boolean>(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [makePublic, setMakePublic] = useState<boolean>(false);
  const [bgInfo, setBgInfo] = useState<{ w: number; h: number; dpi: number; quality: 'poor'|'ok'|'good' } | null>(null);
  const MIN_PRINT_SHORT_PX = 2000; // recommend for decent prints

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const originalDimsRef = useRef<{ w: number; h: number }>({ w: 0, h: 0 });
  const imgRef = useRef<HTMLImageElement | null>(null);
  const overlayImagesRef = useRef<Array<{ img: HTMLImageElement; url: string }>>([]);
  const [overlayOrder, setOverlayOrder] = useState<number[]>([]);
  const [snapEnabled, setSnapEnabled] = useState<boolean>(true);
  const [history, setHistory] = useState<Placeholder[][]>([]);
  const [future, setFuture] = useState<Placeholder[][]>([]);
  const drawStartRef = useRef<{ x: number; y: number } | null>(null);
  const [scale, setScale] = useState<number>(0);
  const fitScaleRef = useRef<number>(1);
  const lockedScaleRef = useRef<number | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const handleDeleteTemplate = async () => {
    try {
      if (!initialTemplate?.id) return;
      await templatesAPI.deleteTemplate(initialTemplate.id, eventId);
      toast.success('Template deleted');
      try { window.dispatchEvent(new CustomEvent('templates:refresh')); } catch {}
      setConfirmDeleteOpen(false);
      setTimeout(() => onClose(), 300);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to delete template');
    }
  };

  // If editing an existing template, hydrate preview and placeholders from initialTemplate
  useEffect(() => {
    if (!initialTemplate) return;
    try {
      const bgUrl = initialTemplate.background_url || initialTemplate.thumb_url || initialTemplate.thumbnail_url || null;
      if (bgUrl) setPreviewUrl(String(bgUrl));
      let cfg: any = initialTemplate.config_json || initialTemplate.config || null;
      if (typeof cfg === 'string') {
        try { cfg = JSON.parse(cfg); } catch { cfg = null; }
      }
      if (cfg && Array.isArray(cfg.placeholders)) {
        const phs = cfg.placeholders.filter(Boolean).map((p: any, i: number) => ({
          id: String(p.id ?? `ph-${i}`),
          x: Math.max(0, Math.min(1, Number(p.x) || 0)),
          y: Math.max(0, Math.min(1, Number(p.y) || 0)),
          w: Math.max(0.01, Math.min(1, Number(p.w) || 0.1)),
          h: Math.max(0.01, Math.min(1, Number(p.h) || 0.1)),
          label: p.label || undefined,
        }));
        setPlaceholders(phs);
      }
    } catch {}
  }, [initialTemplate]);

  // Helper function to get contrasting colors based on background brightness
  const getContrastingColors = (canvas: HTMLCanvasElement, x: number, y: number, w: number, h: number) => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return { stroke: '#00ff00', fill: 'rgba(0,255,0,0.2)' };
    
    try {
      // Sample multiple points to get average brightness
      const sampleSize = Math.min(20, w * h / 100);
      let totalBrightness = 0;
      let sampleCount = 0;
      
      for (let i = 0; i < sampleSize; i++) {
        const sx = Math.floor(x + (w * Math.random()));
        const sy = Math.floor(y + (h * Math.random()));
        if (sx >= 0 && sy >= 0 && sx < canvas.width && sy < canvas.height) {
          const pixel = ctx.getImageData(sx, sy, 1, 1).data;
          const brightness = (pixel[0] * 0.299 + pixel[1] * 0.587 + pixel[2] * 0.114) / 255;
          totalBrightness += brightness;
          sampleCount++;
        }
      }
      
      const avgBrightness = sampleCount > 0 ? totalBrightness / sampleCount : 0.5;
      
      // Choose colors based on brightness
      if (avgBrightness > 0.6) {
        // Bright background - use dark/vibrant colors
        return { 
          stroke: '#ff0080', // Hot pink
          fill: 'rgba(255,0,128,0.15)',
          badge: '#ff0080'
        };
      } else if (avgBrightness > 0.3) {
        // Medium background - use bright colors
        return { 
          stroke: '#00ff80', // Bright green
          fill: 'rgba(0,255,128,0.15)',
          badge: '#00ff80'
        };
      } else {
        // Dark background - use very bright colors
        return { 
          stroke: '#ffff00', // Yellow
          fill: 'rgba(255,255,0,0.15)',
          badge: '#ffff00'
        };
      }
    } catch {
      // Fallback colors
      return { 
        stroke: '#00ff00', 
        fill: 'rgba(0,255,0,0.2)',
        badge: '#00ff00'
      };
    }
  };

  useEffect(() => {
    if (!bgFile) { setPreviewUrl(null); return; }
    const url = URL.createObjectURL(bgFile);
    setPreviewUrl(url);
    // compute basic DPI estimate and quality meter
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth; const h = img.naturalHeight;
      // heuristic: assume 300dpi target, compute shortest side quality
      const shortest = Math.min(w, h);
      const dpiEstimate = Math.round((shortest / 6) * (300 / 1800)); // rough scale
      let quality: 'poor'|'ok'|'good' = 'poor';
      if (shortest >= 3000) quality = 'good'; else if (shortest >= MIN_PRINT_SHORT_PX) quality = 'ok';
      setBgInfo({ w, h, dpi: dpiEstimate, quality });
    };
    img.src = url;
    return () => { try { URL.revokeObjectURL(url); } catch {} };
  }, [bgFile]);

  useEffect(() => {
    if (!previewUrl || !canvasRef.current) return;
    const img = new Image(); imgRef.current = img;
    img.onload = () => {
      const canvas = canvasRef.current!;
      // store natural dimensions for use when uploading (config.canvas)
      originalDimsRef.current = { w: img.naturalWidth, h: img.naturalHeight };

      // determine available display area (use container if available)
      const parent = containerRef.current ?? canvas.parentElement;
      // Make background container much bigger and center image; allow up to 90vh height
      const availW = parent ? Math.max(800, parent.clientWidth - 64) : Math.min(img.naturalWidth, 2200);
      const availH = parent ? Math.max(600, Math.min(Math.floor(window.innerHeight * 0.9), parent.clientHeight || Math.floor(window.innerHeight * 0.9))) : Math.min(img.naturalHeight, 2200);

      // compute fitScale to fit the image within available area while preserving aspect ratio
      const fitScale = Math.min(1, availW / img.naturalWidth, availH / img.naturalHeight);
      fitScaleRef.current = fitScale;

      // initialize scale to fitScale unless user changed it
      // Do not auto-zoom when interacting; keep to fitScale by default
      // Lock scale on first image load; avoid zoom changes when adding placeholders
      if (lockedScaleRef.current == null) {
        lockedScaleRef.current = fitScale;
        setScale(fitScale);
      }
      const useScale = lockedScaleRef.current ?? fitScale;

      // set canvas display size (scaled); pointer coordinates and drawing use this scaled canvas
      canvas.width = Math.round(img.naturalWidth * useScale);
      canvas.height = Math.round(img.naturalHeight * useScale);

      // Set willReadFrequently for better performance with getImageData
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      // Draw image scaled to fit canvas
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      // draw placeholders if any (placeholders store normalized coords 0..1)
      (placeholders || []).filter(p => p && typeof p.x === 'number' && typeof p.y === 'number' && typeof p.w === 'number' && typeof p.h === 'number').forEach(p => {
        const x = p.x * canvas.width, y = p.y * canvas.height, w = p.w * canvas.width, h = p.h * canvas.height;
        ctx.save(); ctx.strokeStyle = selected === p.id ? 'rgba(0,122,255,0.95)' : 'rgba(255,0,120,0.9)'; ctx.lineWidth = 2; ctx.strokeRect(x,y,w,h); ctx.restore();
      });
    };
    img.src = previewUrl;
    return () => { imgRef.current = null; };
  }, [previewUrl, placeholders, selected]);

  // Load overlay image objects when overlays change; keep object URLs so we can revoke them.
  useEffect(() => {
    // cleanup previous overlay URLs
    overlayImagesRef.current.forEach(o => { try { URL.revokeObjectURL(o.url); } catch {} });
    overlayImagesRef.current = [];
    if (!overlays || overlays.length === 0) { setOverlayOrder([]); drawAll(); return; }
    const list: Array<{ img: HTMLImageElement; url: string }> = [];
    const order = overlayOrder.length === overlays.length ? overlayOrder : overlays.map((_, i) => i);
    order.forEach((idx) => {
      const f = overlays[idx];
      try {
        const url = URL.createObjectURL(f);
        const img = new Image();
        img.onload = () => { drawAll(); };
        img.src = url;
        list.push({ img, url });
      } catch (err) { console.warn('overlay load error', err); }
    });
    overlayImagesRef.current = list;
    return () => { list.forEach(l => { try { URL.revokeObjectURL(l.url); } catch {} }); };
  }, [overlays, previewUrl]);

  // Predefined layout configurations
  const layoutPresets: Record<string, Placeholder[]> = {
    'None': [],
    'Single': [
      { id: 'preset-single', x: 0.1, y: 0.1, w: 0.8, h: 0.8 }
    ],
    '2-strip': [
      { id: 'preset-2-1', x: 0.05, y: 0.1, w: 0.4, h: 0.8 },
      { id: 'preset-2-2', x: 0.55, y: 0.1, w: 0.4, h: 0.8 }
    ],
    '3-up': [
      { id: 'preset-3-1', x: 0.05, y: 0.1, w: 0.28, h: 0.8 },
      { id: 'preset-3-2', x: 0.36, y: 0.1, w: 0.28, h: 0.8 },
      { id: 'preset-3-3', x: 0.67, y: 0.1, w: 0.28, h: 0.8 }
    ],
    '4-square': [
      { id: 'preset-4-1', x: 0.05, y: 0.05, w: 0.4, h: 0.4 },
      { id: 'preset-4-2', x: 0.55, y: 0.05, w: 0.4, h: 0.4 },
      { id: 'preset-4-3', x: 0.05, y: 0.55, w: 0.4, h: 0.4 },
      { id: 'preset-4-4', x: 0.55, y: 0.55, w: 0.4, h: 0.4 }
    ],
    '6-grid': [
      { id: 'preset-6-1', x: 0.03, y: 0.05, w: 0.28, h: 0.4 },
      { id: 'preset-6-2', x: 0.36, y: 0.05, w: 0.28, h: 0.4 },
      { id: 'preset-6-3', x: 0.69, y: 0.05, w: 0.28, h: 0.4 },
      { id: 'preset-6-4', x: 0.03, y: 0.55, w: 0.28, h: 0.4 },
      { id: 'preset-6-5', x: 0.36, y: 0.55, w: 0.28, h: 0.4 },
      { id: 'preset-6-6', x: 0.69, y: 0.55, w: 0.28, h: 0.4 }
    ],
    '8-grid': [
      { id: 'preset-8-1', x: 0.02, y: 0.02, w: 0.22, h: 0.22 },
      { id: 'preset-8-2', x: 0.27, y: 0.02, w: 0.22, h: 0.22 },
      { id: 'preset-8-3', x: 0.52, y: 0.02, w: 0.22, h: 0.22 },
      { id: 'preset-8-4', x: 0.77, y: 0.02, w: 0.22, h: 0.22 },
      { id: 'preset-8-5', x: 0.02, y: 0.26, w: 0.22, h: 0.22 },
      { id: 'preset-8-6', x: 0.27, y: 0.26, w: 0.22, h: 0.22 },
      { id: 'preset-8-7', x: 0.52, y: 0.26, w: 0.22, h: 0.22 },
      { id: 'preset-8-8', x: 0.77, y: 0.26, w: 0.22, h: 0.22 }
    ],
    'Photo Strip': [
      { id: 'preset-strip-1', x: 0.05, y: 0.05, w: 0.9, h: 0.18 },
      { id: 'preset-strip-2', x: 0.05, y: 0.27, w: 0.9, h: 0.18 },
      { id: 'preset-strip-3', x: 0.05, y: 0.49, w: 0.9, h: 0.18 },
      { id: 'preset-strip-4', x: 0.05, y: 0.71, w: 0.9, h: 0.18 }
    ]
  };

  // Auto-detect layout label based on placeholders count/arrangement.
  const detectLayout = (pls: Placeholder[]): string => {
    if (!pls || pls.length === 0) return 'None';
    // Simple heuristic: match by count to a known preset, else Custom
    const counts = Object.entries(layoutPresets).filter(([name]) => name !== 'None').map(([name, preset]) => ({ name, count: preset.length }));
    const match = counts.find(c => c.count === pls.length);
    return match ? match.name : 'Custom';
  };

  // Apply layout preset
  const applyLayoutPreset = (layoutName: string) => {
    if (layoutPresets[layoutName]) {
      setPlaceholders(layoutPresets[layoutName]);
      setSelected(layoutPresets[layoutName][0]?.id || null);
      setLayoutLabel(layoutName);
      setAutoLayoutLocked(true);
    }
  };

  useEffect(() => {
    if (!autoLayoutLocked) setLayoutLabel(detectLayout(placeholders));
  }, [placeholders, autoLayoutLocked]);

  const onBgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return; if (!/^image\//.test(f.type)) { toast.error('Background must be an image'); return; }
    if (f.size > 25 * 1024 * 1024) { toast.error('Background image is too large (>25MB)'); return; }
    setBgFile(f); setPlaceholders([]); setSelected(null); setLayoutLabel('None'); setAutoLayoutLocked(false);
  };

  const onOverlaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files ? Array.from(e.target.files) : [];
    const imgs = list.filter((f) => /^image\//.test(f.type));
    const bad = list.filter((f) => !/^image\//.test(f.type));
    if (bad.length) toast.error(`Removed ${bad.length} non-image overlay file(s)`);
    setOverlays(imgs);
  };

  // Overlay order controls (hoisted for sidebar controls)
  const moveOverlayOrder = (from: number, to: number) => {
    setOverlayOrder(prev => {
      const order = prev.length ? [...prev] : overlays.map((_, i) => i);
      if (from < 0 || to < 0 || from >= order.length || to >= order.length) return order;
      const [item] = order.splice(from, 1);
      order.splice(to, 0, item);
      return order;
    });
  };

  // Handle layout dropdown change
  const handleLayoutChange = (newLayout: string) => {
    if (newLayout !== 'Custom') {
      applyLayoutPreset(newLayout);
    }
  };

  function drawAll() {
    const canvas = canvasRef.current; const img = imgRef.current; if (!canvas || !img) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true }); if (!ctx) return;
    ctx.clearRect(0,0,canvas.width,canvas.height); 
    // Draw image at original size (1:1 mapping)
    ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight);
    // draw overlays (stretch to canvas)
    try {
      (overlayImagesRef.current || []).forEach(o => {
        try { ctx.drawImage(o.img, 0, 0, canvas.width, canvas.height); } catch (err) { /* ignore draw errors */ }
      });
      // Simple overlay reordering controls
      const moveOverlayOrder = (from: number, to: number) => {
        setOverlayOrder(prev => {
          const order = prev.length ? [...prev] : overlays.map((_, i) => i);
          const [item] = order.splice(from, 1);
          order.splice(to, 0, item);
          return order;
        });
      };
    } catch {}
    // layout badge top-left
    ctx.save();
    ctx.fillStyle = 'rgba(15,23,42,0.9)';
    ctx.strokeStyle = 'rgba(255,255,255,0.3)';
    ctx.lineWidth = 1;
    const badgeText = `Layout: ${layoutLabel}`;
    ctx.font = 'bold 14px sans-serif';
    const badgeW = Math.max(80, ctx.measureText(badgeText).width + 18);
    const badgeH = 28;
    ctx.fillRect(8, 8, badgeW, badgeH);
    ctx.strokeRect(8, 8, badgeW, badgeH);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(badgeText, 16, 8 + badgeH/2);
    ctx.restore();
    
    // Draw placeholders with contrasting colors
    placeholders.forEach(p => {
      const x = p.x * canvas.width, y = p.y * canvas.height, w = p.w * canvas.width, h = p.h * canvas.height;
      const isSel = selected === p.id;
      const isDragging = dragging === p.id;
      
      // Get contrasting colors based on background
      const colors = getContrastingColors(canvas, x, y, w, h);
      
      ctx.save(); 
      
      // Main placeholder border
      if (isDragging) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 4]);
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 8;
      } else if (isSel) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.setLineDash([]);
        ctx.shadowColor = 'rgba(0,0,0,0.3)';
        ctx.shadowBlur = 4;
      } else {
        ctx.strokeStyle = colors.stroke;
        ctx.lineWidth = 2;
        ctx.setLineDash([]);
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 2;
      }
      
      ctx.strokeRect(x,y,w,h);
      
      // Fill for selected placeholder
      if (isSel || isDragging) { 
        ctx.shadowBlur = 0;
        ctx.fillStyle = isDragging ? 'rgba(255,255,255,0.2)' : colors.fill; 
        ctx.fillRect(x,y,w,h); 
      }
      
      // Inner border for better visibility
      if (!isDragging) {
        ctx.strokeStyle = isSel ? colors.stroke : 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 1;
        ctx.shadowBlur = 0;
        ctx.strokeRect(x+1,y+1,w-2,h-2);
      }
      
      // draw label badge at top-left of the placeholder
      ctx.beginPath(); 
      const badgeX = x + 14; const badgeY = y + 14; const r = 12;
      ctx.fillStyle = isDragging ? '#ffffff' : (isSel ? '#ffffff' : colors.badge); 
      ctx.strokeStyle = isDragging ? colors.stroke : '#000'; 
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0,0,0,0.7)';
      ctx.shadowBlur = 4;
      ctx.arc(badgeX, badgeY, r, 0, Math.PI*2); 
      ctx.fill(); 
      ctx.stroke();
      
      ctx.fillStyle = isDragging ? colors.stroke : (isSel ? colors.stroke : '#000'); 
      ctx.font = 'bold 11px sans-serif'; 
      ctx.textAlign = 'center'; 
      ctx.textBaseline = 'middle';
      ctx.shadowBlur = 0;
      const idx = placeholders.indexOf(p) + 1; 
      const labelText = (p.label && p.label.trim().length > 0) ? p.label : String(idx);
      ctx.fillText(labelText.length > 3 ? labelText.slice(0,3) : labelText, badgeX, badgeY);
      
      // Center marker with better visibility
      const cx = x + w/2, cy = y + h/2; 
      ctx.fillStyle = isDragging ? '#ffffff' : colors.stroke;
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 1;
      ctx.fillRect(cx-4, cy-4, 8, 8);
      ctx.strokeRect(cx-4, cy-4, 8, 8);

      // Simple alignment guides when selected (canvas center + placeholder center)
      if (isSel) {
        ctx.save();
        ctx.setLineDash([6,4]);
        ctx.strokeStyle = 'rgba(255,255,255,0.7)';
        // canvas vertical center
        ctx.beginPath(); ctx.moveTo(canvas.width/2, 0); ctx.lineTo(canvas.width/2, canvas.height); ctx.stroke();
        // canvas horizontal center
        ctx.beginPath(); ctx.moveTo(0, canvas.height/2); ctx.lineTo(canvas.width, canvas.height/2); ctx.stroke();
        // placeholder center lines
        ctx.strokeStyle = 'rgba(0,122,255,0.8)';
        ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, canvas.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(canvas.width, cy); ctx.stroke();
        ctx.restore();
      }
      
      // Corner handles for selected placeholder
      if (isSel && !isDragging) {
        const handleSize = 8;
        const handles = [
          [x-handleSize/2, y-handleSize/2], // top-left
          [x+w-handleSize/2, y-handleSize/2], // top-right
          [x-handleSize/2, y+h-handleSize/2], // bottom-left
          [x+w-handleSize/2, y+h-handleSize/2] // bottom-right
        ];
        
        handles.forEach(([hx, hy]) => {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = colors.stroke;
          ctx.lineWidth = 2;
          ctx.fillRect(hx, hy, handleSize, handleSize);
          ctx.strokeRect(hx, hy, handleSize, handleSize);
        });
      }
      
      ctx.restore();
    });
  }

  // ensure drawAll runs when placeholders/selection/preview change
  useEffect(() => { drawAll(); }, [placeholders, selected, previewUrl, layoutLabel]);

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return; 
    const canvas = canvasRef.current; 
    const rect = canvas.getBoundingClientRect(); 
    const scaleX = canvas.width / rect.width; 
    const scaleY = canvas.height / rect.height; 
    const cx = (e.clientX - rect.left) * scaleX; 
    const cy = (e.clientY - rect.top) * scaleY;
    
    // Hit test for existing placeholders
    let hit: string | null = null;
    for (let i = placeholders.length - 1; i >= 0; i--) { 
      const p = placeholders[i]; 
      const px = p.x * canvas.width, py = p.y * canvas.height, pw = p.w * canvas.width, ph = p.h * canvas.height; 
      if (cx >= px && cx <= px + pw && cy >= py && cy <= py + ph) { 
        hit = p.id; 
        break; 
      } 
    }
    
    if (hit) { 
      setSelected(hit);
      // Start dragging
      const placeholder = placeholders.find(p => p.id === hit)!;
      setDragging(hit);
      setDragStart({
        x: cx,
        y: cy,
        px: placeholder.x,
        py: placeholder.y
      });
      try { (e.target as Element).setPointerCapture(e.pointerId); } catch {}
      return; 
    }
    
    // Start drawing new placeholder
    drawStartRef.current = { x: cx, y: cy }; 
    setDrawing(true); 
    try { (e.target as Element).setPointerCapture(e.pointerId); } catch {}
  };

  // Basic keyboard accessibility: arrow keys move selected placeholder by small increments; Shift modifies step.
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!selected) return;
    const step = e.shiftKey ? 0.02 : 0.005;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Delete','Backspace'].includes(e.key)) {
      e.preventDefault();
    }
    setPlaceholders(prev => prev.map(p => {
      if (p.id !== selected) return p as any;
      if (e.key === 'ArrowUp') return { ...p, y: Math.max(0, p.y - step) };
      if (e.key === 'ArrowDown') return { ...p, y: Math.min(1 - p.h, p.y + step) };
      if (e.key === 'ArrowLeft') return { ...p, x: Math.max(0, p.x - step) };
      if (e.key === 'ArrowRight') return { ...p, x: Math.min(1 - p.w, p.x + step) };
      if (e.key === 'Delete' || e.key === 'Backspace') { return null as any; }
      return p as any;
    }).filter(Boolean as any));
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current; 
    const rect = canvas.getBoundingClientRect(); 
    const scaleX = canvas.width / rect.width; 
    const scaleY = canvas.height / rect.height; 
    const cx = (e.clientX - rect.left) * scaleX; 
    const cy = (e.clientY - rect.top) * scaleY;
    
    if (dragging && dragStart) {
      // Handle placeholder dragging
      const deltaX = cx - dragStart.x;
      const deltaY = cy - dragStart.y;
      let newX = Math.max(0, Math.min(1, dragStart.px + deltaX / canvas.width));
      let newY = Math.max(0, Math.min(1, dragStart.py + deltaY / canvas.height));
      // snap to a 2% grid if enabled and Shift not held
      if (snapEnabled && !e.shiftKey) {
        const g = 0.02;
        newX = Math.round(newX / g) * g;
        newY = Math.round(newY / g) * g;
      }
      
      setPlaceholders(prev => prev.map(p => 
        p.id === dragging ? { ...p, x: newX, y: newY } : p
      ));
      return;
    }
    
    if (drawing && drawStartRef.current) {
      // Handle new placeholder drawing
      const sx = drawStartRef.current.x; 
      const sy = drawStartRef.current.y; 
      const x = Math.min(sx,cx), y = Math.min(sy,cy), w = Math.abs(sx - cx), h = Math.abs(sy - cy); 
      const ctx = canvas.getContext('2d'); if (!ctx) return; 
      drawAll(); 
      ctx.save(); 
      ctx.setLineDash([6,4]); 
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; 
      ctx.lineWidth = 3;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 4;
      ctx.strokeRect(x,y,w,h); 
      ctx.restore();
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return; 
    const canvas = canvasRef.current;
    
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    
    if (dragging) {
      // End dragging
      setDragging(null);
      setDragStart(null);
      // record history snapshot after drag completes
      setHistory(h => [...h, placeholders]);
      setFuture([]);
      return;
    }
     
    if (drawing && drawStartRef.current) {
      // End drawing - create new placeholder
      const rect = canvas.getBoundingClientRect(); 
      const scaleX = canvas.width / rect.width; 
      const scaleY = canvas.height / rect.height; 
      const x2 = (e.clientX - rect.left) * scaleX; 
      const y2 = (e.clientY - rect.top) * scaleY; 
      const sx = drawStartRef.current.x; 
      const sy = drawStartRef.current.y; 
      const x = Math.min(sx,x2), y = Math.min(sy,y2), w = Math.abs(sx - x2), h = Math.abs(sy - y2); 
      
      if (w > 8 && h > 8) { 
        const ph: Placeholder = { 
          id: 'user-' + Date.now(), 
          x: +(x / canvas.width).toFixed(6), 
          y: +(y / canvas.height).toFixed(6), 
          w: +(w / canvas.width).toFixed(6), 
          h: +(h / canvas.height).toFixed(6),
          label: ''
        }; 
        setPlaceholders(s => { const next = [...s, ph]; setHistory(h => [...h, s]); setFuture([]); return next; }); 
        setSelected(ph.id);
        // Mark as custom layout when user creates their own placeholders
        if (!autoLayoutLocked) {
          setLayoutLabel('Custom');
        }
      } 
      
      setDrawing(false); 
      drawStartRef.current = null;
    }
  };

  const updatePlaceholderField = (id: string, key: keyof Placeholder, percent: number) => { 
    const n = Math.max(0, Math.min(100, percent)) / 100; 
    setPlaceholders(prev => { const next = prev.map(p => p.id === id ? ({ ...p, [key]: n } as Placeholder) : p); setHistory(h => [...h, prev]); setFuture([]); return next; }); 
    // Mark as custom when user manually edits placeholder
    if (!autoLayoutLocked) {
      setLayoutLabel('Custom');
    }
  };

  const updatePlaceholderFieldPx = (id: string, key: keyof Placeholder, px: number) => {
    const img = imgRef.current;
    if (!img) return;
    const denom = (key === 'x' || key === 'w') ? img.naturalWidth : img.naturalHeight;
    const percent = Math.max(0, Math.min(denom, px)) / denom * 100;
    updatePlaceholderField(id, key, percent);
  };

  const updatePlaceholderLabel = (id: string, label: string) => {
    setPlaceholders(prev => { const next = prev.map(p => p.id === id ? ({ ...p, label }) : p); setHistory(h => [...h, prev]); setFuture([]); return next; });
  };

  const removePlaceholder = (id: string) => { 
    setPlaceholders(s => { const next = s.filter(p => p.id !== id); setHistory(h => [...h, s]); setFuture([]); return next; }); 
    if (selected === id) setSelected(null); 
    // Update layout label when placeholder is removed
    setTimeout(() => {
      if (!autoLayoutLocked) {
        const newPlaceholders = placeholders.filter(p => p.id !== id);
        setLayoutLabel(detectLayout(newPlaceholders));
      }
    }, 0);
  };

  const undo = () => {
    setHistory(prev => {
      if (!prev.length) return prev;
      const last = prev[prev.length - 1];
      setFuture(f => [placeholders, ...f]);
      setPlaceholders(last);
      return prev.slice(0, -1);
    });
  };
  const redo = () => {
    setFuture(prev => {
      if (!prev.length) return prev;
      const [next, ...rest] = prev;
      setHistory(h => [...h, placeholders]);
      setPlaceholders(next);
      return rest;
    });
  };

  const handleSubmit = async () => {
    if (!bgFile) { 
      toast.error('Please select a background image'); 
      return; 
    }
    // Quality notice: low resolution background — inform via toast but do not block
    if (bgInfo && Math.min(bgInfo.w, bgInfo.h) < MIN_PRINT_SHORT_PX) {
      toast.warning('Background resolution is low; proceeding with upload.');
    }
    // Require an event context for template uploads (backend expects /events/{event}/templates)
    if (!eventId) {
      toast.error('Please select an event before uploading a template');
      return;
    }
    
    // Validate placeholders
    if (placeholders.length === 0) {
      const shouldContinue = window.confirm(
        'No placeholders have been created. Are you sure you want to upload a template without photo placeholders?'
      );
      if (!shouldContinue) return;
    }
    
    // Validate placeholder positions
    const invalidPlaceholders = (placeholders || []).filter(p => {
      if (!p || typeof p.x !== 'number' || typeof p.y !== 'number' || typeof p.w !== 'number' || typeof p.h !== 'number') return true;
      return p.x < 0 || p.y < 0 || p.x + p.w > 1 || p.y + p.h > 1 || p.w <= 0 || p.h <= 0;
    });
    
    if (invalidPlaceholders.length > 0) {
      toast.error(`Invalid placeholder positions detected. Please check placeholder ${invalidPlaceholders.map((_, i) => i + 1).join(', ')}`);
      return;
    }
    
    toast.info(`Uploading template with ${placeholders.length} placeholder${placeholders.length !== 1 ? 's' : ''}...`);
    
    // Use the original image natural dimensions for the config (even if
    // the canvas is displayed scaled). This ensures server-side processing
    // receives the authoritative original size.
    const canvas = canvasRef.current;
    const img = imgRef.current;
    const canvasW = img ? (originalDimsRef.current.w || img.naturalWidth) : (canvas?.width || 1200);
    const canvasH = img ? (originalDimsRef.current.h || img.naturalHeight) : (canvas?.height || 1800);
    
    const fd = new FormData(); 
    // Derive name: `<EventName>__<sizeLabel>` where sizeLabel is inferred from placeholders (e.g., 2x6)
    let renamedBg: File = bgFile as File;
    try {
      const origName = bgFile?.name || 'template';
      const dot = origName.lastIndexOf('.');
      const ext = dot > 0 ? origName.substring(dot) : '';
      // Event name
      const ev = (availableEvents || []).find((e: any) => String(e.id) === String(eventId)) || activeEvent;
      const eventName = String(ev?.name || ev?.title || ev?.label || 'Event').replace(/\s+/g, '');
      // Size label from placeholders: if 2 vertical slots common for strips -> 2x6; else fallback by count
      let sizeLabel = 'Custom';
      if (Array.isArray(placeholders)) {
        if (placeholders.length === 2) sizeLabel = '2x6';
        else if (placeholders.length === 3) sizeLabel = '3x?';
        else if (placeholders.length === 4) sizeLabel = '4x?';
        else if (placeholders.length >= 6) sizeLabel = '6x?';
      }
      const desired = `${eventName}__${sizeLabel}${ext}`;
      renamedBg = new File([bgFile as BlobPart], desired, { type: bgFile?.type || 'image/png' });
    } catch {}
    fd.append('background', renamedBg); 
    overlays.forEach(f => fd.append('overlays[]', f)); 
    
    // Enhanced config with placeholder validation
    const config = {
      canvas: { w: canvasW, h: canvasH, dpi: 300 }, 
      placeholders: (placeholders || []).filter(p => p && typeof p.x === 'number' && typeof p.y === 'number' && typeof p.w === 'number' && typeof p.h === 'number').map(p => ({
        id: p.id,
        x: Math.max(0, Math.min(1, p.x)),
        y: Math.max(0, Math.min(1, p.y)),
        w: Math.max(0.01, Math.min(1, p.w)),
        h: Math.max(0.01, Math.min(1, p.h))
      })), 
      overlays: overlays.map(f => f.name), 
      meta: { 
        author: 'admin', 
        version: 1,
        created: new Date().toISOString(),
        placeholderCount: placeholders.length,
        is_public: makePublic
      } 
    };
    
    fd.append('config_json', JSON.stringify(config));
    if (makePublic) fd.append('is_public', '1');
    
    try {
      // If editing an existing template without changing files, call update endpoint
      if (initialTemplate && initialTemplate.id && !bgFile && overlays.length === 0) {
        const cfgOnly = {
          canvas: { w: canvasW, h: canvasH, dpi: 300 },
          placeholders: (placeholders || []).filter(p => p && typeof p.x === 'number' && typeof p.y === 'number' && typeof p.w === 'number' && typeof p.h === 'number').map(p => ({ id: p.id, x: Math.max(0, Math.min(1, p.x)), y: Math.max(0, Math.min(1, p.y)), w: Math.max(0.01, Math.min(1, p.w)), h: Math.max(0.01, Math.min(1, p.h)) })),
          overlays: initialTemplate.overlays || [],
          meta: { ...(initialTemplate.meta || {}), placeholderCount: placeholders.length, is_public: makePublic }
        };
        try {
          const resp = await templatesAPI.updateTemplate(initialTemplate.id, cfgOnly);
          toast.success('Template updated successfully.');
          try { window.dispatchEvent(new CustomEvent('templates:refresh')); } catch {}
          setTimeout(() => onClose(), 400);
          return;
        } catch (updErr) {
          toast.error('Failed to update template.');
          return;
        }
      }

      // Use the real API if available. Fall back to mockUploadTemplate if api call fails.
      try {
        setUploadProgress(0);
        const resp = await templatesAPI.uploadTemplate(fd, eventId, (pct: number) => setUploadProgress(Math.round(pct)));
        // interceptor unwraps `{ success, data }` -> `resp` is the payload
        const createdId = (resp as any)?.id ?? (resp as any)?.template_id ?? (resp as any)?.templateId ?? null;
        const respStatus = (resp as any)?.status ?? null;
        toast.success(`Template uploaded successfully with ${placeholders.length} placeholder${placeholders.length !== 1 ? 's' : ''}!`);
        // If the backend returned a ready status or provided a thumbnail URL,
        // processing is already complete and we should allow further uploads.
        if (respStatus === 'ready' || (resp as any)?.thumb_url) {
          // Processing already finished on the server — clear state and close modal
          setUploadedTemplateId(null);
          setUploadProgress(null);
          // small delay to allow the success toast to show before closing
          setTimeout(() => onClose(), 400);
        } else {
          setUploadedTemplateId(createdId);
          setUploadProgress(null);
          // Begin status polling until ready
          if (createdId) {
            let attempts = 0;
            const maxAttempts = 60; // ~60s at 1s interval
            const interval = setInterval(async () => {
              attempts++;
              try {
                const statusResp = await templatesAPI.getTemplateStatus(createdId);
                const statusPayload = (statusResp as any)?.status ? statusResp : (statusResp as any)?.data || statusResp;
                const st = (statusPayload as any)?.status;
                const thumb = (statusPayload as any)?.thumb_url;
                if (st === 'ready') {
                  clearInterval(interval);
                  toast.success('Template processing completed.');
                  setUploadedTemplateId(null);
                  // Optionally trigger an external refresh via event or callback
                  try { window.dispatchEvent(new CustomEvent('templates:refresh')); } catch {}
                  setTimeout(() => onClose(), 400);
                } else if (st === 'failed') {
                  clearInterval(interval);
                  toast.error('Template processing failed. Please check your image and placeholders.');
                }
                // If thumb exists, we can also consider ready
                if (thumb) {
                  clearInterval(interval);
                  toast.success('Template thumbnail available.');
                  setUploadedTemplateId(null);
                  try { window.dispatchEvent(new CustomEvent('templates:refresh')); } catch {}
                  setTimeout(() => onClose(), 400);
                }
              } catch (e) {
                // ignore transient errors; stop after max attempts
                if (attempts >= maxAttempts) {
                  clearInterval(interval);
                  toast.warning('Processing is taking longer than expected. Please check later.');
                }
              }
              if (attempts >= maxAttempts) {
                clearInterval(interval);
              }
            }, 1000);
          }
        }
      } catch (apiErr) {
        // Surface helpful error information for 404/401 cases
        console.warn('templatesAPI.uploadTemplate failed, falling back to mockUploadTemplate', apiErr);
        if ((apiErr as any)?.response) {
          const r = (apiErr as any).response;
          console.warn('Upload API response:', r.status, r.data);
          if (r.status === 404) {
            toast.error('Upload endpoint not found (404). Ensure an event is selected and API base URL is correct.');
          } else if (r.status === 401) {
            toast.error('Unauthorized (401). Please sign in or refresh your token.');
          } else {
            toast.error(`Upload failed: ${r.statusText || 'Server error'} (${r.status})`);
          }
        }
        setUploadProgress(null);
        // Only allow mock in development
        if (import.meta.env.DEV) {
          toast.warning('API upload failed, using local simulation mode');
          try {
            const res = await mockUploadTemplate(fd, eventId);
            const mockId = (res as any)?.id ?? (res as any)?.template_id ?? (res as any)?.templateId ?? null;
            if (mockId) {
              toast.success(`Template upload accepted with ${placeholders.length} placeholder${placeholders.length !== 1 ? 's' : ''}, processing...`);
              setUploadedTemplateId(mockId);
            } else {
              toast.error('Upload simulation failed');
            }
          } catch (mockErr) {
            console.error('Mock upload also failed:', mockErr);
            toast.error('Upload failed completely. Please check your setup.');
          }
        }
      }
    } catch (err) { 
      console.error(err); 
      toast.error('Upload failed: ' + (err instanceof Error ? err.message : 'Unknown error')); 
    }
  };

  if (!isOpen) return null;

  return (
    <div aria-modal="true" role="dialog" className="fixed inset-0 z-50 flex items-start justify-center p-4 overflow-y-auto">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={onClose} />
      <Card className="z-50 w-full max-w-5xl my-8 shadow-2xl flex flex-col" onClick={(e) => e.stopPropagation()} onKeyDown={onKeyDown} tabIndex={0} aria-label="Template upload dialog">
        {/* Header */}
        <div className="px-6 py-4 border-b bg-gradient-to-r from-indigo-50 to-purple-50 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
              <UploadIcon />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-gray-900">Upload Template</h3>
              <p className="text-sm text-gray-500">Create a new photo template with placeholders</p>
              {bgInfo && (
                <p className="text-xs text-gray-500 mt-1">Background: {bgInfo.w}×{bgInfo.h}px · Quality: {bgInfo.quality} · Suitable: {(bgInfo.w>=1800 && bgInfo.h>=1200) ? '4×6 (300dpi)' : 'Web/Social'} <span title="Aim for ≥1800×1200 for crisp 4×6 prints." className="ml-2 text-gray-400">ⓘ</span></p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm border">
              <GridIcon />
              <select 
                className="text-sm bg-transparent border-none outline-none min-w-24" 
                value={layoutLabel} 
                onChange={(e) => handleLayoutChange(e.target.value)}
              >
                <option value="None">None</option>
                <option value="Single">Single</option>
                <option value="2-strip">2-strip</option>
                <option value="3-up">3-up</option>
                <option value="4-square">4-square</option>
                <option value="6-grid">6-grid</option>
                <option value="8-grid">8-grid</option>
                <option value="Photo Strip">Photo Strip</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
                <Button size="sm" variant="outline" onClick={() => { setAutoLayoutLocked(false); setLayoutLabel(detectLayout(placeholders)); }}>
              Auto-detect
            </Button>
                <label className="text-xs flex items-center gap-2 bg-white rounded-lg px-3 py-2 shadow-sm border">
                  <input type="checkbox" checked={snapEnabled} onChange={(e)=>setSnapEnabled(e.target.checked)} />
                  Snap to grid
                </label>
            {initialTemplate?.id && (
              <Button size="sm" variant="destructive" onClick={() => setConfirmDeleteOpen(true)} className="rounded-lg">
                Delete Template
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={onClose} className="rounded-lg">
              <CloseIcon />
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex-1 overflow-y-auto max-h-[85vh] p-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {/* File Upload Section */}
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <ImageIcon />
                    Background Image *
                  </Label>
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 hover:border-indigo-300 transition-colors">
                    <input 
                      aria-label="Background image" 
                      type="file" 
                      accept="image/*" 
                      onChange={onBgChange}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                  </div>
                </div>
                {/* Placeholder labels editor */}
                {placeholders.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Placeholder Labels</Label>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                      {placeholders.map((p, i) => (
                        <div key={p.id} className="flex items-center gap-2">
                          <span className="text-xs text-gray-500 w-8">#{i+1}</span>
                          <input
                            type="text"
                            value={p.label || ''}
                            onChange={(e) => updatePlaceholderLabel(p.id, e.target.value)}
                            placeholder="Label (optional)"
                            className="flex-1 border rounded px-2 py-1 text-sm"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label className="text-sm font-medium flex items-center gap-2">
                    <LayersIcon />
                    Overlays (optional)
                  </Label>
                  <div className="border-2 border-dashed border-gray-200 rounded-lg p-4 hover:border-purple-300 transition-colors">
                    <input 
                      aria-label="Overlay images" 
                      type="file" 
                      accept="image/*" 
                      multiple 
                      onChange={onOverlaysChange}
                      className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                    />
                  </div>
                  {overlays.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2">
                      {overlays.map((f, idx) => {
                        const url = URL.createObjectURL(f);
                        return (
                          <div key={idx} className="border rounded-lg p-2 flex items-center gap-3 bg-white shadow-sm">
                            <img src={url} alt={f.name} className="w-12 h-12 object-cover rounded" onLoad={() => { try { URL.revokeObjectURL(url); } catch {} }} />
                            <div className="flex-1 min-w-0">
                              <div className="text-sm font-medium truncate">{f.name}</div>
                              <div className="text-xs text-gray-500 truncate">{(f.size/1024).toFixed(1)} KB</div>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => setOverlays(prev => prev.filter((_, i) => i !== idx))}>Remove</Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Canvas Section */}
              <div className="border-2 border-gray-200 rounded-xl overflow-auto bg-white shadow-inner">
                {previewUrl ? (
                  <div className="inline-block">
                          <div ref={containerRef} className="relative inline-block max-w-full max-h-[85vh] overflow-auto">
                            
                            <canvas 
                              ref={canvasRef} 
                              onPointerDown={onPointerDown} 
                              onPointerMove={onPointerMove} 
                              onPointerUp={onPointerUp} 
                              style={{ touchAction: 'none', display: 'block' }}
                              className="block"
                            />
                          </div>
                    {/* Instruction overlay removed per UX request */}
                  </div>
                ) : (
                  <div className="h-64 flex flex-col items-center justify-center text-gray-400 bg-gray-50">
                    <ImageIcon />
                    <p className="mt-2 text-sm">Upload a background image to start</p>
                    <p className="text-xs text-gray-400">Supported formats: JPG, PNG, GIF</p>
                  </div>
                )}
              </div>
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Placeholders List */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-gray-900 flex items-center gap-2">
                    <GridIcon />
                    Placeholders
                  </h4>
                  <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded-full font-medium">
                    {placeholders.length}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Click and drag on the canvas to create photo placeholders</p>
                
                <div className="max-h-48 overflow-y-auto space-y-2 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                  {placeholders.length === 0 ? (
                    <div className="text-center py-8 text-gray-400">
                      <GridIcon />
                      <p className="text-sm mt-2">No placeholders yet</p>
                      <p className="text-xs">Draw on the canvas to create them</p>
                    </div>
                  ) : (
                    placeholders.map((p, index) => (
                      <div 
                        key={p.id} 
                        className={`group p-3 rounded-lg border-2 cursor-pointer transition-all ${
                          selected === p.id 
                            ? 'border-indigo-200 bg-indigo-50 shadow-sm' 
                            : 'border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm'
                        }`} 
                        onClick={() => setSelected(p.id)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                              selected === p.id ? 'bg-indigo-500 text-white' : 'bg-gray-200 text-gray-600'
                            }`}>
                              {index + 1}
                            </span>
                            <div>
                              <div className="text-sm font-medium text-gray-900">Placeholder {index + 1}</div>
                              <div className="text-xs text-gray-500">
                                {(p.w*100).toFixed(0)}% × {(p.h*100).toFixed(0)}%
                              </div>
                            </div>
                          </div>
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            onClick={(e) => { e.stopPropagation(); removePlaceholder(p.id); }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            ×
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Placeholder Editor */}
              <div className="bg-white rounded-xl border p-4 space-y-4 max-h-80 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-gray-100">
                <h4 className="font-semibold text-gray-900 sticky top-0 bg-white py-1 border-b border-gray-100">Edit Placeholder</h4>
                {selected ? (() => { 
                  const ph = placeholders.find(pp => pp && pp.id === selected);
                  if (!ph) return (
                    <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">Select a placeholder to edit.</div>
                  );
                  const index = placeholders.findIndex(pp => pp && pp.id === selected) + 1;
                  return (
                    <div className="space-y-4">
                      <div className="text-sm text-gray-600 bg-gray-50 px-3 py-2 rounded-lg">
                        Editing Placeholder {index}
                      </div>
                      
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">X Position (%)</label>
                          <input 
                            className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" 
                            value={(ph.x*100).toFixed(1)} 
                            onChange={(e)=>updatePlaceholderField(ph.id,'x',parseFloat(e.target.value)||0)} 
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">Y Position (%)</label>
                          <input 
                            className="w-full p-2 border rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" 
                            value={(ph.y*100).toFixed(1)} 
                            onChange={(e)=>updatePlaceholderField(ph.id,'y',parseFloat(e.target.value)||0)} 
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">Width (px)</label>
                          {imgRef.current && (
                            <input 
                              className="w-full p-2 border rounded-lg text-sm" 
                              value={Math.round(ph.w * imgRef.current.naturalWidth)}
                              onChange={(e)=>updatePlaceholderFieldPx(ph.id,'w',parseFloat(e.target.value)||0)}
                              type="number"
                              min="1"
                              max={imgRef.current.naturalWidth}
                              step="1"
                            />
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs font-medium text-gray-700">Height (px)</label>
                          {imgRef.current && (
                            <input 
                              className="w-full p-2 border rounded-lg text-sm" 
                              value={Math.round(ph.h * imgRef.current.naturalHeight)}
                              onChange={(e)=>updatePlaceholderFieldPx(ph.id,'h',parseFloat(e.target.value)||0)}
                              type="number"
                              min="1"
                              max={imgRef.current.naturalHeight}
                              step="1"
                            />
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <p className="text-xs font-medium text-gray-700">Quick Actions</p>
                        <div className="grid grid-cols-2 gap-2">
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => setPlaceholders(prev => prev.map(p => p.id === ph.id ? ({ ...p, x: +(0.5 - p.w/2).toFixed(6), y: +(0.5 - p.h/2).toFixed(6) }) : p))}
                            className="w-full"
                          >
                            Center
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => setPlaceholders(prev => prev.map(p => p.id === ph.id ? ({ ...p, x: 0, w: 1, y: +(0.5 - p.h/2).toFixed(6) }) : p))}
                            className="w-full"
                          >
                            Full Width
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={undo}
                            className="w-full"
                          >
                            Undo
                          </Button>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={redo}
                            className="w-full"
                          >
                            Redo
                          </Button>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          onClick={() => { setHistory(h => [...h, placeholders]); setFuture([]); setPlaceholders([]); setSelected(null); setLayoutLabel('None'); setAutoLayoutLocked(false); }}
                          className="w-full"
                        >
                          Reset Layout
                        </Button>
                        <Button 
                          size="sm" 
                          variant="destructive" 
                          onClick={() => removePlaceholder(ph.id)}
                          className="w-full"
                        >
                          Delete Placeholder
                        </Button>
                      </div>
                    </div>
                  );
                })() : (
                  <div className="text-center py-6 text-gray-400">
                    <p className="text-sm">Select a placeholder to edit its properties</p>
                  </div>
                )}
              </div>
              
            </div>
            {overlays.length > 0 && (
              <div className="space-y-2">
                <Label className="text-sm font-medium flex items-center gap-2">
                  <LayersIcon />
                  Overlay Order
                </Label>
                <div className="flex flex-wrap gap-2">
                  {(overlayOrder.length ? overlayOrder : overlays.map((_, i) => i)).map((idx, pos) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2 border rounded px-2 py-1 bg-white"
                      tabIndex={0}
                      onKeyDown={(ev) => {
                        if (ev.key === 'ArrowLeft') { ev.preventDefault(); moveOverlayOrder(pos, Math.max(0, pos-1)); }
                        if (ev.key === 'ArrowRight') { ev.preventDefault(); moveOverlayOrder(pos, Math.min((overlayOrder.length||overlays.length)-1, pos+1)); }
                      }}
                      aria-label={`Overlay ${overlays[idx]?.name || idx+1}`}
                    >
                      <span className="text-xs">{overlays[idx]?.name || `Overlay ${idx+1}`}</span>
                      <div className="flex gap-1">
                        <Button size="sm" variant="outline" onClick={() => moveOverlayOrder(pos, Math.max(0, pos-1))} aria-label="Move overlay up">↑</Button>
                        <Button size="sm" variant="outline" onClick={() => moveOverlayOrder(pos, Math.min((overlayOrder.length||overlays.length)-1, pos+1))} aria-label="Move overlay down">↓</Button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t bg-gray-50">
          {/* Progress Bar - Full Width When Active */}
          {uploadProgress !== null && (
            <div className="mb-4 flex items-center gap-3">
              <span className="text-sm text-gray-600">Uploading...</span>
              <div className="flex-1 bg-gray-200 rounded-full h-2 overflow-hidden">
                <div 
                  style={{ width: `${uploadProgress}%` }} 
                  className="h-2 bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300 ease-out" 
                />
              </div>
              <span className="text-sm font-medium text-gray-700">{Math.round(uploadProgress)}%</span>
            </div>
          )}
          
          {/* Status and Buttons Row */}
          <div className="flex items-center justify-between">
            <div className="text-sm space-y-1">
              <div className="flex items-center gap-4">
                {!bgFile && (
                  <span className="text-red-500 flex items-center gap-1">
                    ⚠️ Background image required
                  </span>
                )}
                {placeholders.length > 0 && (
                  <span className="text-green-600 flex items-center gap-1">
                    ✓ {placeholders.length} placeholder{placeholders.length !== 1 ? 's' : ''} created
                  </span>
                )}
                {overlays.length > 0 && (
                  <span className="text-blue-600 flex items-center gap-1">
                    ✓ {overlays.length} overlay{overlays.length !== 1 ? 's' : ''} added
                  </span>
                )}
              </div>
              {placeholders.length === 0 && bgFile && (
                <div className="text-amber-600 text-xs flex items-center gap-1">
                  💡 Tip: Draw on the canvas to create photo placeholders
                </div>
              )}
            </div>
              {/* Make public toggle */}
              <div className="ml-4">
                <label className="inline-flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={makePublic} onChange={(e) => setMakePublic(e.target.checked)} className="rounded" />
                  <span>Make template public</span>
                </label>
              </div>
            {/* Buttons - Always Together */}
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={onClose} disabled={uploadProgress !== null}>
                Cancel
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={!bgFile || !!uploadedTemplateId || uploadProgress !== null}
                variant="outline"
                className="min-w-32 px-6 py-3 font-bold"
                title={!bgFile ? 'Please select a background image first' : ''}
              >
                {uploadedTemplateId 
                  ? 'Processing...' 
                  : uploadProgress !== null 
                  ? `Uploading...` 
                  : `Upload Template${placeholders.length > 0 ? ` (${placeholders.length})` : ''}`
                }
              </Button>
              
            </div>
          </div>
        </div>
      </Card>
      {/* Confirm Delete Modal */}
      <Dialog open={confirmDeleteOpen} onOpenChange={(open) => setConfirmDeleteOpen(open)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete Template</DialogTitle>
          </DialogHeader>
          <div className="py-2 text-sm text-gray-700">
            Are you sure you want to delete this template? This action cannot be undone.
          </div>
          <DialogFooter>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setConfirmDeleteOpen(false)}>Cancel</Button>
              <Button variant="destructive" onClick={handleDeleteTemplate}>Delete</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
