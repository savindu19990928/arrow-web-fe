import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BoxIcon, ChevronLeftIcon, ChevronRightIcon, HandIcon, ImageIcon, MaximizeIcon } from 'lucide-react';
import { api } from '../../utils/api';
import { ModelViewer } from './ModelViewer';
import type { ProductDetail, Viewer3D } from '../../types/api';

interface ProductGalleryProps {
  product: ProductDetail;
  mode: 'photos' | '3d';
  onModeChange: (m: 'photos' | '3d') => void;
  variantImage?: string | null;
  variantLabel?: string | null;
}

export function ProductGallery({ product, mode, onModeChange, variantImage, variantLabel }: ProductGalleryProps) {
  const images = useMemo(
    () => [...(product.images ?? [])].sort((a, b) => a.display_order - b.display_order),
    [product.images]
  );
  const [active, setActive] = useState(0);
  const [overrideImage, setOverrideImage] = useState<string | null>(null);
  const [viewer, setViewer] = useState<Viewer3D | null>(product.viewer_3d);
  const stageRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const activeRef = useRef(active);
  activeRef.current = active;
  const can3d = product.has_3d_model;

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
    setViewer(product.viewer_3d);
  }, [product.slug, product.viewer_3d]);

  useEffect(() => {
    if (!variantImage) {
      setOverrideImage(null);
      return;
    }
    const matchedIdx = images.findIndex((img) => img.image === variantImage);
    if (matchedIdx >= 0) {
      setOverrideImage(null);
      setActive(matchedIdx);
    } else {
      setOverrideImage(variantImage);
    }
    onModeChange('photos');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variantImage, images]);

  useEffect(() => {
    if (mode !== '3d' || !can3d) return;
    let cancelled = false;
    api<Viewer3D>(`/api/catalog/products/${product.slug}/3d-model/`).
    then((v) => !cancelled && setViewer(v)).
    catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [mode, can3d, product.slug]);

  const current = overrideImage
    ? {
        image: overrideImage,
        alt_text: variantLabel ? `${product.name} – ${variantLabel}` : product.name
      }
    : (images[active] ?? { image: product.primary_image ?? '', alt_text: product.name });
  const viewerConfig = useMemo<Viewer3D>(
    () => viewer ?? { id: product.id, name: product.name, has_3d_model: true, model_3d_file: null },
    [viewer, product.id, product.name]
  );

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

  const handleThumbKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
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
              <ModelViewer config={viewerConfig} label={product.name} />
            </motion.div> :

          <motion.img
            key={`${active}-${current.image}`}
            src={current.image}
            alt={current.alt_text}
            draggable={false}
            className="absolute inset-0 h-full w-full select-none object-contain mix-blend-multiply"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }} />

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
        <button
          type="button"
          onClick={fullscreen}
          aria-label="View fullscreen"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-ink/75 text-white backdrop-blur transition-colors duration-150 hover:bg-ink">
          
          <MaximizeIcon className="h-4 w-4" />
        </button>
        {mode === '3d' && can3d &&
        <p className="pointer-events-none absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 text-xs font-medium text-ink-700">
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
          <button type="button" onClick={() => scrollThumbs(-1)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface transition-colors duration-150 hover:bg-line" aria-label="Previous image">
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
          <button type="button" onClick={() => scrollThumbs(1)} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface transition-colors duration-150 hover:bg-line" aria-label="Next image">
              <ChevronRightIcon className="h-4 w-4" />
            </button>
          }
        </div>
      }
    </div>);

}