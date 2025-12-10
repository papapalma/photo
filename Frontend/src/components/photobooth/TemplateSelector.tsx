import React, { useMemo, useState } from 'react';

export interface Template {
  id: string | number;
  name: string;
  preview?: string;
  layout?: string;
  config_json?: any;
}

interface Props {
  templates: Template[];
  selectedId?: string | number | null;
  onSelect: (t: Template) => void;
  eventId?: number | string | null;
}

export default function TemplateSelector({ templates, selectedId, onSelect, eventId }: Props) {
  const [q, setQ] = useState('');
  const filtered = useMemo(() => {
    const qq = q.trim().toLowerCase();
    if (!qq) return templates;
    return templates.filter(t => (t.name || '').toLowerCase().includes(qq) || String(t.layout || '').toLowerCase().includes(qq));
  }, [templates, q]);

  const mapAsset = (url?: string, tmpl?: any) => {
    if (!url) return undefined;
    try {
      const u = new URL(String(url), window.location.href);
      const idx = u.pathname.indexOf('/assets/');
      if (idx !== -1 && eventId && tmpl?.id) {
        const suffix = u.pathname.substring(idx + '/assets/'.length);
        return `${u.origin}/api/events/${eventId}/templates/${tmpl.id}/asset/${suffix}`;
      }
      return String(url);
    } catch { return String(url); }
  };

  return (
    <div className="p-3 h-full flex flex-col">
      <h3 className="text-sm font-semibold mb-2 px-1">Templates</h3>
      <div className="px-1 mb-2">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates..." className="w-full text-xs px-2 py-1 rounded-md border bg-white" />
      </div>
      <div className="flex-1 space-y-2 px-1 pb-4 overflow-auto">
        {filtered.length === 0 && (
          <div className="text-xs text-gray-500 p-3">No templates available</div>
        )}

        {filtered.map((t) => (
          <button
            key={t.id}
            onClick={() => onSelect(t)}
            className={`w-full flex items-center gap-3 p-2 rounded-lg border transition-shadow duration-150 text-left hover:shadow-md hover:-translate-y-0.5 transform ${String(selectedId) === String(t.id) ? 'ring-2 ring-purple-400 bg-purple-50' : 'bg-white'}`}
          >
            <div className="w-20 h-12 flex-shrink-0 overflow-hidden rounded">
              {(() => {
                const raw = (t as any).preview || (t as any).thumb_url || (t as any).thumbnail || (t as any).thumbnail_url || (t as any).background_url;
                const resolved = mapAsset(typeof raw === 'string' ? raw : undefined, t);
                return raw ? (
                  <img src={resolved || raw} alt={t.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-gray-100 flex items-center justify-center text-[10px] text-gray-500">No Preview</div>
                );
              })()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-xs text-gray-800 truncate">{t.name}</div>
              <div className="text-[10px] text-gray-500 mt-1 truncate">{(t as any).layout || 'Layout'} · {Number((t as any).placeholder_count ?? (t as any)?.config_json?.placeholders?.length ?? 0)} slots</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
