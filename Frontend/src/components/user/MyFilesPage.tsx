import { Download, File, FileText, Image as ImageIcon, Trash2, Share2, Folder, Search } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { useEffect, useState } from 'react';
import { useEventsContext } from '../../contexts/EventsContext';
import { templatesAPI } from '../../services/api';

type TemplateItem = {
  id: number;
  name: string;
  thumb_url?: string;
  background_url?: string;
  created_at?: string;
  placeholder_count?: number;
  config_json?: any;
};

function TemplatesList() {
  const { activeEvent } = useEventsContext();
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!activeEvent?.id) return setTemplates([]);
      setLoading(true);
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
        let resp: any = null;
        try {
          if (token) resp = await templatesAPI.getTemplates(activeEvent.id);
          else resp = await templatesAPI.getPublicTemplates(activeEvent.id);
        } catch (err) {
          try { resp = await templatesAPI.getPublicTemplates(activeEvent.id); } catch (e) { resp = null; }
        }

        const payload = resp?.data ?? resp;
        let list: any[] = [];
        if (Array.isArray(payload)) list = payload;
        else if (Array.isArray(payload?.data)) list = payload.data;
        if (mounted) setTemplates(list as TemplateItem[]);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();
    return () => { mounted = false; };
  }, [activeEvent]);

  const mapSrc = (url?: string, tmpl?: TemplateItem) => {
    if (!url) return undefined;
    try {
      const u = new URL(url, window.location.href);
      const idx = u.pathname.indexOf('/assets/');
      if (idx !== -1 && activeEvent?.id && tmpl) {
        const suffix = u.pathname.substring(idx + '/assets/'.length);
        return `${u.origin}/api/events/${activeEvent.id}/templates/${tmpl.id}/asset/${suffix}`;
      }
    } catch (e) {
      // ignore
    }
    return url;
  };

  if (loading) return <div>Loading templates…</div>;
  if (!templates || templates.length === 0) return <div className="text-sm text-gray-500">No templates available for the selected event.</div>;

  return (
    <>
      {templates.map((t) => {
        const thumb = mapSrc(t.thumb_url, t);
        const bg = mapSrc(t.background_url, t) || t.background_url;
        return (
          <Card key={t.id} className="overflow-hidden border border-gray-200">
            <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
              {thumb ? (
                <img src={thumb} alt={t.name} className="w-full h-full object-cover" />
              ) : (
                <ImageIcon className="w-12 h-12 text-gray-400" />
              )}
            </div>
            <div className="p-4">
              <p className="text-sm text-gray-900 truncate mb-2">{t.name}</p>
              <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                <span>{t.placeholder_count ?? t.config_json?.meta?.placeholderCount ?? (t.config_json?.placeholders?.length ?? '-') } placeholders</span>
                <span>{t.created_at ? new Date(t.created_at).toLocaleDateString() : ''}</span>
              </div>
              <div className="flex gap-2">
                <Button size="sm" className="flex-1 rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] text-xs gap-1" onClick={() => {
                  const url = bg || thumb || t.background_url || t.thumb_url;
                  if (!url) return;
                  window.open(url, '_blank');
                }}>
                  <Download className="w-3 h-3" />
                  Download
                </Button>
                <Button size="sm" variant="outline" className="rounded-lg text-xs">Share</Button>
              </div>
            </div>
          </Card>
        );
      })}
    </>
  );
}

const myFiles = [
  { name: 'ITS_Membership_Certificate.pdf', type: 'PDF', category: 'Certificates', size: '245 KB', date: '2025-01-15', downloads: 3 },
  { name: 'Event_Photos_Orientation.zip', type: 'Archive', category: 'Photos', size: '48 MB', date: '2025-11-03', downloads: 1 },
  { name: 'Workshop_Certificate_2025.pdf', type: 'PDF', category: 'Certificates', size: '198 KB', date: '2025-10-20', downloads: 2 },
  { name: 'Attendance_Record_Q4.pdf', type: 'PDF', category: 'Records', size: '128 KB', date: '2025-10-15', downloads: 1 },
  { name: 'Profile_Photo_Professional.jpg', type: 'Image', category: 'Photos', size: '2.4 MB', date: '2025-09-28', downloads: 5 },
  { name: 'Training_Materials.zip', type: 'Archive', category: 'Documents', size: '15 MB', date: '2025-09-15', downloads: 2 },
];

const recentDownloads = [
  { name: 'ITS_Membership_Certificate.pdf', date: '2025-11-05 10:30 AM' },
  { name: 'Event_Photos_Orientation.zip', date: '2025-11-03 02:15 PM' },
  { name: 'Workshop_Certificate_2025.pdf', date: '2025-10-28 09:45 AM' },
];

