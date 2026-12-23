import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRightIcon,
  BoxIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CircleCheckIcon,
  CircleXIcon,
  GitCompareArrowsIcon,
  HeartIcon,
  HomeIcon,
  MinusIcon,
  PlusIcon,
  Share2Icon,
  ShoppingCartIcon,
  ZapIcon } from
'lucide-react';
import { toast } from 'sonner';
import { api, asList } from '../utils/api';
import { formatCompact, formatLKR, getContrastInk, isValidHex } from '../utils/format';
import { buildHighlights } from '../utils/productHighlights';
import { useApi } from '../hooks/useApi';
import { useSeo, absoluteUrl } from '../hooks/useSeo';
import { useCart } from '../contexts/CartContext';
import { useWishlist } from '../contexts/WishlistContext';
import { faqs } from '../data/site';
import { ProductGallery } from '../components/product/ProductGallery';
import { ProductReviews } from '../components/product/ProductReviews';
import { ProductOverview } from '../components/product/ProductOverview';
import { ProductSpecifications } from '../components/product/ProductSpecifications';
import { ReviewsSummary } from '../components/product/ReviewsSummary';
import { SpecIcon } from '../components/product/SpecIcon';
import { ProductCard } from '../components/product/ProductCard';
import { RatingStars } from '../components/ui/RatingStars';
import { Spinner } from '../components/ui/Spinner';
import { ErrorState } from '../components/ui/ErrorState';
import type { Paginated, ProductDetail as Product, ProductSummary, Variant } from '../types/api';

type Tab = 'overview' | 'specifications' | 'features' | 'reviews' | 'faqs';

const tabs: {id: Tab;label: string;}[] = [
{ id: 'overview', label: 'Overview' },
{ id: 'specifications', label: 'Specifications' },
{ id: 'features', label: 'Features' },
{ id: 'reviews', label: 'Reviews' },
{ id: 'faqs', label: 'FAQs' }];


