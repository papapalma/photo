import React from 'react';
import { DownloadIcon, TrashIcon } from '../icons/Icons';

interface PhotoItem { id: string; dataUrl: string; ts: number; isComposite?: boolean }
interface Props {
  photos: PhotoItem[];
  selectedIndex?: number; // index into the full `photos` array
  onSelect?: (i: number) => void; // receives original index into `photos`
  onDelete?: (i: number) => void; // receives original index into `photos`
  showOnlyComposite?: boolean;
  onDownloadComposite?: (index: number, scale?: number) => void;
  cameraHeight?: number;
}

export default function PhotoPreviewPanel({ photos, selectedIndex, onSelect, onDelete, showOnlyComposite = false, onDownloadComposite, cameraHeight }: Props) {
  // Build a view list with mapping to original indices
  const mapped = photos.map((p, i) => ({ p, i }));
  const visible = showOnlyComposite ? mapped.filter(x => x.p.isComposite) : mapped;

  // find main visible index from selectedIndex (which is original index)
  let mainVisibleIndex = 0;
  if (typeof selectedIndex === 'number') {
    const found = visible.findIndex(v => v.i === selectedIndex);
    mainVisibleIndex = found >= 0 ? found : 0;
  }
  if (mainVisibleIndex < 0) mainVisibleIndex = 0;
  if (mainVisibleIndex >= visible.length) mainVisibleIndex = Math.max(0, visible.length - 1);
  return (
    <div className="p-2 h-full flex flex-col">
      <h3 className="text-lg font-semibold mb-3 px-1">Previews</h3>

      <div className="flex-1 px-1 overflow-auto photo-preview-focus" tabIndex={0} onKeyDown={(e) => {
        // keyboard navigation over visible items: ArrowUp/Left = prev, ArrowDown/Right = next
        if (!visible || visible.length === 0) return;
        const key = e.key;
        if (key === 'ArrowUp' || key === 'ArrowLeft') {
          e.preventDefault();
          const next = Math.max(0, mainVisibleIndex - 1);
          const orig = visible[next]?.i;
          if (onSelect && typeof orig === 'number') onSelect(orig);
        } else if (key === 'ArrowDown' || key === 'ArrowRight') {
          e.preventDefault();
          const next = Math.min(visible.length - 1, mainVisibleIndex + 1);
          const orig = visible[next]?.i;
          if (onSelect && typeof orig === 'number') onSelect(orig);
        }
      }}>
        {(!visible || visible.length === 0) && (
          <div className="mb-3">
            <div className="relative rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center" style={{ height: '20%' }}>
              <div className="text-center text-gray-400">No photos yet</div>
            </div>
          </div>
        )}

        {/* show selected photo as large preview (from visible list) */}
        {visible.length > 0 && (
          <div className="mb-2">
              <div className="relative rounded-lg overflow-hidden bg-gray-100">
              <img
                src={visible[mainVisibleIndex].p.dataUrl}
                alt="latest"
                className="w-full object-cover"
                style={cameraHeight ? { height: `${Math.round(cameraHeight / 2)}px` } : { height: '5rem' }}
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          {visible.map(({ p, i }, idx) => {
            const isSelected = idx === mainVisibleIndex;
            return (
              <div key={i} className={`group`}> 
                <button
                  className={`w-full p-1 bg-white rounded-lg border border-gray-100 shadow-sm flex items-center gap-2 hover:shadow-md text-left ${isSelected ? 'ring-2 ring-indigo-400 bg-indigo-50' : ''}`}
                  onClick={() => { if (onSelect) onSelect(i); }}
                  aria-selected={isSelected}
                >
                <div className="w-12 h-8 flex-shrink-0 overflow-hidden rounded">
                  <img src={p.dataUrl} alt={`thumb-${idx}`} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <div className="text-sm text-gray-800 truncate">Photo {idx + 1}</div>
                  <div className="text-xs text-gray-400">{new Date(p.ts).toLocaleTimeString()}</div>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity photo-actions">
                  <button
                    title="Download"
                    onClick={(e) => {
                      e.stopPropagation();
                      // If this is a composite and parent provided a generator, request a higher-res export
                      if (p.isComposite && onDownloadComposite) {
                        onDownloadComposite(i, 2);
                        return;
                      }
                      const a = document.createElement('a'); a.href = p.dataUrl; a.download = `photo-${p.id}.png`; document.body.appendChild(a); a.click(); a.remove();
                    }}
                    className="text-gray-500 hover:text-gray-700 p-1"
                  >
                    <DownloadIcon />
                  </button>
                  <button
                    title="Delete"
                    onClick={(e) => { e.stopPropagation(); if (onDelete) onDelete(i); }}
                    className="text-red-500 hover:text-red-700 p-1"
                  >
                    <TrashIcon />
                  </button>
                </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
