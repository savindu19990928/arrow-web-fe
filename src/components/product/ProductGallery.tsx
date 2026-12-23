import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BoxIcon, ChevronLeftIcon, ChevronRightIcon, HandIcon, ImageIcon, MaximizeIcon } from 'lucide-react';
import { api } from '../../utils/api';
import { ModelViewer } from './ModelViewer';
import type { ProductDetail, Variant, Viewer3D } from '../../types/api';

interface ProductGalleryProps {
  product: ProductDetail;
  mode: 'photos' | '3d';
  onModeChange: (m: 'photos' | '3d') => void;
  variant?: Variant | null;
  variantImage?: string | null;
  variantLabel?: string | null;
}

function resolveInlineViewer(product: ProductDetail, variant: Variant | null): Viewer3D | null {
  if (variant?.viewer_3d?.has_3d_model && variant.viewer_3d.model_3d_file) {
    return { ...variant.viewer_3d, source: 'variant' };
  }
  if (variant?.has_3d_model && variant.model_3d_file) {
    return {
      id: variant.id,
      product_id: product.id,
      sku: variant.sku,
      name: variant.name,
      has_3d_model: true,
      model_3d_file: variant.model_3d_file,
      model_3d_format: variant.model_3d_format,
      model_3d_poster: variant.model_3d_poster,
      camera_orbit: variant.camera_orbit,
      field_of_view: variant.field_of_view,
      auto_rotate: variant.auto_rotate,
      allow_zoom: variant.allow_zoom,
      environment_preset: variant.environment_preset,
      source: 'variant'
    };
  }
  if (product.viewer_3d?.has_3d_model && product.viewer_3d.model_3d_file) {
    return { ...product.viewer_3d, source: 'product' };
  }
  return null;
}

function sameViewerConfig(a: Viewer3D | null, b: Viewer3D | null): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return (
    a.id === b.id &&
    a.source === b.source &&
    a.model_3d_file === b.model_3d_file &&
    a.model_3d_format === b.model_3d_format &&
    a.model_3d_poster === b.model_3d_poster &&
    a.camera_orbit === b.camera_orbit &&
    a.field_of_view === b.field_of_view &&
    a.auto_rotate === b.auto_rotate &&
    a.allow_zoom === b.allow_zoom &&
    a.environment_preset === b.environment_preset
  );
}