export function ProductDetail() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const { add } = useCart();
  const { has, toggle } = useWishlist();
  const tabsRef = useRef<HTMLDivElement>(null);
  const { data: product, loading, error, reload } = useApi(() => api<Product>(`/api/catalog/products/${slug}/`), [slug]);
  const { data: related } = useApi(
    () => api<Paginated<ProductSummary>>('/api/catalog/products/', { query: { category: product?.category.slug, page_size: 5 } }),
    [product?.category.slug],
    Boolean(product)
  );
  const [variantId, setVariantId] = useState<number | null>(null);
  const [qty, setQty] = useState(1);
  const [mode, setMode] = useState<'photos' | '3d'>('photos');
  const [tab, setTab] = useState<Tab>('overview');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!product) return;
    const firstInStock =
      product.variants.find((v) => v.is_active && v.in_stock) ??
      product.variants.find((v) => v.is_active) ??
      product.variants[0];
    setVariantId(firstInStock?.id ?? null);
    setQty(1);
    setMode('photos');
    setTab('overview');
  }, [product]);

  const activeVariants = useMemo(
    () => (product?.variants ?? []).filter((v) => v.is_active),
    [product]
  );

  const colorOptions = useMemo(() => {
    type ColorOption = {
      key: string;
      label: string;
      hex: string | null;
      variants: Variant[];
      inStock: boolean;
      has3d: boolean;
    };
    const map = new Map<string, ColorOption>();
    for (const v of activeVariants) {
      const cleanColor = v.color?.trim() || null;
      const cleanHex = isValidHex(v.color_hex) ? v.color_hex.trim().toUpperCase() : null;
      if (!cleanColor && !cleanHex) continue;
      const vHas3d = Boolean(v.has_3d_model || v.viewer_3d?.has_3d_model);
      const key = cleanColor ? cleanColor.toLowerCase() : (cleanHex ?? v.name);
      const existing = map.get(key);
      if (existing) {
        existing.variants.push(v);
        if (!existing.hex && cleanHex) existing.hex = cleanHex;
        if (v.in_stock) existing.inStock = true;
        if (vHas3d) existing.has3d = true;
      } else {
        map.set(key, {
          key,
          label: cleanColor || v.name,
          hex: cleanHex,
          variants: [v],
          inStock: v.in_stock,
          has3d: vHas3d
        });
      }
    }
    return Array.from(map.values());
  }, [activeVariants]);

  const uncoloredVariants = useMemo(
    () => activeVariants.filter((v) => !v.color?.trim() && !isValidHex(v.color_hex)),
    [activeVariants]
  );

  const specs = useMemo(() => [...(product?.specifications ?? [])].sort((a, b) => a.display_order - b.display_order), [product]);
  const productAeoFaqs = useMemo(
    () => product?.aeo_faqs ?? product?.seo?.aeo?.faqs ?? [],
    [product]
  );

  const fallbackProductJsonLd = useMemo(() => {
    if (!product || product.seo?.json_ld) return null;
    const priceVal = parseFloat(product.price);
    const ratingVal = parseFloat(product.average_rating);
    const graph: Record<string, unknown>[] = [
      {
        '@type': 'Product',
        name: product.name,
        sku: product.sku,
        description: product.short_description || product.description,
        image: product.primary_image ? [product.primary_image] : undefined,
        brand: product.brand?.name ? { '@type': 'Brand', name: product.brand.name } : undefined,
        offers: {
          '@type': 'Offer',
          url: absoluteUrl(`/product/${product.slug}`),
          priceCurrency: 'LKR',
          price: Number.isFinite(priceVal) ? priceVal.toFixed(2) : product.price,
          availability: product.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock'
        },
        aggregateRating:
          product.review_count > 0 && Number.isFinite(ratingVal)
            ? { '@type': 'AggregateRating', ratingValue: ratingVal.toFixed(1), reviewCount: product.review_count }
            : undefined
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: absoluteUrl('/') },
          { '@type': 'ListItem', position: 2, name: 'Shop', item: absoluteUrl('/shop') },
          {
            '@type': 'ListItem',
            position: 3,
            name: product.category.name,
            item: absoluteUrl(`/shop?category=${product.category.slug}`)
          },
          { '@type': 'ListItem', position: 4, name: product.name, item: absoluteUrl(`/product/${product.slug}`) }
        ]
      }
    ];
    if (productAeoFaqs.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: productAeoFaqs.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer }
        }))
      });
    }
    return { '@context': 'https://schema.org', '@graph': graph };
  }, [product, productAeoFaqs]);

  useSeo({
    title: product ? `${product.name} — Arrow Ventures` : undefined,
    description: product?.short_description || product?.description,
    canonical: product ? `/product/${product.slug}` : undefined,
    og: product?.primary_image ? { image: product.primary_image, type: 'product' } : undefined,
    seo: product?.seo ?? null,
    jsonLd: fallbackProductJsonLd
  });

  if (loading) return <Spinner label="Loading product…" className="min-h-[60vh]" />;
  if (error || !product)
  return (
    <div className="mx-auto max-w-site px-4 py-16 md:px-6">
        <ErrorState message={error ?? 'Product not found.'} onRetry={reload} />
      </div>);


  const variant = activeVariants.find((v) => v.id === variantId) ?? product.variants.find((v) => v.id === variantId);
  const price = variant?.final_price ?? product.price;
  const stock = variant ? variant.stock_quantity : product.stock_quantity;
  const inStock = variant ? variant.in_stock : product.in_stock;

  const selectedColorGroup =
    colorOptions.find((opt) => opt.variants.some((v) => v.id === variant?.id)) ?? null;

  const secondaryVariants = selectedColorGroup
    ? [...selectedColorGroup.variants, ...uncoloredVariants]
    : activeVariants;

  const selectVariant = (nextVariant: Variant) => {
    setVariantId(nextVariant.id);
    setQty((q) => Math.max(1, Math.min(q, nextVariant.stock_quantity || 1)));
  };

  const selectColor = (opt: (typeof colorOptions)[number]) => {
    const matchSecondary = (v: Variant) => {
      if (!variant) return false;
      const attrs: (keyof Variant)[] = ['size', 'model_variant', 'battery_capacity', 'wheel_size', 'configuration'];
      const defined = attrs.filter((k) => variant[k]);
      if (defined.length === 0) return false;
      return defined.every((k) => v[k] === variant[k]);
    };
    const next =
      opt.variants.find((v) => v.in_stock && matchSecondary(v)) ??
      opt.variants.find((v) => matchSecondary(v)) ??
      opt.variants.find((v) => v.in_stock) ??
      opt.variants[0];
    if (next) selectVariant(next);
  };

  const secondaryLabel = (v: Variant) => {
    const parts = [v.size, v.model_variant, v.battery_capacity, v.wheel_size, v.configuration].filter(Boolean);
    return parts.length > 0 ? parts.join(' · ') : v.name;
  };
  const compare = product.compare_at_price && parseFloat(product.compare_at_price) > parseFloat(price) ? product.compare_at_price : null;
  const discount = compare ? Math.round((1 - parseFloat(price) / parseFloat(compare)) * 100) : 0;
  const parsedRating = parseFloat(product.average_rating);
  const avgRating = Number.isFinite(parsedRating) ? parsedRating : 0;
  const saved = has(product.id);
  const isCycle = product.category.slug === 'electric-bicycles';
  const highlights = buildHighlights(specs, product.warranty_information);
  const relatedList = asList(related).filter((p) => p.id !== product.id).slice(0, 4);
  const badge = compare ? null : product.is_featured ? 'Best Seller' : null;

  const handleAdd = async (buyNow = false) => {
    setBusy(true);
    const ok = await add(product.id, variantId, qty, product.name);
    setBusy(false);
    if (ok && buyNow) navigate('/checkout');
  };

  const openTab = (t: Tab) => {
    setTab(t);
    tabsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: product.name, url });else
      {
        await navigator.clipboard.writeText(url);
        toast.success('Link copied to clipboard.');
      }
    } catch {

      /* user dismissed the share sheet */}
  };

  return (
    <div className="mx-auto max-w-site px-4 pb-8 pt-4 md:px-6">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs">
        <Link to="/" aria-label="Home" className="hover:text-muted">
          <HomeIcon className="h-3.5 w-3.5" />
        </Link>
        <ChevronRightIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <Link to="/shop" className="hover:underline">Shop</Link>
        <ChevronRightIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <Link to={`/shop?category=${product.category.slug}`} className="hover:underline">{product.category.name}</Link>
        <ChevronRightIcon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span aria-current="page" className="break-words text-ink-700">{product.name}</span>
      </nav>

      <div className="mt-4 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)] lg:gap-10">
        <ProductGallery
          product={product}
          mode={mode}
          onModeChange={setMode}
          variant={variant ?? null}
          variantImage={variant?.image ?? null}
          variantLabel={variant?.color ?? variant?.name ?? null}
        />

        <div className="min-w-0">
          {badge && <span className="inline-block rounded-md bg-ink px-2.5 py-1 text-xs font-semibold text-white">{badge}</span>}
          {compare && <span className="inline-block rounded-md bg-sale px-2.5 py-1 text-xs font-semibold text-white">Sale</span>}
          <h1 className="headline mt-3 break-words text-3xl sm:text-4xl md:text-[44px]">{product.name}</h1>
          <p className="mt-3 break-words text-base italic text-ink-700 sm:text-lg">{isCycle ? 'Ride Further. Live Greener.' : product.short_description}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <RatingStars rating={avgRating} size="h-4 w-4" />
            <span>{avgRating.toFixed(1)}</span>
            <button type="button" onClick={() => openTab('reviews')} className="text-ink-700 hover:underline">
              ({formatCompact(product.review_count)} reviews)
            </button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <span className="text-2xl font-bold sm:text-3xl">{formatLKR(price)}</span>
            {compare && <span className="text-lg text-muted line-through">{formatLKR(compare)}</span>}
            {discount > 0 && <span className="rounded-md bg-sale px-2 py-0.5 text-xs font-semibold text-white">{discount}% OFF</span>}
          </div>

          <p className="mt-3 flex items-center gap-2 text-sm font-medium">
            {inStock ?
            <>
                <CircleCheckIcon className="h-[18px] w-[18px] fill-eco text-white" aria-hidden="true" />
                {stock <= 5 ? `Only ${stock} left – Ready for Delivery` : 'In Stock – Ready for Delivery'}
              </> :

            <>
                <CircleXIcon className="h-[18px] w-[18px] fill-sale text-white" aria-hidden="true" />
                Out of Stock
              </>
            }
          </p>

          <ul className="mt-4 grid grid-cols-2 gap-y-3 border-t border-line pt-4 sm:grid-cols-4 sm:gap-y-0 sm:[&>*+*]:border-l sm:[&>*+*]:border-line">
            {highlights.map((h) =>
            <li key={h.label} className="flex flex-col items-center gap-1.5 px-2 py-1 text-center text-xs font-medium leading-tight">
                <SpecIcon icon={h.icon} className="h-6 w-6" />
                <span className="max-w-[130px] break-words sm:max-w-[100px]">{h.label}</span>
              </li>
            )}
          </ul>

          {colorOptions.length > 0 &&
          <fieldset className="mt-5">
              <legend className="mb-2.5 text-sm font-medium">
                Color{selectedColorGroup ? <>: <span className="font-semibold text-ink">{selectedColorGroup.label}</span></> : null}
              </legend>
              <div className="flex flex-wrap gap-2.5">
                {colorOptions.map((opt) => {
                const isSelected = selectedColorGroup?.key === opt.key;
                const ink = opt.hex ? getContrastInk(opt.hex) : undefined;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={!opt.inStock}
                    onClick={() => selectColor(opt)}
                    aria-label={opt.label}
                    aria-pressed={isSelected}
                    style={opt.hex ? { backgroundColor: opt.hex, color: ink } : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full border border-black/20 px-4 py-2 text-xs font-semibold transition-all duration-150 disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${
                      opt.hex ? '' : 'bg-surface text-ink'
                    } ${
                      isSelected ? 'ring-2 ring-ink ring-offset-2' : 'hover:scale-[1.02] hover:border-ink/60'
                    }`}>
                    {isSelected && <CheckIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    <span>{opt.label}</span>
                    {opt.has3d && (
                      <span title="3D view available" className="inline-flex">
                        <BoxIcon className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                      </span>
                    )}
                  </button>
                );
              })}
              </div>
            </fieldset>
          }

          {secondaryVariants.length > 1 &&
          <fieldset className="mt-5">
              <legend className="mb-2 text-sm font-medium">Option</legend>
              <div className="flex flex-wrap gap-2">
                {secondaryVariants.map((v) =>
              <button
                key={v.id}
                type="button"
                disabled={!v.in_stock}
                onClick={() => selectVariant(v)}
                aria-pressed={variantId === v.id}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40 ${
                variantId === v.id ? 'border-ink bg-ink text-white' : 'border-line hover:border-ink'}`
                }>
                
                      <span>{secondaryLabel(v)}</span>
                      {Boolean(v.has_3d_model || v.viewer_3d?.has_3d_model) && (
                        <span title="3D view available" className="inline-flex">
                          <BoxIcon className="h-3 w-3 shrink-0 opacity-75" aria-hidden="true" />
                        </span>
                      )}
                    </button>
              )}
              </div>
            </fieldset>
          }

          <div className="mt-5 flex items-center gap-4">
            <span className="text-sm font-medium">Quantity:</span>
            <div className="flex items-center rounded-md border border-line">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} className="flex h-11 w-11 items-center justify-center sm:h-10 sm:w-10" aria-label="Decrease quantity">
                <MinusIcon className="h-3.5 w-3.5" />
              </button>
              <span className="w-8 text-center text-sm font-medium" aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(stock || 1, q + 1))} className="flex h-11 w-11 items-center justify-center sm:h-10 sm:w-10" aria-label="Increase quantity">
                <PlusIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <button type="button" className="btn-primary mt-5 w-full !py-3 !text-base" disabled={!inStock || busy} onClick={() => handleAdd(false)}>
            <ShoppingCartIcon className="h-5 w-5" aria-hidden="true" />
            {inStock ? busy ? 'Adding…' : 'Add to Cart' : 'Out of Stock'}
          </button>
          <button type="button" className="btn-outline mt-3 w-full !py-3 !text-base" disabled={!inStock || busy} onClick={() => handleAdd(true)}>
            <ZapIcon className="h-5 w-5 fill-current" aria-hidden="true" />
            Buy Now
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-xs">
            <button type="button" onClick={() => toggle(product.id)} aria-pressed={saved} className="flex items-center gap-1.5 hover:underline">
              <HeartIcon className={`h-4 w-4 ${saved ? 'fill-sale text-sale' : ''}`} aria-hidden="true" />
              {saved ? 'Saved to Wishlist' : 'Add to Wishlist'}
            </button>
            <button type="button" onClick={share} className="flex items-center gap-1.5 hover:underline">
              <Share2Icon className="h-4 w-4" aria-hidden="true" />
              Share
            </button>
            <Link to={`/shop?category=${product.category.slug}`} className="flex items-center gap-1.5 hover:underline">
              <GitCompareArrowsIcon className="h-4 w-4" aria-hidden="true" />
              Compare
            </Link>
          </div>
        </div>
      </div>

      <section ref={tabsRef} className="mt-8 scroll-mt-24" aria-label="Product information">
        <div className="no-scrollbar inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1" role="tablist">
          {tabs.map((t) =>
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition-colors duration-150 sm:px-6 md:px-8 ${
            tab === t.id ? 'bg-ink text-white' : 'text-ink hover:bg-white'}`
            }>
            
              {t.label}
            </button>
          )}
        </div>

        <div className="py-7" role="tabpanel">
          {tab === 'overview' && <ProductOverview product={product} onExplore={() => setTab('features')} onViewSpecs={() => setTab('specifications')} />}
          {tab === 'specifications' && <ProductSpecifications specs={specs} productId={product.id} />}
          {tab === 'features' &&
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {highlights.map((h) =>
            <div key={h.label} className="flex flex-col items-center rounded-lg bg-surface px-5 py-6 text-center">
                  <SpecIcon icon={h.icon} className="h-8 w-8" />
                  <p className="mt-3 text-sm font-semibold">{h.label}</p>
                </div>
            )}
              <p className="text-sm leading-relaxed text-ink-700 sm:col-span-2 lg:col-span-4">
                {product.warranty_information ?
                  <>
                    <strong className="text-ink">Warranty:</strong> {product.warranty_information} —{' '}
                    <Link to="/warranty" className="font-semibold text-ink underline underline-offset-2">see warranty details</Link>.{' '}
                  </> :
                  null}
                Servicing and repairs by our team —{' '}
                <Link to="/maintenance" className="font-semibold text-ink underline underline-offset-2">Maintenance & Repairs</Link>.
              </p>
            </div>
          }
          {tab === 'reviews' &&
          <ProductReviews productId={product.id} slug={product.slug} average={avgRating} count={product.review_count} />
          }
          {tab === 'faqs' &&
          <div className="max-w-3xl divide-y divide-line border-y border-line">
              {productAeoFaqs.map((f, i) =>
            <details key={`aeo-${i}`} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                    {f.question}
                    <ChevronDownIcon className="h-4 w-4 shrink-0 transition-transform duration-200 ease-snappy group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-2 break-words text-sm leading-relaxed text-ink-700">{f.answer}</p>
                </details>
            )}
              {faqs.map((f) =>
            <details key={f.q} className="group py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold">
                    {f.q}
                    <ChevronDownIcon className="h-4 w-4 shrink-0 transition-transform duration-200 ease-snappy group-open:rotate-180" aria-hidden="true" />
                  </summary>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">{f.a}</p>
                </details>
            )}
            </div>
          }
        </div>
      </section>

      <ReviewsSummary slug={product.slug} average={avgRating} count={product.review_count} onSeeAll={() => openTab('reviews')} />

      {relatedList.length > 0 &&
      <section className="mt-8" aria-labelledby="related">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="related" className="font-display text-xl font-semibold sm:text-2xl">You May Also Like</h2>
            <Link to="/shop" className="flex shrink-0 items-center gap-1.5 text-xs font-semibold hover:underline">
              View All Products <ArrowRightIcon className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {relatedList.map((p) =>
          <ProductCard key={p.id} product={p} />
          )}
          </div>
        </section>
      }
    </div>);

}