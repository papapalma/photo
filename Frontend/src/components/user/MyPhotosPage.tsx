import { useState } from "react";
import { Download, Share2, Trash2, Grid3x3, LayoutGrid } from "lucide-react";
import { Card } from "../ui/card";
import { Button } from "../ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";

// Mock photo data
const mockPhotos = {
  '4-square': [
    { id: 1, date: '2025-11-05', event: 'Orientation', downloads: 3 },
    { id: 2, date: '2025-11-03', event: 'General', downloads: 1 },
    { id: 3, date: '2025-10-28', event: 'Tech Seminar', downloads: 5 },
  ],
  '6-square': [
    { id: 4, date: '2025-11-04', event: 'Workshop', downloads: 2 },
    { id: 5, date: '2025-10-30', event: 'General', downloads: 4 },
  ],
  'photo-strip': [
    { id: 6, date: '2025-11-02', event: 'Year-End Party', downloads: 7 },
    { id: 7, date: '2025-10-25', event: 'Orientation', downloads: 3 },
    { id: 8, date: '2025-10-20', event: 'General', downloads: 2 },
  ],
};

export function MyPhotosPage() {
  const [selectedLayout, setSelectedLayout] = useState<'all' | '4-square' | '6-square' | 'photo-strip'>('all');

  const allPhotos = [
    ...mockPhotos['4-square'],
    ...mockPhotos['6-square'],
    ...mockPhotos['photo-strip'],
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const photosToShow = selectedLayout === 'all' ? allPhotos : mockPhotos[selectedLayout];

  return (
    <div className="p-8 space-y-6 bg-[#F5F5F5] min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-gray-900">My Photos</h3>
          <p className="text-sm text-gray-600 mt-1">All your photobooth memories</p>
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
              <p className="text-sm text-gray-600 mb-1">Total Photos</p>
              <h3 className="text-gray-900">{allPhotos.length}</h3>
              <p className="text-xs text-green-600 mt-2">All layouts</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#2E7D32]/10 flex items-center justify-center">
              <Grid3x3 className="w-6 h-6 text-[#2E7D32]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">4-Square</p>
              <h3 className="text-gray-900">{mockPhotos['4-square'].length}</h3>
              <p className="text-xs text-gray-600 mt-2">Photos</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FFB300]/10 flex items-center justify-center">
              <LayoutGrid className="w-6 h-6 text-[#FFB300]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">6-Square</p>
              <h3 className="text-gray-900">{mockPhotos['6-square'].length}</h3>
              <p className="text-xs text-gray-600 mt-2">Photos</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#FF7043]/10 flex items-center justify-center">
              <Grid3x3 className="w-6 h-6 text-[#FF7043]" />
            </div>
          </div>
        </Card>

        <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600 mb-1">Photo Strips</p>
              <h3 className="text-gray-900">{mockPhotos['photo-strip'].length}</h3>
              <p className="text-xs text-gray-600 mt-2">Photos</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-[#9E9E9E]/10 flex items-center justify-center">
              <LayoutGrid className="w-6 h-6 text-[#9E9E9E]" />
            </div>
          </div>
        </Card>
      </div>

      <Card className="p-6 rounded-2xl border border-gray-200 shadow-sm">
        <Tabs defaultValue="all" onValueChange={(value) => setSelectedLayout(value as any)}>
          <TabsList className="mb-6">
            <TabsTrigger value="all">All Photos</TabsTrigger>
            <TabsTrigger value="4-square">4-Square</TabsTrigger>
            <TabsTrigger value="6-square">6-Square</TabsTrigger>
            <TabsTrigger value="photo-strip">Photo Strip</TabsTrigger>
          </TabsList>

          <TabsContent value={selectedLayout} className="mt-0">
            <div className="grid grid-cols-3 gap-6">
              {photosToShow.map((photo) => (
                <Card key={photo.id} className="overflow-hidden border border-gray-200 shadow-sm rounded-2xl">
                  <div className="aspect-square bg-gradient-to-br from-gray-200 to-gray-300 flex items-center justify-center">
                    <div className="text-center">
                      <Grid3x3 className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                      <p className="text-sm text-gray-600">Photo #{photo.id}</p>
                    </div>
                  </div>
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <p className="text-sm text-gray-900">{photo.event}</p>
                        <p className="text-xs text-gray-500">{photo.date}</p>
                      </div>
                      <span className="text-xs text-gray-500">{photo.downloads} downloads</span>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1 rounded-lg bg-[#2E7D32] hover:bg-[#1B5E20] gap-1">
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
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </Card>
    </div>
  );
}