export function MyFilesPage() {
  return (
    <div className="p-8 space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-gray-900">My Files</h3>
          <p className="text-sm text-gray-600 mt-1">Access your documents and downloads</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="rounded-xl gap-2">
            <Share2 className="w-4 h-4" />
            Share Selected
          </Button>
          <Button className="rounded-xl gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
            <Download className="w-4 h-4" />
            Download All
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Files</p>
              <h3 className="text-gray-900">{myFiles.length}</h3>
              <p className="text-xs text-gray-600 mt-2">All categories</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <File className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Certificates</p>
              <h3 className="text-gray-900">
                {myFiles.filter(f => f.category === 'Certificates').length}
              </h3>
              <p className="text-xs text-gray-600 mt-2">Official documents</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <FileText className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Photos</p>
              <h3 className="text-gray-900">
                {myFiles.filter(f => f.category === 'Photos').length}
              </h3>
              <p className="text-xs text-gray-600 mt-2">Event photos</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <ImageIcon className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Total Size</p>
              <h3 className="text-gray-900">65.7 MB</h3>
              <p className="text-xs text-gray-600 mt-2">Storage used</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9E9E9E]/10 flex items-center justify-center">
              <Folder className="w-6 h-6 text-[#9E9E9E]" />
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2">
          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <h4 className="text-gray-900">My Documents</h4>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input 
                  placeholder="Search files..." 
                  className="w-64 rounded-xl pl-10"
                />
              </div>
            </div>

            <Tabs defaultValue="templates">
              <TabsList className="mb-6">
                <TabsTrigger value="all">All Files</TabsTrigger>
                <TabsTrigger value="certificates">Certificates</TabsTrigger>
                <TabsTrigger value="photos">Photos</TabsTrigger>
                <TabsTrigger value="templates">Templates</TabsTrigger>
                <TabsTrigger value="documents">Documents</TabsTrigger>
              </TabsList>

              <TabsContent value="all" className="mt-0">
                <div className="space-y-3">
                  {myFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-gray-200">
                          {file.type === 'PDF' && <FileText className="w-6 h-6 text-red-500" />}
                          {file.type === 'Image' && <ImageIcon className="w-6 h-6 text-blue-500" />}
                          {file.type === 'Archive' && <File className="w-6 h-6 text-orange-500" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate">{file.name}</p>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-xs text-gray-500">{file.size}</span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-gray-500">{file.date}</span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-gray-500">{file.downloads} downloads</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button size="sm" className="rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] gap-1">
                            <Download className="w-3 h-3" />
                            Download
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg">
                            <Share2 className="w-3 h-3" />
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg text-red-600 hover:text-red-700">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="certificates">
                <div className="space-y-3">
                  {myFiles.filter(f => f.category === 'Certificates').map((file, index) => (
                    <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                      <div className="flex items-center gap-4 flex-1">
                        <div className="w-12 h-12 rounded-xl bg-white flex items-center justify-center border border-gray-200">
                          <FileText className="w-6 h-6 text-red-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-900 truncate">{file.name}</p>
                          <div className="flex items-center gap-4 mt-1">
                            <span className="text-xs text-gray-500">{file.size}</span>
                            <span className="text-xs text-gray-500">•</span>
                            <span className="text-xs text-gray-500">{file.date}</span>
                          </div>
                        </div>
                        <Button size="sm" className="rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] gap-1">
                          <Download className="w-3 h-3" />
                          Download
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="photos">
                <div className="grid grid-cols-2 gap-4">
                  {myFiles.filter(f => f.category === 'Photos').map((file, index) => (
                    <Card key={index} className="overflow-hidden border border-gray-200">
                      <div className="aspect-video bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                        <ImageIcon className="w-12 h-12 text-gray-400" />
                      </div>
                      <div className="p-4">
                        <p className="text-sm text-gray-900 truncate mb-2">{file.name}</p>
                        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
                          <span>{file.size}</span>
                          <span>{file.date}</span>
                        </div>
                        <div className="flex gap-2">
                          <Button size="sm" className="flex-1 rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] text-xs gap-1">
                            <Download className="w-3 h-3" />
                            Download
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-lg text-xs">
                            <Share2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="templates">
                <div className="grid grid-cols-2 gap-4">
                  {/* Templates loaded from backend for active event */}
                  <TemplatesList />
                </div>
              </TabsContent>
            </Tabs>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Storage Usage</h5>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-600">Used</span>
                  <span className="text-gray-900">65.7 MB / 500 MB</span>
                </div>
                <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-[#2E7D32] to-[#4CAF50]" 
                    style={{ width: '13.14%' }}
                  ></div>
                </div>
                <p className="text-xs text-gray-500 mt-2">86.86% available</p>
              </div>

              <div className="pt-4 border-t">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-500"></div>
                      <span className="text-gray-600">Documents</span>
                    </div>
                    <span className="text-gray-900">571 KB</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                      <span className="text-gray-600">Photos</span>
                    </div>
                    <span className="text-gray-900">50.4 MB</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full bg-orange-500"></div>
                      <span className="text-gray-600">Archives</span>
                    </div>
                    <span className="text-gray-900">15 MB</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Recent Downloads</h5>
            <div className="space-y-3">
              {recentDownloads.map((download, index) => (
                <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-xl">
                  <div className="w-8 h-8 rounded-lg bg-[#2E7D32]/10 flex items-center justify-center flex-shrink-0">
                    <Download className="w-4 h-4 text-[#2E7D32]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-900 truncate">{download.name}</p>
                    <p className="text-xs text-gray-500 mt-1">{download.date}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
            <h5 className="text-gray-900 mb-4">Quick Actions</h5>
            <div className="space-y-2">
              <Button className="w-full rounded-xl justify-start gap-2 bg-[#2E7D32] hover:bg-[#1B5E20]">
                <Download className="w-4 h-4" />
                Download All Files
              </Button>
              <Button variant="outline" className="w-full rounded-xl justify-start gap-2">
                <Share2 className="w-4 h-4" />
                Share Multiple Files
              </Button>
              <Button variant="outline" className="w-full rounded-xl justify-start gap-2 text-red-600 hover:text-red-700">
                <Trash2 className="w-4 h-4" />
                Clear Downloads
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
