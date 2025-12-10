import React, { useState, useEffect } from "react";
import { X, Printer } from "lucide-react"; // Added Printer icon
// Removed template preview modal
import TemplateSelector, { Template } from "./TemplateSelector";
import CameraPanel from "./CameraPanel";
import PhotoPreviewPanel from "./PhotoPreviewPanel";
import { templatesAPI } from "../../services/api";
import { useEventsContext } from "../../contexts/EventsContext";

export default function PhotoboothPage() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(
    null
  );
  const [loadingTemplates, setLoadingTemplates] = useState<boolean>(false);
  const { events: availableEvents, activeEvent } = useEventsContext();

  // NEW: State for the dropdown selection
  const [selectedEventId, setSelectedEventId] = useState<string>("");

  const [countdown, setCountdown] = useState<number | null>(null);
  type PhotoItem = {
    id: string;
    dataUrl: string;
    ts: number;
    width?: number;
    height?: number;
    size?: number;
    isComposite?: boolean;
    sources?: string[];
  };
  const [capturedPhotos, setCapturedPhotos] = useState<PhotoItem[]>([]);
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number>(0);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [modalComposite, setModalComposite] = useState<PhotoItem | null>(null);
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(
    () => {
      if (typeof window === "undefined") return null;
      return localStorage.getItem("photobooth:lastDeviceId");
    }
  );
  const [streamInfo, setStreamInfo] = useState<{
    width?: number;
    height?: number;
    fps?: number;
  } | null>(null);
  const [openPanel, setOpenPanel] = useState<"templates" | "previews" | null>(
    "templates"
  );

  const handleTemplateSelect = (t: Template) => {
    setSelectedTemplate(t);
  };

  // Sync activeEvent to dropdown initially if available (Optional: remove this useEffect if you want it to start completely empty)
  useEffect(() => {
    if (activeEvent?.id && !selectedEventId) {
      setSelectedEventId(activeEvent.id);
    } else if (availableEvents.length > 0 && !selectedEventId) {
      // Optional: Auto-select the first event
      // setSelectedEventId(availableEvents[0].id);
    }
  }, [availableEvents, activeEvent]);

  const handleCapture = async (dataUrl: string) => {
    // compute image dimensions and approximate size
    const id = String(Date.now());
    const ts = Date.now();
    let width: number | undefined = undefined;
    let height: number | undefined = undefined;
    let size: number | undefined = undefined;

    try {
      const img = new Image();
      const p = new Promise<void>((resolve, reject) => {
        img.onload = () => {
          width = img.naturalWidth;
          height = img.naturalHeight;
          resolve();
        };
        img.onerror = () => resolve();
      });
      img.src = dataUrl;
      await p;

      try {
        const res = await fetch(dataUrl);
        const blob = await res.blob();
        size = blob.size;
      } catch (e) {}
    } catch (e) {}

    const item: PhotoItem = { id, dataUrl, ts, width, height, size };
    setCapturedPhotos((p) => [item, ...p]);
    setSelectedPhotoIndex(0);
  };

  const shots = (() => {
    if (!selectedTemplate) return 1;
    const cfg = (selectedTemplate as any).config_json ?? {};
    if (Array.isArray(cfg.placeholders) && cfg.placeholders.length > 0)
      return cfg.placeholders.length;
    if (cfg.meta && Number.isFinite(Number(cfg.meta.placeholderCount)))
      return Number(cfg.meta.placeholderCount);
    const topCount =
      (selectedTemplate as any).placeholder_count ??
      (selectedTemplate as any).placeholderCount;
    if (Number.isFinite(Number(topCount))) return Number(topCount);
    try {
      (window as any).toast?.error?.("Failed to load templates");
    } catch {}
    return 1;
  })();

  const [cameraHeight, setCameraHeight] = useState<number>(() => {
    if (typeof window === "undefined") return 520;
    return window.innerWidth >= 768 ? 680 : 520;
  });

  useEffect(() => {
    const enumerate = async () => {
      try {
        const devs = await navigator.mediaDevices.enumerateDevices();
        const vids = devs.filter((d) => d.kind === "videoinput");
        setVideoDevices(vids);
        if (!selectedDeviceId && vids.length) {
          setSelectedDeviceId(vids[0].deviceId || null);
        }
      } catch (e) {}
    };
    enumerate();
    navigator.mediaDevices.addEventListener?.("devicechange", enumerate);
    return () => {
      navigator.mediaDevices.removeEventListener?.(
        "devicechange",
        enumerate as any
      );
    };
  }, []);

  const requestStreamForDevice = async (deviceId?: string | null) => {
    try {
      const constraints: MediaStreamConstraints = {
        video: deviceId
          ? {
              deviceId: { exact: deviceId },
              width: { ideal: 1920 },
              height: { ideal: 1080 },
              frameRate: { ideal: 60 },
            }
          : {
              width: { ideal: 1920 },
              height: { ideal: 1080 },
              frameRate: { ideal: 60 },
            },
        audio: false,
      };
      const ms = await navigator.mediaDevices.getUserMedia(constraints);
      const track = ms.getVideoTracks()[0];
      const settings = track?.getSettings?.() || {};
      setStreamInfo({
        width: settings.width,
        height: settings.height,
        fps: settings.frameRate as number,
      });
      if (deviceId) {
        try {
          localStorage.setItem("photobooth:lastDeviceId", deviceId);
        } catch {}
      }
      return ms;
    } catch (e) {
      setStreamInfo(null);
      throw e;
    }
  };

  useEffect(() => {
    const onResize = () =>
      setCameraHeight(window.innerWidth >= 768 ? 680 : 520);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  // UPDATED: Load templates based on selectedEventId Dropdown
  useEffect(() => {
    let mounted = true;
    const loadTemplates = async () => {
      // If no event is selected, clear templates and return
      if (!selectedEventId) {
        if (mounted) {
          setTemplates([]);
          setSelectedTemplate(null);
        }
        return;
      }

      try {
        setLoadingTemplates(true);
        const evId = selectedEventId; // Use the dropdown value

        const token =
          typeof window !== "undefined"
            ? localStorage.getItem("authToken")
            : null;
        let resp: any = null;
        try {
          if (!token) {
            try {
              resp = await templatesAPI.getPublicTemplates(evId);
            } catch (e) {
              resp = await templatesAPI.getTemplatesAllowPublic(evId);
            }
          } else {
            resp = await templatesAPI.getTemplates(evId);
          }
        } catch (err) {
          console.error("Failed to fetch templates", err);
        }

        const payload = resp?.data ?? resp;
        let list: any[] = [];
        if (Array.isArray(payload)) list = payload;
        else if (Array.isArray(payload?.data)) list = payload.data;
        else if (Array.isArray(payload?.templates)) list = payload.templates;

        if (mounted) {
          setTemplates(list as Template[]);
          if (!selectedTemplate && list.length > 0)
            setSelectedTemplate(list[0] as Template);
        }
      } finally {
        if (mounted) setLoadingTemplates(false);
      }
    };

    loadTemplates();
    return () => {
      mounted = false;
    };
  }, [selectedEventId]); // Dependency changed to selectedEventId

  const composeSequenceToTemplate = async (dataUrls: string[]) => {
    if (!selectedTemplate) return;
    const cfg = selectedTemplate.config_json;
    const canvasW = cfg?.canvas?.w || 1280;
    const canvasH = cfg?.canvas?.h || 720;
    const canvas = document.createElement("canvas");

    canvas.width = canvasW;
    canvas.height = canvasH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const bgUrl =
      (selectedTemplate as any)?.background_url ||
      (selectedTemplate as any)?.original_url ||
      (selectedTemplate as any)?.original_path ||
      (selectedTemplate as any)?.background;
    let bgSrc = bgUrl;
    try {
      if (bgUrl && typeof bgUrl === "string") {
        const u = new URL(bgUrl, window.location.href);
        const idx = u.pathname.indexOf("/assets/");
        if (idx !== -1 && selectedEventId) {
          const suffix = u.pathname.substring(idx + "/assets/".length);
          bgSrc = `${u.origin}/api/events/${selectedEventId}/templates/${selectedTemplate.id}/asset/${suffix}`;
        }
      }
    } catch (e) {
      bgSrc = bgUrl;
    }

    // ... (Keep existing background drawing logic) ...
    if (bgUrl) {
      await new Promise<void>((resolve) => {
        const bgImg = new Image();
        bgImg.crossOrigin = "anonymous";
        bgImg.onload = () => {
          try {
            const sw = bgImg.naturalWidth || canvasW;
            const sh = bgImg.naturalHeight || canvasH;
            const scale = Math.max(canvasW / sw, canvasH / sh);
            const dw = Math.round(sw * scale);
            const dh = Math.round(sh * scale);
            const sx = Math.round((dw - canvasW) / 2);
            const sy = Math.round((dh - canvasH) / 2);
            const tmp = document.createElement("canvas");
            tmp.width = dw;
            tmp.height = dh;
            const tctx = tmp.getContext("2d");
            if (tctx) {
              tctx.drawImage(bgImg, 0, 0, dw, dh);
              ctx.drawImage(
                tmp,
                sx,
                sy,
                canvasW,
                canvasH,
                0,
                0,
                canvasW,
                canvasH
              );
            } else {
              ctx.drawImage(bgImg, 0, 0, canvasW, canvasH);
            }
          } catch (e) {
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvasW, canvasH);
          }
          resolve();
        };
        bgImg.onerror = () => {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvasW, canvasH);
          resolve();
        };
        bgImg.src = bgSrc;
      });
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvasW, canvasH);
    }

    const placeholders = cfg?.placeholders || [];

    const drawPromises = placeholders.map(async (ph: any, idx: number) => {
      const src = dataUrls[idx];
      if (!src) return;
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          const dx = Math.round((ph.x || 0) * canvasW);
          const dy = Math.round((ph.y || 0) * canvasH);
          const dw = Math.round((ph.w || 1) * canvasW);
          const dh = Math.round((ph.h || 1) * canvasH);

          const sw = img.naturalWidth;
          const sh = img.naturalHeight;
          const scale = Math.max(dw / sw, dh / sh);
          const swDraw = Math.round(dw / scale);
          const shDraw = Math.round(dh / scale);
          const sx = Math.max(0, Math.round((sw - swDraw) / 2));
          const sy = Math.max(0, Math.round((sh - shDraw) / 2));
          try {
            ctx.drawImage(img, sx, sy, swDraw, shDraw, dx, dy, dw, dh);
          } catch (e) {
            try {
              ctx.drawImage(img, 0, 0, dw, dh, dx, dy, dw, dh);
            } catch (err) {}
          }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    });

    await Promise.all(drawPromises);

    const dataUrl = canvas.toDataURL("image/png");
    const id = String(Date.now());
    const ts = Date.now();
    const item = { id, dataUrl, ts, isComposite: true, sources: dataUrls };

    setCapturedPhotos((prev) => [item as any, ...prev]);
    setSelectedPhotoIndex(0);
    setModalComposite(item as any);
    setModalOpen(true);
  };

  const downloadComposite = async (
    indexOrItem: number | PhotoItem,
    scale = 2
  ) => {
    let item: PhotoItem | undefined;
    if (typeof indexOrItem === "number") {
      item = capturedPhotos[indexOrItem];
    } else {
      item = indexOrItem;
    }
    if (!item) return;
    if (!item.isComposite || !item.sources || item.sources.length === 0) {
      const a = document.createElement("a");
      a.href = item.dataUrl;
      a.download = `composite-${item.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      return;
    }

    const cfg = selectedTemplate?.config_json;
    const canvasW = (cfg?.canvas?.w || 1280) * scale;
    const canvasH = (cfg?.canvas?.h || 720) * scale;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(canvasW);
    canvas.height = Math.round(canvasH);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Draw background if available for higher-resolution export
    const bgUrlHi =
      (selectedTemplate as any)?.background_url ||
      (selectedTemplate as any)?.original_url ||
      (selectedTemplate as any)?.original_path ||
      (selectedTemplate as any)?.background;
    
    let bgSrcHi = bgUrlHi;
    try {
      if (bgUrlHi && typeof bgUrlHi === 'string') {
        // Try to construct a proxy URL to avoid CORS issues
        // Pattern: .../events/{eventId}/templates/{templateId}/assets/{filename}
        // We can try to extract IDs from the URL itself if activeEvent is missing
        let evId = activeEvent?.id;
        let tmplId = selectedTemplate?.id;
        
        if (!evId || !tmplId) {
           const match = bgUrlHi.match(/events\/(\d+)\/templates\/(\d+)\/assets\/(.+)$/);
           if (match) {
             evId = match[1];
             tmplId = match[2];
           }
        }

        const u2 = new URL(bgUrlHi, window.location.href);
        const idx2 = u2.pathname.indexOf('/assets/');
        
        if (idx2 !== -1 && evId && tmplId) {
          const suffix2 = u2.pathname.substring(idx2 + '/assets/'.length);
          // Use the proxy endpoint
          bgSrcHi = `${window.location.origin}/api/events/${evId}/templates/${tmplId}/asset/${suffix2}`;
        }
      }
    } catch (e) {
      bgSrcHi = bgUrlHi;
    }

    if (bgUrlHi) {
      await new Promise<void>((resolve) => {
        const bgImg = new Image();
        bgImg.crossOrigin = "anonymous";
        bgImg.onload = () => {
          try {
            const sw = bgImg.naturalWidth || canvas.width;
            const sh = bgImg.naturalHeight || canvas.height;
            const scale = Math.max(canvas.width / sw, canvas.height / sh);
            const dw = Math.round(sw * scale);
            const dh = Math.round(sh * scale);
            const sx = Math.round((dw - canvas.width) / 2);
            const sy = Math.round((dh - canvas.height) / 2);
            
            // Draw scaled and centered (cover)
            const tmp = document.createElement('canvas');
            tmp.width = dw;
            tmp.height = dh;
            const tctx = tmp.getContext('2d');
            if (tctx) {
              tctx.drawImage(bgImg, 0, 0, dw, dh);
              ctx.drawImage(tmp, sx, sy, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
            } else {
              ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);
            }
          } catch (e) {
            console.error("Error drawing background", e);
            ctx.fillStyle = "#ffffff";
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          resolve();
        };
        bgImg.onerror = (err) => {
          console.error("Failed to load background image for download", bgSrcHi, err);
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          resolve();
        };
        bgImg.src = bgSrcHi;
      });
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    const placeholders = cfg?.placeholders || [];
    const drawPromises = placeholders.map(async (ph: any, idx: number) => {
      const src = item!.sources![idx];
      if (!src) return;
      return new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
           const dx = Math.round((ph.x || 0) * canvas.width);
           const dy = Math.round((ph.y || 0) * canvas.height);
           const dw = Math.round((ph.w || 1) * canvas.width);
           const dh = Math.round((ph.h || 1) * canvas.height);

           const sw = img.naturalWidth;
           const sh = img.naturalHeight;
           const scaleCover = Math.max(dw / sw, dh / sh);
           const swDraw = Math.round(dw / scaleCover);
           const shDraw = Math.round(dh / scaleCover);
           const sx = Math.max(0, Math.round((sw - swDraw) / 2));
           const sy = Math.max(0, Math.round((sh - shDraw) / 2));
           try {
             ctx.drawImage(img, sx, sy, swDraw, shDraw, dx, dy, dw, dh);
           } catch (e) {
             try { ctx.drawImage(img, 0, 0, dw, dh, dx, dy, dw, dh); } catch (err) {}
           }
           resolve();
        };
        img.onerror = () => resolve();
        img.src = src;
      });
    });

    await Promise.all(drawPromises);

    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `composite-${item!.id}@${scale}x.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  // NEW: Handle Printing
  const handlePrint = (item: PhotoItem) => {
    if (!item?.dataUrl) return;

    const iframe = document.createElement("iframe");
    iframe.style.display = "none"; // Hide iframe from UI
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (doc) {
      doc.open();
      doc.write(`
        <html>
          <head>
            <title>Print Photo</title>
            <style>
              /* 1. Reset standard browser margins */
              @page { size: auto; margin: 0mm; } 
              body { margin: 0; padding: 0; background-color: white; }
              
              /* 2. Force image to fit the page exactly */
              img {
                display: block;
                width: 100vw;
                height: 100vh;
                object-fit: contain; /* Ensures the whole template is visible without cutting */
                margin: auto;
              }
            </style>
          </head>
          <body>
            <img 
              src="${item.dataUrl}" 
              onload="setTimeout(() => { window.print(); window.frameElement.remove(); }, 500)" 
            />
          </body>
        </html>
      `);
      doc.close();
    }
  };

  const handleModalSave = () => {
    setModalOpen(false);
    setModalComposite(null);
  };
  const handleModalReshoot = () => {
    if (modalComposite) {
      setCapturedPhotos((prev) =>
        prev.filter((p) => p.id !== modalComposite.id)
      );
    }
    setModalOpen(false);
    setModalComposite(null);
    setSelectedPhotoIndex(0);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-pink-50 p-6">
      <div className="flex flex-col md:flex-row h-[calc(100vh-48px)] overflow-hidden md:gap-6">
        <div className="order-2 md:order-1 md:w-[240px] lg:w-[260px] p-2 overflow-hidden">
          <div className="rounded-xl shadow-sm bg-white border border-gray-100 sticky top-6 overflow-hidden">
            <div className="flex">
              <button
                className={`flex-1 px-3 py-2 text-sm border-b ${
                  openPanel === "templates"
                    ? "bg-purple-50 font-semibold border-purple-200"
                    : "bg-white"
                } `}
                onClick={() =>
                  setOpenPanel(openPanel === "templates" ? null : "templates")
                }
              >
                Templates
              </button>
              <button
                className={`flex-1 px-3 py-2 text-sm border-b ${
                  openPanel === "previews"
                    ? "bg-purple-50 font-semibold border-purple-200"
                    : "bg-white"
                } `}
                onClick={() =>
                  setOpenPanel(openPanel === "previews" ? null : "previews")
                }
              >
                Preview Photos
              </button>
            </div>

            {openPanel === "templates" && (
              <div className="h-[calc(100vh-48px-3rem)] overflow-hidden flex flex-col">
                {/* NEW: Event Selection Dropdown */}
                <div className="p-3 border-b bg-gray-50">
                  <label className="block text-xs font-semibold text-gray-500 mb-1">
                    Select Event
                  </label>
                  <select
                    className="w-full text-sm border-gray-300 rounded-md shadow-sm focus:border-indigo-500 focus:ring-indigo-500 p-2 border"
                    value={selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                  >
                    <option value="">-- Choose Event --</option>
                    {availableEvents.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.name || ev.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {!selectedEventId ? (
                    <div className="p-4 text-center text-sm text-gray-500">
                      Please select an event to load templates.
                    </div>
                  ) : templates.length === 0 ? (
                    <div className="h-full p-3 text-xs text-gray-600 flex flex-col gap-2">
                      <div>No templates found for this event.</div>
                    </div>
                  ) : (
                    <TemplateSelector
                      templates={templates}
                      selectedId={selectedTemplate?.id}
                      onSelect={handleTemplateSelect}
                      eventId={selectedEventId}
                    />
                  )}
                </div>
              </div>
            )}

            {openPanel === "previews" && (
              <div className="h-[calc(100vh-48px-3rem)] overflow-hidden p-2">
                <PhotoPreviewPanel
                  photos={capturedPhotos}
                  showOnlyComposite={false}
                  selectedIndex={selectedPhotoIndex}
                  cameraHeight={cameraHeight}
                  onSelect={(i) => setSelectedPhotoIndex(i)}
                  onDelete={(i) => {
                    setCapturedPhotos((list) => {
                      const copy = [...list];
                      copy.splice(i, 1);
                      return copy;
                    });
                    setSelectedPhotoIndex(0);
                  }}
                  onDownloadComposite={(i, scale) =>
                    downloadComposite(i, scale)
                  }
                />
              </div>
            )}
          </div>
        </div>

        <div
          className={`order-1 md:order-2 ${
            openPanel ? "flex-1" : "w-full"
          } p-2 flex flex-col items-center`}
        >
          <div className="w-full max-w-4xl">
            <div className="rounded-2xl shadow-lg bg-white h-full flex flex-col overflow-hidden">
              <div className="p-4 border-b">
                <h2 className="text-2xl font-semibold">Photobooth</h2>
                <div className="mt-2 flex items-center gap-3">
                  <select
                    className="text-sm border rounded-md px-2 py-1"
                    value={selectedDeviceId || ""}
                    onChange={async (e) => {
                      const id = e.target.value || null;
                      setSelectedDeviceId(id);
                      try {
                        await requestStreamForDevice(id);
                      } catch {}
                    }}
                  >
                    {videoDevices.length === 0 && (
                      <option value="">No cameras</option>
                    )}
                    {videoDevices.map((d) => (
                      <option key={d.deviceId} value={d.deviceId}>
                        {d.label || `Camera ${d.deviceId.slice(0, 6)}`}
                      </option>
                    ))}
                  </select>
                  <button
                    className="text-xs px-2 py-1 border rounded-md"
                    onClick={async () => {
                      try {
                        await requestStreamForDevice(selectedDeviceId);
                      } catch {}
                    }}
                  >
                    Retest
                  </button>
                  <div className="text-xs text-gray-600">
                    {streamInfo
                      ? `${streamInfo.width}x${streamInfo.height} @ ${
                          streamInfo.fps ?? "—"
                        }fps`
                      : `Height: ${cameraHeight}px`}
                  </div>
                </div>
              </div>
              <div className="p-4">
                <div
                  className={`${
                    openPanel
                      ? "h-[520px] md:h-[680px]"
                      : "h-[calc(100vh-220px)] md:h-[calc(100vh-220px)]"
                  }`}
                  style={{
                    height: openPanel ? `${cameraHeight}px` : undefined,
                  }}
                >
                  <CameraPanel
                    onCapture={handleCapture}
                    countdown={countdown}
                    setCountdown={setCountdown}
                    shots={shots}
                    onSequenceComplete={composeSequenceToTemplate}
                    emitIndividualShots={false}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Composite modal */}
      {modalOpen && modalComposite && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-[90%] max-w-3xl max-h-[90vh] p-4 flex flex-col">
            {/* Header */}
            <div className="mb-3 flex items-center justify-between flex-shrink-0">
              <h3 className="text-lg font-semibold">Final Composite</h3>
              <button
                aria-label="Close"
                onClick={() => {
                  setModalOpen(false);
                  setModalComposite(null);
                }}
                className="p-2 rounded hover:bg-gray-100"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {/* Image Area */}
            <div className="flex-1 overflow-auto mb-4 bg-gray-50 flex items-center justify-center border rounded">
              <img
                src={modalComposite.dataUrl}
                alt="composite"
                className="max-w-full h-auto object-contain shadow-sm"
              />
            </div>

            {/* Footer Buttons */}
            <div className="flex justify-end items-center gap-3 flex-shrink-0 flex-wrap">
              {/* Print Button - Dark Gray */}
              <button
                onClick={() => handlePrint(modalComposite)}
                className="flex items-center gap-2 px-3 py-2 rounded text-sm text-white shadow-sm hover:opacity-90"
                style={{ backgroundColor: "#374151" }} // Explicit Dark Gray
              >
                <Printer className="w-4 h-4" /> Print
              </button>

              {/* Download Button - Indigo/Purple */}
              <button
                onClick={() => downloadComposite(modalComposite, 1)}
                className="px-3 py-2 rounded text-sm text-white shadow-sm hover:opacity-90"
                style={{ backgroundColor: "#4f46e5" }} // Explicit Indigo
              >
                Download
              </button>

              {/* Reshoot Button - Red */}
              <button
                onClick={handleModalReshoot}
                className="px-4 py-2 rounded text-white shadow-sm hover:opacity-90"
                style={{ backgroundColor: "#ef4444" }} // Explicit Red
              >
                Reshoot
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
