import { Camera } from "lucide-react";

interface PhotoLayoutTemplateProps {
  type: '4-square' | '6-square' | 'photo-strip' | 'full-frame';
  capturedImages?: string[];
}

export function PhotoLayoutTemplate({ type, capturedImages = [] }: PhotoLayoutTemplateProps) {
  const renderPlaceholder = (index: number) => {
    const hasImage = capturedImages[index];
    return (
      <div 
        className="bg-gray-200 flex items-center justify-center border-4 border-white"
        style={{
          backgroundImage: hasImage ? `url(${capturedImages[index]})` : 'none',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        {!hasImage && <Camera className="w-8 h-8 text-gray-400" />}
      </div>
    );
  };

  if (type === '4-square') {
    return (
      <div className="bg-white p-4 rounded-2xl shadow-lg">
        <div className="w-[600px] h-[600px] grid grid-cols-2 grid-rows-2 gap-4">
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="rounded-xl overflow-hidden">
              {renderPlaceholder(i)}
            </div>
          ))}
        </div>
        <p className="text-center mt-4 text-sm text-gray-600">4-Square Layout</p>
      </div>
    );
  }

  if (type === '6-square') {
    return (
      <div className="bg-white p-4 rounded-2xl shadow-lg">
        <div className="w-[900px] h-[600px] grid grid-cols-3 grid-rows-2 gap-3">
          {[0, 1, 2, 3, 4, 5].map(i => (
            <div key={i} className="rounded-xl overflow-hidden">
              {renderPlaceholder(i)}
            </div>
          ))}
        </div>
        <p className="text-center mt-4 text-sm text-gray-600">6-Square Layout</p>
      </div>
    );
  }

  if (type === 'photo-strip') {
    return (
      <div className="bg-white p-4 rounded-2xl shadow-lg">
        <div className="w-[300px] h-[900px] flex flex-col gap-3">
          <p className="text-center text-sm text-gray-600 py-2">Photo Strip</p>
          {[0, 1, 2, 3].map(i => (
            <div key={i} className="h-[200px] rounded-xl overflow-hidden">
              {renderPlaceholder(i)}
            </div>
          ))}
          <div className="bg-gray-100 p-3 rounded-xl text-center">
            <p className="text-xs text-gray-600">ITS Photobooth</p>
            <p className="text-xs text-gray-500">November 5, 2025</p>
          </div>
        </div>
      </div>
    );
  }

  if (type === 'full-frame') {
    return (
      <div className="bg-white p-4 rounded-2xl shadow-lg">
        <div className="w-[800px] h-[600px] p-5 border-4 border-white bg-gray-100">
          <div className="w-full h-full rounded-2xl overflow-hidden">
            {renderPlaceholder(0)}
          </div>
        </div>
        <p className="text-center mt-4 text-sm text-gray-600">Full Frame Layout</p>
      </div>
    );
  }

  return null;
}
