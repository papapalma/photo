import { Upload, File, Image as ImageIcon, Download, Trash2, Search, Calendar, Eye, Plus, Pencil } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { useState, useEffect } from "react";
import TemplateUploadModal from "../admin/TemplateUploadModal";
import EventPublicToggle from './EventPublicToggle';
import AddEventModal from "../admin/AddEventModal";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { useEventsContext } from "../../contexts/EventsContext";
import { toast } from 'sonner';
import Spinner from '../ui/Spinner';
import { filesAPI, reportsAPI, templatesAPI } from "../../services/api";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "../ui/pagination";

// We'll load files from the API instead of using static sample data

export function FilesPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;
  const [files, setFiles] = useState<any[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalPhotos, setTotalPhotos] = useState(0);
  const [todaysSessions, setTodaysSessions] = useState<number | null>(null);
  const [storageUsed, setStorageUsed] = useState<string | null>(null);
  const [mostPopular, setMostPopular] = useState<string | null>(null);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isAddEventOpen, setIsAddEventOpen] = useState(false);
  const { events: availableEvents, fetchEvents, loading: eventsLoading, error: eventsError } = useEventsContext();
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [viewerSrc, setViewerSrc] = useState<string | null>(null);
  const [viewerItem, setViewerItem] = useState<any | null>(null);
  // Removed Manage Users feature from Files page
  // Trigger a reload when template upload completes
  const [reloadKey, setReloadKey] = useState(0);

  const mapSrc = (url?: string, item?: any) => {
    if (!url) return undefined;
    try {
      const u = new URL(url, window.location.href);
      const idx = u.pathname.indexOf('/assets/');
      if (idx !== -1 && selectedEventId != null && item?.id) {
        const suffix = u.pathname.substring(idx + '/assets/'.length);
        return `${u.origin}/api/events/${selectedEventId}/templates/${item.id}/asset/${suffix}`;
      }
    } catch (e) {
      // ignore
    }
    return url;
  };

  // Current page items (populated from API)
  const paginatedPhotos = files;

  useEffect(() => {
    const fetchFiles = async () => {
      setLoadingFiles(true);
      setFilesError(null);
      try {
        // Determine which event id to use for fetching templates
        const eventIdForFetch = selectedEventId ?? (Array.isArray(availableEvents) && availableEvents.length ? Number(availableEvents[0].id) : null);

        // Prepare templates fetch promise (if we have an event id)
        const templatesPromise = eventIdForFetch != null ? templatesAPI.getTemplates(eventIdForFetch) : Promise.resolve([]);

        // Fetch templates (or empty list) and overview stats in parallel
        const [res, statsRes] = await Promise.allSettled([
          templatesPromise,
          reportsAPI.getDashboard(),
        ]);

        const filesPayload = res.status === 'fulfilled' ? res.value : null;
        const statsPayload = statsRes.status === 'fulfilled' ? statsRes.value : null;
        // `filesPayload` can be either:
        // - an array of files (backend returned plain array)
        // - a paginated object { data: [...], total, current_page, last_page }
        // - an object that already is the inner `data` from a success wrapper (because interceptor unwraps)
        let list: any[] = [];
        let total = 0;
        let lastPage = 1;

        if (Array.isArray(filesPayload)) {
          list = filesPayload;
          total = filesPayload.length;
          lastPage = Math.max(1, Math.ceil(total / itemsPerPage));
        } else if (filesPayload && typeof filesPayload === 'object') {
          // If it's a paginated object from the API, it should have a `data` array
          if (Array.isArray((filesPayload as any).data)) {
            list = (filesPayload as any).data;
            total = (filesPayload as any).total ?? list.length;
            lastPage = (filesPayload as any).last_page ?? (filesPayload as any).lastPage ?? Math.max(1, Math.ceil(total / itemsPerPage));
          } else if (Array.isArray((filesPayload as any).files)) {
            // fallback: some endpoints may return `{ files: [...] }`
            list = (filesPayload as any).files;
            total = list.length;
            lastPage = Math.max(1, Math.ceil(total / itemsPerPage));
          } else {
            // Unknown object shape: try to coerce into single-item list
            list = [];
            total = 0;
            lastPage = 1;
          }
        }

        // Templates API returns items with `name`, `thumb_url`, `background_url`, `placeholder_count` etc.
        // Keep the `files` state but adapt rendering to show template thumbnails when present.
        setFiles(list);
        setTotalPhotos(typeof total === 'number' ? total : parseInt(String(total)) || 0);
        setTotalPages(lastPage);

        // Populate dashboard-like stats if available
        if (statsPayload) {
          const stats = statsPayload?.data ?? statsPayload;
          setTodaysSessions(Number(stats?.todays_sessions ?? stats?.today_sessions ?? stats?.todaySessions ?? stats?.sessions_today) || 0);
          setStorageUsed(stats?.storage_used ?? stats?.storage ?? stats?.storageUsage ?? null);
          setMostPopular(stats?.most_popular ?? stats?.popular_layout ?? stats?.mostPopular ?? null);
        }
      } catch (err) {
        console.error('Failed to load files', err);
        setFilesError('Failed to load files');
        setFiles([]);
        setTotalPages(1);
        setTotalPhotos(0);
      } finally {
        setLoadingFiles(false);
      }
    };

    fetchFiles();
  }, [currentPage, selectedEventId, reloadKey]);

  // Load events once on mount (don't call inside fetch effect — that caused a reload loop)
  useEffect(() => {
    fetchEvents().catch((err: any) => {
      console.error('Failed to load events', err);
      toast.error(err?.response?.data?.message || 'Failed to load events');
    });
  }, []);

  // Auto-select the first available event when events finish loading
  useEffect(() => {
    if (!eventsLoading && Array.isArray(availableEvents) && availableEvents.length > 0 && selectedEventId == null) {
      setSelectedEventId(Number(availableEvents[0].id));
    }
  }, [availableEvents, eventsLoading]);

  useEffect(() => {
    if (eventsError) {
      toast.error(String(eventsError));
    }
  }, [eventsError]);

  // Listen for refresh events dispatched by TemplateUploadModal upon successful upload/processing
  useEffect(() => {
    const onTemplatesRefresh = () => setReloadKey((k) => k + 1);
    const onFilesRefresh = () => setReloadKey((k) => k + 1);
    window.addEventListener('templates:refresh' as any, onTemplatesRefresh as any);
    window.addEventListener('files:refresh' as any, onFilesRefresh as any);
    return () => {
      window.removeEventListener('templates:refresh' as any, onTemplatesRefresh as any);
      window.removeEventListener('files:refresh' as any, onFilesRefresh as any);
    };
  }, []);

  // add event handler when AddEventModal returns a created event
  const handleEventCreated = (ev: any) => {
    // optimistic selection of created event so user can immediately upload template
    setSelectedEventId(ev?.id ? Number(ev.id) : null);
    // refresh available events so selector shows the new one
    fetchEvents().catch(() => {});
  };

  // View file in a new tab (use direct URL if provided, otherwise download blob and open)
  const handleView = async (file: any) => {
    try {
      // Prefer any template/file direct URLs (use proxy mapping when applicable)
      const rawUrl = file.download_url ?? file.url ?? file.thumbnail_url ?? file.thumb_url ?? file.background_url ?? file.thumbnail ?? file.path ?? null;
      const url = mapSrc(typeof rawUrl === 'string' ? rawUrl : undefined, file) || rawUrl;
      if (url) {
        // show in modal viewer instead of new tab
        setViewerSrc(String(url));
        setViewerItem(file);
        setViewerOpen(true);
        return;
      }

      // Fallback: download blob and open (for actual files)
      const blob = await filesAPI.downloadFile(file.id);
      const blobUrl = URL.createObjectURL(blob);
      window.open(blobUrl, '_blank');
      // revoke after short delay
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error('Failed to view file', err);
      toast.error('Failed to open file');
    }
  };

  // Download file to user's computer
  const handleDownload = async (file: any) => {
    try {
      // If file/template exposes a direct URL, prefer that (mapped through proxy if needed)
      const rawUrl = file.download_url ?? file.url ?? file.background_url ?? file.thumb_url ?? file.thumbnail_url ?? file.thumbnail ?? file.path ?? null;
      const url = mapSrc(typeof rawUrl === 'string' ? rawUrl : undefined, file) || rawUrl;
      if (url) {
        // Try to trigger a download via anchor; note cross-origin servers may ignore `download` attribute.
        const filename = file.original_filename || file.name || (String(url).split('/').pop() ?? `file-${file.id}`);
        const a = document.createElement('a');
        a.href = url;
        a.target = '_blank';
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        return;
      }

      // Fallback: download blob from files API
      const blob = await filesAPI.downloadFile(file.id);
      const filename = file.original_filename || file.name || `file-${file.id}`;
      const link = document.createElement('a');
      const blobUrl = URL.createObjectURL(blob);
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
    } catch (err) {
      console.error('Failed to download file', err);
      toast.error('Failed to download file');
    }
  };

  return (
    <>
    <div className="p-4 md:p-8 space-y-4 md:space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Photos</p>
              <h3 className="text-gray-900">{totalPhotos}</h3>
              <p className="text-xs text-green-600 mt-2">+45 this week</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Today's Sessions</p>
              <h3 className="text-gray-900">{todaysSessions ?? '—'}</h3>
              <p className="text-xs text-gray-600 mt-2">Photos captured</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <Calendar className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Storage Used</p>
              <h3 className="text-gray-900">{storageUsed ?? '—'}</h3>
              <p className="text-xs text-gray-600 mt-2">of 100 GB</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <File className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Most Popular</p>
              <h3 className="text-gray-900">{mostPopular ?? '—'}</h3>
              <p className="text-xs text-gray-600 mt-2">Layout type</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9E9E9E]/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-[#9E9E9E]" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-4 md:p-6 rounded-2xl border border-gray-200 shadow-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-4 md:mb-6 gap-3">
          <h4 className="text-gray-900">Photobooth Gallery</h4>
          <div className="flex flex-wrap gap-2 md:gap-3 w-full md:w-auto">
              <div className="flex items-center gap-2">
                {eventsLoading ? (
                <div className="flex items-center gap-2 px-3 py-2 bg-white rounded-xl border">
                  <Spinner size={16} label="Loading events..." />
                </div>
                ) : (
                <Select value={selectedEventId == null ? 'none' : String(selectedEventId)} onValueChange={(v) => setSelectedEventId(v === 'none' ? null : Number(v))}>
                  <SelectTrigger className="w-48">
                    <SelectValue placeholder={availableEvents && availableEvents.length ? 'Select event' : 'All Events'} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (global)</SelectItem>
                    {availableEvents?.map((ev: any) => (
                      <SelectItem key={ev.id} value={String(ev.id)}>{ev.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
                <Button variant="outline" size="sm" onClick={() => setIsAddEventOpen(true)} className="rounded-xl">
                <Plus className="w-4 h-4 mr-2" /> Add Event
              </Button>
                  {/* Toggle event public/private when an event is selected */}
                  {selectedEventId != null && (
                    <EventPublicToggle eventId={selectedEventId} availableEvents={availableEvents} fetchEvents={fetchEvents} />
                  )}
            </div>
            <div className="flex items-center">
              <Button onClick={() => setIsUploadOpen(true)} className="rounded-xl">
                Upload Template
              </Button>
            </div>
            {/* Manage Users entry removed from Files page */}
            <div className="relative flex-1 md:flex-initial">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input 
                placeholder="Search photos..." 
                className="w-full md:w-64 rounded-xl pl-10"
              />
            </div>
            <Select defaultValue="all">
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Events</SelectItem>
                <SelectItem value="orientation">Orientation 2025</SelectItem>
                <SelectItem value="seminar">Tech Seminar</SelectItem>
                <SelectItem value="workshop">Workshop Day</SelectItem>
                <SelectItem value="party">Year-End Party</SelectItem>
              </SelectContent>
            </Select>
            <Select defaultValue="all-layouts">
              <SelectTrigger className="w-full md:w-40 rounded-xl">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all-layouts">All Layouts</SelectItem>
                <SelectItem value="4square">4-Square</SelectItem>
                <SelectItem value="6square">6-Square</SelectItem>
                <SelectItem value="strip">Photo Strip</SelectItem>
                <SelectItem value="full">Full Frame</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
          {loadingFiles ? (
              <div className="col-span-4 text-center py-8">Loading photos...</div>
            ) : paginatedPhotos.length > 0 ? (
              paginatedPhotos.map((photo: any) => {
                // Friendly display name: templates use `name`
                const displayName = photo.name || photo.original_filename || (photo.path ? String(photo.path).split('/').pop() : `file-${photo.id}`);
                // Uploader name (templates may not have uploader info)
                const uploader = photo.user?.name || photo.uploader || photo.session?.user?.name || '';
                // If item has template metadata use 'Template' category
                const category = (photo.placeholder_count != null || photo.config_json) ? 'Template' : (photo.category || photo.layout || 'file');
                const createdAt = photo.created_at ? new Date(photo.created_at).toLocaleString() : 'N/A';
                // Prefer template thumb/background fields
                const thumbRaw = photo.thumb_url || photo.thumbnail_url || photo.thumbnail || photo.background_url || photo.thumbnail_path || photo.url || photo.path || null;
                const thumbUrl = mapSrc(typeof thumbRaw === 'string' ? thumbRaw : undefined, photo) || thumbRaw;

                return (
                  <Card key={photo.id} className="overflow-hidden rounded-xl border border-gray-200 hover:shadow-lg transition-shadow">
                    <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
                      {thumbUrl ? (
                        // Prefer thumbnail_url or direct URL when available
                        // Use img element to show thumbnails instead of icon
                        <img src={thumbUrl} alt={displayName} className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-16 h-16 text-gray-400" />
                      )}
                    </div>
                    <div className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm text-gray-900">{displayName}</span>
                        <span className="px-2 py-1 bg-[#2E7D32]/10 text-[#2E7D32] text-xs rounded-lg">{category}</span>
                      </div>
                      <p className="text-xs text-gray-600 mb-1">{photo.description || ''}</p>
                      <p className="text-xs text-gray-500">{createdAt}</p>
                      <p className="text-xs text-gray-700 mt-2">{uploader}</p>
                      <div className="flex gap-2 mt-3">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 rounded-lg gap-1"
                          onClick={() => handleView(photo)}
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 rounded-lg gap-1"
                          onClick={() => { setViewerItem(photo); setIsUploadOpen(true); }}
                        >
                          <Pencil className="w-3 h-3" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 rounded-lg gap-1"
                          onClick={() => handleDownload(photo)}
                        >
                          <Download className="w-3 h-3" />
                          Download
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })
            ) : (
              <p className="text-gray-500 text-center col-span-4 py-8">No photos found</p>
            )}
        </div>

        <div className="flex justify-center">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
              {[...Array(totalPages)].map((_, i) => (
                <PaginationItem key={i}>
                  <PaginationLink 
                    onClick={() => setCurrentPage(i + 1)}
                    isActive={currentPage === i + 1}
                    className="cursor-pointer"
                  >
                    {i + 1}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>
    </div>
      <TemplateUploadModal isOpen={isUploadOpen} onClose={() => setIsUploadOpen(false)} eventId={selectedEventId} initialTemplate={viewerItem || undefined} />
      <AddEventModal isOpen={isAddEventOpen} onClose={() => setIsAddEventOpen(false)} onCreated={handleEventCreated} />
      <Dialog open={viewerOpen} onOpenChange={(open) => { if (!open) { setViewerOpen(false); setViewerSrc(null); setViewerItem(null); } }}>
        <DialogContent className="max-w-4xl w-[90%]">
          <DialogHeader>
            <DialogTitle>{viewerItem?.name ?? viewerItem?.original_filename ?? 'Preview'}</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            {viewerSrc ? (
              <img src={viewerSrc} alt={viewerItem?.name ?? 'preview'} className="w-full h-auto max-h-[70vh] object-contain" />
            ) : (
              <div className="text-sm text-gray-500">No preview available</div>
            )}
          </div>
          <DialogFooter>
            <div className="flex gap-2">
              <Button onClick={() => { if (viewerItem) handleDownload(viewerItem); }} className="bg-[#2E7D32]">Download</Button>
              <Button variant="outline" onClick={() => { setViewerOpen(false); setViewerSrc(null); setViewerItem(null); }}>Close</Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Users modal (temporary navigation entry) */}
      {/* Manage Users modal removed */}
    </>
  );
}