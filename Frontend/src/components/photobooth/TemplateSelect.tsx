import React, { useState, useEffect, useCallback } from 'react';
import { Template } from '../../types';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Image as ImageIcon, Palette, Sparkles } from 'lucide-react';
import { templatesAPI } from '../../services/api';
import { staticTemplates, getStaticTemplateByLayout } from '../../data/staticTemplates';
import Spinner from '../ui/Spinner';

interface TemplateSelectProps {
  selectedTemplate?: Template;
  onTemplateSelect: (template: Template) => void;
  eventId?: string | number;
}

export default function TemplateSelect({ selectedTemplate, onTemplateSelect, eventId }: TemplateSelectProps) {
  const [backendTemplates, setBackendTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Combine backend templates with static templates
  const allTemplates = [...staticTemplates, ...backendTemplates];

  const fetchBackendTemplates = useCallback(async () => {
    if (!eventId) {
      setBackendTemplates([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // Use public endpoint when unauthenticated (landing/photobooth use-case)
      const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
      console.log('TemplateSelect: Fetching backend templates for event', eventId, 'authenticated:', !!token);
      const resp = token ? await templatesAPI.getTemplates(eventId as any) : await templatesAPI.getPublicTemplates(eventId as any);
      const respAny: any = resp;
      const payload = respAny?.data ?? respAny;
      let list: any[] = [];
      if (Array.isArray(payload)) list = payload;
      else if (Array.isArray(payload.data)) list = payload.data;
      else if (Array.isArray(payload.data?.data)) list = payload.data.data;
      else list = [];
      console.log('TemplateSelect: Loaded backend templates:', list);
      setBackendTemplates(list as Template[]);
    } catch (err: any) {
      console.error('Failed to load backend templates', err);
      setError(err?.response?.data?.message || err?.message || 'Failed to load templates');
      setBackendTemplates([]);
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    fetchBackendTemplates();

    // listen for external updates (e.g., after upload)
    const onUpdated = (e: any) => {
      try {
        const detail = e?.detail;
        if (!detail) return;
        if (String(detail.eventId) !== String(eventId)) return;

        // If uploader provided the created template, optimistically add it
        const created = detail.template;
        if (created && created.id) {
          setBackendTemplates((prev) => {
            const exists = prev.some((t) => String(t.id) === String(created.id));
            if (exists) return prev;
            return [created as Template, ...prev];
          });
        }

        // still fetch to get canonical data and statuses
        fetchBackendTemplates();
      } catch (err) {
        // ignore
      }
    };
    window.addEventListener('templates:updated', onUpdated as EventListener);

    return () => {
      window.removeEventListener('templates:updated', onUpdated as EventListener);
    };
  }, [eventId, fetchBackendTemplates]);

  // Poll while any backend template is processing
  useEffect(() => {
    if (!eventId) return;
    const needsPolling = backendTemplates.some((t) => t.status !== 'ready');
    if (!needsPolling) return;
    const iv = setInterval(() => fetchBackendTemplates(), 4000);
    return () => clearInterval(iv);
  }, [eventId, backendTemplates, fetchBackendTemplates]);

  if (!eventId) {
    return (
      <Card className="p-4">
        <div className="text-center text-gray-500">
          <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Select an event to view templates</p>
        </div>
      </Card>
    );
  }

  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <Palette className="w-4 h-4" />
        <h3 className="font-medium">Choose Template</h3>
      </div>

      {loading ? (
        <div className="text-center py-4">
          <div className="mx-auto mb-2"><Spinner size={18} /></div>
          <p className="text-sm text-gray-500">Loading templates...</p>
        </div>
      ) : error ? (
        <div className="text-center py-4 text-sm text-red-600">{error}</div>
      ) : (
        <div className="space-y-3">
          {/* Quick Layout Selector */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 block">Layout Style</label>
            <Select 
              value={selectedTemplate?.layout || 'full-frame'} 
              onValueChange={(layout) => {
                // Find template with matching layout, prefer ready status
                const readyTemplate = allTemplates.find(t => t.layout === layout && t.status === 'ready');
                const anyTemplate = allTemplates.find(t => t.layout === layout);
                const template = readyTemplate || anyTemplate || allTemplates[0];
                if (template) {
                  onTemplateSelect(template);
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select layout" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="full-frame">
                  <ImageIcon className="w-4 h-4 mr-2 inline" />
                  Full Frame
                </SelectItem>
                <SelectItem value="4-square">4-Square Grid</SelectItem>
                <SelectItem value="6-square">6-Square Grid</SelectItem>
                <SelectItem value="photo-strip">Photo Strip</SelectItem>
                <SelectItem value="2x8">2x8 Strip</SelectItem>
                <SelectItem value="3x6">3x6 Layout</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Template Grid */}
          <div className="grid grid-cols-2 gap-2">
            {allTemplates.map((template) => (
              <button
                key={String(template.id)}
                onClick={() => template.status === 'ready' ? onTemplateSelect(template) : null}
                disabled={template.status !== 'ready'}
                className={`relative p-3 rounded-lg border-2 transition-all text-left hover:shadow-md ${
                  template.status !== 'ready' ? 'opacity-50 cursor-not-allowed' :
                  selectedTemplate?.id === template.id
                    ? 'border-purple-500 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <Badge 
                    variant={template.status === 'ready' ? 'default' : template.status === 'failed' ? 'destructive' : 'secondary'} 
                    className="text-xs flex items-center gap-1"
                  >
                    {template.status === 'ready' && <Sparkles className="w-3 h-3" />}
                    {template.status === 'processing' && <Spinner size={12} />}
                    {String(template.id).startsWith('static-') ? 'Built-in' : template.status || 'unknown'}
                  </Badge>
                  {template.status !== 'ready' && !String(template.id).startsWith('static-') && (
                    <span className="text-xs text-gray-400">Not ready</span>
                  )}
                </div>

                {/* Template preview */}
                <div className="w-full h-12 bg-gradient-to-br from-gray-100 to-gray-200 rounded mb-2 flex items-center justify-center overflow-hidden">
                  {template.thumbnail || (template as any).thumbnail_url || (template as any).thumb_url ? (
                    <img src={(template as any).thumbnail || (template as any).thumbnail_url || (template as any).thumb_url} alt={template.name} className="w-full h-full object-cover" />
                  ) : String(template.id).startsWith('static-') ? (
                    // Generate a simple visual preview for static templates
                    <div className="w-full h-full flex items-center justify-center text-xs text-gray-600 relative">
                      {template.layout === 'full-frame' && (
                        <div className="w-10 h-6 border-2 border-gray-400 rounded-sm flex items-center justify-center">
                          <ImageIcon className="w-3 h-3" />
                        </div>
                      )}
                      {template.layout === '4-square' && (
                        <div className="grid grid-cols-2 gap-px w-10 h-6">
                          {[1,2,3,4].map(i => <div key={i} className="bg-gray-400 rounded-xs"></div>)}
                        </div>
                      )}
                      {template.layout === '6-square' && (
                        <div className="grid grid-cols-3 gap-px w-10 h-6">
                          {[1,2,3,4,5,6].map(i => <div key={i} className="bg-gray-400 rounded-xs"></div>)}
                        </div>
                      )}
                      {template.layout === 'photo-strip' && (
                        <div className="flex flex-col gap-px w-3 h-10">
                          {[1,2,3,4].map(i => <div key={i} className="bg-gray-400 rounded-xs flex-1"></div>)}
                        </div>
                      )}
                      {(template.layout === '2x8' || template.layout === '3x6') && (
                        <div className="flex gap-px w-10 h-6">
                          {[1,2,3,4,5,6].map(i => <div key={i} className="bg-gray-400 rounded-xs flex-1"></div>)}
                        </div>
                      )}
                      {!['full-frame', '4-square', '6-square', 'photo-strip', '2x8', '3x6'].includes(template.layout || '') && (
                        <ImageIcon className="w-4 h-4 text-gray-400" />
                      )}
                    </div>
                  ) : (
                    <ImageIcon className="w-4 h-4 text-gray-400" />
                  )}
                </div>

                <div>
                  <div className="font-medium text-sm">{template.name}</div>
                  <div className="text-xs text-gray-500 capitalize">{(template.layout || 'unknown').replace('-', ' ')}</div>
                </div>

                {selectedTemplate?.id === template.id && (
                  <div className="absolute top-2 right-2">
                    <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
                  </div>
                )}
              </button>
            ))}
          </div>

          {allTemplates.length === 0 && (
            <div className="text-center py-6 text-gray-500">
              <ImageIcon className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No templates available</p>
              <p className="text-xs text-gray-400 mt-1">Upload templates in the Files page</p>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}