export function ProductGallery({
  product,
  mode,
  onModeChange,
  variant = null,
  variantImage,
  variantLabel
}: ProductGalleryProps) {
  const images = useMemo(
    () => [...(product.images ?? [])].sort((a, b) => a.display_order - b.display_order),
    [product.images]
  );
  const [active, setActive] = useState(0);
  const [overrideImage, setOverrideImage] = useState<string | null>(null);
  const [remoteViewer, setRemoteViewer] = useState<{ key: string; data: Viewer3D } | null>(null);
  const [fetching3d, setFetching3d] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;

  const effectiveVariantImage = variant?.image ?? variantImage ?? null;
  const effectiveVariantLabel = variantLabel ?? variant?.color ?? variant?.name ?? null;

  const variantHas3d = Boolean(
    variant && (variant.has_3d_model || (variant.viewer_3d?.has_3d_model && variant.viewer_3d.model_3d_file))
  );
  const productHas3d = Boolean(
    product.has_3d_model || (product.viewer_3d?.has_3d_model && product.viewer_3d.model_3d_file)
  );
  const can3d = variantHas3d || productHas3d;
  const requestKey = `${product.slug}:${variant?.id ?? 'product'}`;
  const inlineViewer = useMemo(
    () => resolveInlineViewer(product, variant),
    [product, variant]
  );
  const resolvedViewer = (remoteViewer?.key === requestKey ? remoteViewer.data : null) ?? inlineViewer;

  // Keep the active index valid if the image list shrinks.
  useEffect(() => {
    if (active > 0 && active >= images.length) setActive(0);
  }, [active, images.length]);

  const centerThumb = useCallback((index: number, behavior: ScrollBehavior) => {
    const strip = thumbsRef.current;
    const thumb = strip?.children[index] as HTMLElement | undefined;
    if (!strip || !thumb) return;
    const left = thumb.offsetLeft - (strip.clientWidth - thumb.clientWidth) / 2;
    strip.scrollTo({ left, behavior });
  }, []);

  // Keep the active thumbnail in view on selection and container resize.
  useEffect(() => {
    centerThumb(active, 'smooth');
  }, [active, images.length, centerThumb]);

  useEffect(() => {
    const strip = thumbsRef.current;
    if (!strip || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => centerThumb(activeRef.current, 'auto'));
    ro.observe(strip);
    return () => ro.disconnect();
  }, [images.length, centerThumb]);

  // Translate vertical mouse-wheel scrolling over the thumbnail strip into horizontal scrolling.
  useEffect(() => {
    const strip = thumbsRef.current;
    if (!strip) return;
    const onWheel = (e: WheelEvent) => {
      const maxScroll = strip.scrollWidth - strip.clientWidth;
      if (maxScroll <= 1 || Math.abs(e.deltaY) <= Math.abs(e.deltaX) || e.deltaY === 0) return;
      const canScroll =
        (e.deltaY > 0 && strip.scrollLeft < maxScroll - 1) ||
        (e.deltaY < 0 && strip.scrollLeft > 1);
      if (!canScroll) return;
      e.preventDefault();
      strip.scrollLeft += e.deltaY;
    };
    strip.addEventListener('wheel', onWheel, { passive: false });
    return () => strip.removeEventListener('wheel', onWheel);
  }, [images.length]);

  useEffect(() => {
    setActive(0);
    setOverrideImage(null);
    setRemoteViewer(null);
  }, [product.slug]);

  useEffect(() => {
    if (!effectiveVariantImage) {
      setOverrideImage(null);
      return;
    }
    const matchedIdx = images.findIndex((img) => img.image === effectiveVariantImage);
    if (matchedIdx >= 0) {
      setOverrideImage(null);
      setActive(matchedIdx);
    } else {
      setOverrideImage(effectiveVariantImage);
    }
  }, [effectiveVariantImage, images]);

  useEffect(() => {
    if (mode === '3d' && !can3d) {
      onModeChange('photos');
    }
  }, [mode, can3d, onModeChange]);

  useEffect(() => {
    if (mode !== '3d' || !can3d) {
      setFetching3d(false);
      return;
    }
    let cancelled = false;
    setFetching3d(true);
    api<Viewer3D>(`/api/catalog/products/${product.slug}/3d-model/`, {
      query: variant ? { variant_id: variant.id } : undefined
    })
      .then((v) => {
        if (cancelled) return;
        setRemoteViewer((prev) => {
          if (prev?.key === requestKey && sameViewerConfig(prev.data, v)) return prev;
          return { key: requestKey, data: v };
        });
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setFetching3d(false);
      });
    return () => {
      cancelled = true;
    };
  }, [mode, can3d, product.slug, variant, requestKey]);

  const current = overrideImage
    ? {
        image: overrideImage,
        alt_text: effectiveVariantLabel ? `${product.name} – ${effectiveVariantLabel}` : product.name
      }
    : (images[active] ?? { image: product.primary_image ?? '', alt_text: product.name });
  const viewerConfig = useMemo<Viewer3D>(
    () =>
      resolvedViewer ?? {
        id: variantHas3d && variant ? variant.id : product.id,
        product_id: product.id,
        name: variantHas3d && variant ? variant.name : product.name,
        has_3d_model: true,
        model_3d_file: null,
        source: variantHas3d ? 'variant' : 'product'
      },
    [resolvedViewer, variantHas3d, variant, product.id, product.name]
  );
  const viewerKey = `${viewerConfig.source ?? 'product'}-${viewerConfig.id}-${viewerConfig.model_3d_file ?? 'none'}`;
  const viewerLabel =
    viewerConfig.source === 'variant' && effectiveVariantLabel
      ? `${product.name} – ${effectiveVariantLabel}`
      : product.name;

  const showImage = (i: number) => {
    setOverrideImage(null);
    setActive((i + images.length) % Math.max(images.length, 1));
    onModeChange('photos');
  };

  const scrollThumbs = (dir: number) => {
    if (images.length) showImage(active + dir);
  };

  const fullscreen = () => {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) document.exitFullscreen();else
    el.requestFullscreen?.().catch(() => undefined);
  };

  const handleThumbKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (images.length < 2) return;
    let next: number | null = null;
    if (e.key === 'ArrowRight') next = (active + 1) % images.length;
    else if (e.key === 'ArrowLeft') next = (active - 1 + images.length) % images.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = images.length - 1;
    if (next === null) return;
    e.preventDefault();
    showImage(next);
    (thumbsRef.current?.children[next] as HTMLElement | undefined)?.focus();
  };

  return (
    <div className="w-full min-w-0">
      <div
        ref={stageRef}
        className="relative aspect-[4/3] touch-pan-y overflow-hidden rounded-2xl bg-surface sm:aspect-[3/2]"
        onTouchStart={(e) => {
          if (mode === 'photos') {
            const t = e.touches[0];
            touchStart.current = { x: t.clientX, y: t.clientY };
          }
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={(e) => {
          if (touchStart.current === null || images.length < 2) return;
          const t = e.changedTouches[0];
          const dx = t.clientX - touchStart.current.x;
          const dy = t.clientY - touchStart.current.y;
          touchStart.current = null;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
            showImage(dx < 0 ? active + 1 : active - 1);
          }
        }}>
        
        <AnimatePresence initial={false}>
          {mode === '3d' && can3d ?
          <motion.div key="3d" className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
              <ModelViewer
                key={viewerKey}
                config={viewerConfig}
                label={viewerLabel}
                loading={fetching3d && !resolvedViewer?.model_3d_file}
              />
            </motion.div> :
          current.image ?
          <motion.img
            key={`${active}-${current.image}`}
            src={current.image}
            alt={current.alt_text}
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-contain mix-blend-multiply"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }} /> :
          <div key="empty" className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-muted">
              No image available
            </div>

          }
        </AnimatePresence>

        {can3d &&
        <button
          type="button"
          onClick={() => onModeChange(mode === '3d' ? 'photos' : '3d')}
          className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-ink/75 px-3 py-1.5 text-xs font-medium text-white backdrop-blur transition-colors duration-150 hover:bg-ink">
          
            {mode === '3d' ? <ImageIcon className="h-4 w-4" aria-hidden="true" /> : <BoxIcon className="h-4 w-4" aria-hidden="true" />}
            {mode === '3d' ? 'View Photos' : 'View in 3D'}
          </button>
        }
        {mode === '3d' && can3d && resolvedViewer?.source === 'variant' && effectiveVariantLabel &&
        <p className="pointer-events-none absolute left-3 top-12 inline-flex max-w-[calc(100%-4.5rem)] items-center gap-1.5 truncate rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur">
            <BoxIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span className="truncate">{effectiveVariantLabel}</span>
          </p>
        }
        <button
          type="button"
          onClick={fullscreen}
          aria-label="View fullscreen"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-ink/75 text-white backdrop-blur transition-colors duration-150 hover:bg-ink">
          
          <MaximizeIcon className="h-4 w-4" />
        </button>
        {mode === '3d' && can3d &&
        <p className="pointer-events-none absolute bottom-14 left-1/2 flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-white/80 px-3 py-1 text-xs font-medium text-ink-700 backdrop-blur sm:bottom-4 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
            <span className="h-px w-10 bg-ink/40" aria-hidden="true" />
            <HandIcon className="h-4 w-4" aria-hidden="true" />
            Drag to rotate
            <span className="h-px w-10 bg-ink/40" aria-hidden="true" />
          </p>
        }
      </div>

      {images.length > 0 &&
      <div className="mt-4 flex w-full min-w-0 items-center gap-1.5 sm:gap-2">
          {images.length > 1 &&
          <button type="button" onClick={() => scrollThumbs(-1)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface transition-colors duration-150 hover:bg-line" aria-label="Previous image">
              <ChevronLeftIcon className="h-4 w-4" />
            </button>
          }
          <div
            ref={thumbsRef}
            onKeyDown={handleThumbKeyDown}
            className="no-scrollbar relative flex min-w-0 flex-1 touch-pan-x gap-2 overflow-x-auto sm:gap-3"
            role="tablist"
            aria-label="Product images">
            {images.map((img, i) =>
          <button
            key={img.id}
            type="button"
            role="tab"
            aria-selected={!overrideImage && mode === 'photos' && active === i}
            onClick={() => showImage(i)}
            className={`h-12 w-[60px] shrink-0 overflow-hidden rounded-lg border-2 bg-surface transition-colors duration-150 sm:h-[72px] sm:w-[88px] ${
            !overrideImage && mode === 'photos' && active === i ? 'border-ink' : 'border-transparent hover:border-line'}`
            }>
            
                <img src={img.image} alt={img.alt_text || `${product.name} image ${i + 1}`} draggable={false} className="h-full w-full select-none object-contain mix-blend-multiply" />
              </button>
          )}
          </div>
          {images.length > 1 &&
          <button type="button" onClick={() => scrollThumbs(1)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface transition-colors duration-150 hover:bg-line" aria-label="Next image">
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          }
        </div>
      }
    </div>);

}