import { useEffect, useRef, useState } from 'react';
import { Check, Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface RatioOption {
  label: string;
  value: string;
  ratio: number; // width / height
}

export const ICON_RATIO_OPTIONS: readonly RatioOption[] = [
  { label: '1:1', value: '1:1', ratio: 1 },
  { label: '4:3', value: '4:3', ratio: 4 / 3 },
  { label: '3:4', value: '3:4', ratio: 3 / 4 },
  { label: '16:9', value: '16:9', ratio: 16 / 9 },
];

export const COVER_RATIO_OPTIONS: readonly RatioOption[] = [
  { label: '3:1 Banner', value: '3:1', ratio: 3 },
  { label: '21:9 Wide', value: '21:9', ratio: 21 / 9 },
  { label: '16:9', value: '16:9', ratio: 16 / 9 },
  { label: '4:1 Slim', value: '4:1', ratio: 4 },
  { label: '4:3', value: '4:3', ratio: 4 / 3 },
  { label: '1:1', value: '1:1', ratio: 1 },
];

interface ImageCropModalProps {
  open: boolean;
  title: string;
  imageSrc: string | null;
  fileName: string;
  ratioOptions: readonly RatioOption[];
  initialRatio?: string;
  outputMaxWidth: number;
  onCancel: () => void;
  onConfirm: (croppedFile: File, selectedRatio: string) => Promise<void> | void;
}

export function ImageCropModal({
  open,
  title,
  imageSrc,
  fileName,
  ratioOptions,
  initialRatio,
  outputMaxWidth,
  onCancel,
  onConfirm,
}: ImageCropModalProps) {
  const defaultOpt =
    ratioOptions.find((r) => r.value === initialRatio) ?? ratioOptions[0]!;

  const [selectedRatio, setSelectedRatio] = useState<string>(defaultOpt.value);
  const [zoom, setZoom] = useState<number>(1);
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [imgSize, setImgSize] = useState<{ w: number; h: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    startX: number;
    startY: number;
  } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!open) return;
    const match =
      ratioOptions.find((r) => r.value === initialRatio) ?? ratioOptions[0]!;
    setSelectedRatio(match.value);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setImgSize(null);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, imageSrc, initialRatio, ratioOptions, onCancel]);

  if (!open || !imageSrc) return null;

  const activeOpt =
    ratioOptions.find((r) => r.value === selectedRatio) ?? ratioOptions[0]!;

  // Compute preview frame dimensions that fit comfortably in modal
  const maxPreviewW = 540;
  const maxPreviewH = 300;
  let frameW = maxPreviewW;
  let frameH = frameW / activeOpt.ratio;
  if (frameH > maxPreviewH) {
    frameH = maxPreviewH;
    frameW = frameH * activeOpt.ratio;
  }

  // Base scale so image always covers the crop frame
  const baseScale = imgSize
    ? Math.max(frameW / imgSize.w, frameH / imgSize.h)
    : 1;
  const effectiveScale = baseScale * zoom;
  const renderedW = imgSize ? imgSize.w * effectiveScale : frameW;
  const renderedH = imgSize ? imgSize.h * effectiveScale : frameH;

  const clampOffset = (nx: number, ny: number, nextZoom = zoom) => {
    if (!imgSize) return { x: 0, y: 0 };
    const s = Math.max(frameW / imgSize.w, frameH / imgSize.h) * nextZoom;
    const maxX = Math.max(0, (imgSize.w * s - frameW) / 2);
    const maxY = Math.max(0, (imgSize.h * s - frameH) / 2);
    return {
      x: Math.min(maxX, Math.max(-maxX, nx)),
      y: Math.min(maxY, Math.max(-maxY, ny)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startX: offset.x,
      startY: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.clientX;
    const dy = e.clientY - dragStartRef.current.clientY;
    setOffset(
      clampOffset(
        dragStartRef.current.startX + dx,
        dragStartRef.current.startY + dy
      )
    );
  };

  const handlePointerUp = () => {
    setDragging(false);
    dragStartRef.current = null;
  };

  const handleZoomChange = (nextZoom: number) => {
    const clamped = Math.min(3, Math.max(1, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
  };

  const handleRatioSelect = (ratioVal: string) => {
    setSelectedRatio(ratioVal);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleApply = async () => {
    const img = imgRef.current;
    if (!img || !imgSize) return;
    setSaving(true);
    try {
      const outW = Math.min(outputMaxWidth, Math.round(imgSize.w));
      const outH = Math.max(1, Math.round(outW / activeOpt.ratio));

      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      // Map crop frame coordinates back to original image source pixels
      const imgLeftInFrame = (frameW - renderedW) / 2 + offset.x;
      const imgTopInFrame = (frameH - renderedH) / 2 + offset.y;

      const sx = Math.max(0, -imgLeftInFrame / effectiveScale);
      const sy = Math.max(0, -imgTopInFrame / effectiveScale);
      const sw = Math.min(imgSize.w - sx, frameW / effectiveScale);
      const sh = Math.min(imgSize.h - sy, frameH / effectiveScale);

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('Failed to crop image'))),
          'image/webp',
          0.92
        );
      });

      const base = fileName.replace(/\.[^.]+$/, '') || 'cropped';
      const file = new File([blob], `${base}.webp`, { type: 'image/webp' });
      await onConfirm(file, activeOpt.value);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 animate-fade-in"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-2xl rounded-xl bg-elevated text-ink border border-line-strong shadow-lg overflow-hidden flex flex-col animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-line flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Crop className="w-4 h-4 text-accent" />
            <h3 className="text-sm font-semibold">{title}</h3>
          </div>
          <button
            type="button"
            aria-label="Close crop modal"
            onClick={onCancel}
            className="p-1.5 rounded-md text-ink-muted hover:text-ink hover:bg-surface-hover"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Crop Viewport */}
        <div className="p-5 bg-surface/60 flex flex-col items-center gap-4">
          <div
            ref={frameRef}
            style={{ width: `${Math.round(frameW)}px`, height: `${Math.round(frameH)}px` }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative max-w-full overflow-hidden rounded-lg border-2 border-accent bg-canvas select-none touch-none cursor-grab active:cursor-grabbing"
          >
            <img
              ref={imgRef}
              src={imageSrc}
              alt="Crop preview"
              crossOrigin="anonymous"
              draggable={false}
              onLoad={(e) => {
                const el = e.currentTarget;
                setImgSize({ w: el.naturalWidth, h: el.naturalHeight });
                setOffset({ x: 0, y: 0 });
              }}
              style={{
                width: `${renderedW}px`,
                height: `${renderedH}px`,
                transform: `translate(${(frameW - renderedW) / 2 + offset.x}px, ${(frameH - renderedH) / 2 + offset.y}px)`,
              }}
              className="max-w-none pointer-events-none select-none"
            />
            {/* Rule-of-thirds crop guide lines */}
            <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3">
              <div className="border-r border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-r border-b border-white/30" />
              <div className="border-b border-white/30" />
              <div className="border-r border-white/30" />
              <div className="border-r border-white/30" />
              <div />
            </div>
          </div>

          <p className="text-xs text-ink-subtle">
            Drag the image to frame it, then adjust zoom or aspect ratio below.
          </p>
        </div>

        {/* Controls: Aspect Ratio + Zoom */}
        <div className="px-5 py-4 border-t border-line space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-ink-muted">Aspect ratio</div>
            <div className="flex flex-wrap gap-1.5">
              {ratioOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleRatioSelect(opt.value)}
                  className={`px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors ${
                    selectedRatio === opt.value
                      ? 'border-accent bg-accent-soft text-accent'
                      : 'border-line bg-canvas text-ink-muted hover:text-ink hover:bg-surface-hover'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Zoom out"
              onClick={() => handleZoomChange(zoom - 0.15)}
              className="p-1.5 rounded-md border border-line hover:bg-surface-hover text-ink-muted"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <input
              type="range"
              min={1}
              max={3}
              step={0.05}
              aria-label="Zoom level"
              value={zoom}
              onChange={(e) => handleZoomChange(Number(e.target.value))}
              className="flex-1 accent-accent"
            />
            <button
              type="button"
              aria-label="Zoom in"
              onClick={() => handleZoomChange(zoom + 0.15)}
              className="p-1.5 rounded-md border border-line hover:bg-surface-hover text-ink-muted"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono text-ink-muted w-10 text-right">
              {zoom.toFixed(1)}x
            </span>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setOffset({ x: 0, y: 0 });
              }}
              title="Reset crop"
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-md border border-line text-xs text-ink-muted hover:text-ink hover:bg-surface-hover"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-line bg-sidebar flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-3.5 py-2 rounded-md border border-line bg-canvas text-xs font-medium text-ink-muted hover:text-ink hover:bg-surface-hover"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !imgSize}
            onClick={() => void handleApply()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-accent hover:bg-accent-hover disabled:opacity-45 text-accent-ink text-xs font-medium"
          >
            <Check className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Apply & save'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
