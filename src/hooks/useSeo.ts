import { useEffect } from 'react';
import { api } from '../utils/api';
import type { SeoComputed, SiteSeoPayload } from '../types/api';

const DEFAULT_TITLE = 'Arrow Ventures — Electric Bicycles, Batteries & Parts in Sri Lanka';
const DEFAULT_DESCRIPTION =
  'Shop electric bicycles, batteries, parts, and accessories with islandwide delivery across Sri Lanka. Pay with PayHere or direct bank transfer.';
const SITE_ORIGIN = 'https://www.arrowventures.lk';

export interface UseSeoInput {
  title?: string;
  description?: string;
  keywords?: string;
  canonical?: string;
  robots?: string;
  og?: Record<string, string | null | undefined>;
  twitter?: Record<string, string | null | undefined>;
  jsonLd?: Record<string, unknown> | null;
  seo?: SeoComputed | null;
}

function setMeta(attr: 'name' | 'property', key: string, content: string | null | undefined) {
  const selector = `meta[${attr}="${key}"]`;
  const existing = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    existing?.remove();
    return;
  }
  const el = existing ?? document.createElement('meta');
  el.setAttribute(attr, key);
  el.setAttribute('content', content);
  if (!existing) document.head.appendChild(el);
}

function setCanonical(href: string | null | undefined) {
  const existing = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    existing?.remove();
    return;
  }
  const el = existing ?? document.createElement('link');
  el.setAttribute('rel', 'canonical');
  el.setAttribute('href', href);
  if (!existing) document.head.appendChild(el);
}

function setJsonLd(attr: string, data: Record<string, unknown> | null | undefined) {
  const selector = `script[type="application/ld+json"][${attr}="true"]`;
  const existing = document.head.querySelector<HTMLScriptElement>(selector);
  if (!data) {
    existing?.remove();
    return;
  }
  const el = existing ?? document.createElement('script');
  el.type = 'application/ld+json';
  el.setAttribute(attr, 'true');
  el.textContent = JSON.stringify(data);
  if (!existing) document.head.appendChild(el);
}

export function absoluteUrl(pathOrUrl?: string | null): string | undefined {
  if (!pathOrUrl) return undefined;
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_ORIGIN}${path}`;
}

export function useSeo(input: UseSeoInput) {
  const seo = input.seo;
  const title = seo?.meta_title || input.title || DEFAULT_TITLE;
  const description = seo?.meta_description || input.description || DEFAULT_DESCRIPTION;
  const keywords = seo?.meta_keywords || input.keywords;
  const canonical = absoluteUrl(seo?.canonical_url || input.canonical);
  const robots = seo?.robots || input.robots;

  const ogTitle = seo?.open_graph?.title || seo?.open_graph?.['og:title'] || input.og?.title || title;
  const ogDescription =
    seo?.open_graph?.description || seo?.open_graph?.['og:description'] || input.og?.description || description;
  const ogImage = seo?.open_graph?.image || seo?.open_graph?.['og:image'] || input.og?.image || undefined;
  const ogType = seo?.open_graph?.type || seo?.open_graph?.['og:type'] || input.og?.type || 'website';
  const ogUrl = seo?.open_graph?.url || seo?.open_graph?.['og:url'] || input.og?.url || canonical;

  const twitterCard = seo?.twitter_card?.card || input.twitter?.card || (ogImage ? 'summary_large_image' : 'summary');
  const twitterTitle = seo?.twitter_card?.title || input.twitter?.title || ogTitle;
  const twitterDescription = seo?.twitter_card?.description || input.twitter?.description || ogDescription;
  const twitterImage = seo?.twitter_card?.image || input.twitter?.image || ogImage;

  const jsonLdObj = seo?.json_ld ?? input.jsonLd ?? null;
  const jsonLdSerialized = jsonLdObj ? JSON.stringify(jsonLdObj) : '';

  useEffect(() => {
    document.title = title;
    setMeta('name', 'description', description);
    setMeta('name', 'keywords', keywords);
    setMeta('name', 'robots', robots);
    setCanonical(canonical);

    setMeta('property', 'og:title', ogTitle);
    setMeta('property', 'og:description', ogDescription);
    setMeta('property', 'og:type', ogType);
    setMeta('property', 'og:image', ogImage);
    setMeta('property', 'og:url', ogUrl);

    setMeta('name', 'twitter:card', twitterCard);
    setMeta('name', 'twitter:title', twitterTitle);
    setMeta('name', 'twitter:description', twitterDescription);
    setMeta('name', 'twitter:image', twitterImage);

    setJsonLd('data-seo-page', jsonLdSerialized ? (JSON.parse(jsonLdSerialized) as Record<string, unknown>) : null);

    return () => {
      setJsonLd('data-seo-page', null);
      setMeta('name', 'keywords', null);
      setMeta('name', 'robots', null);
      setCanonical(null);
      document.title = DEFAULT_TITLE;
      setMeta('name', 'description', DEFAULT_DESCRIPTION);
    };
  }, [
    title,
    description,
    keywords,
    robots,
    canonical,
    ogTitle,
    ogDescription,
    ogType,
    ogImage,
    ogUrl,
    twitterCard,
    twitterTitle,
    twitterDescription,
    twitterImage,
    jsonLdSerialized
  ]);
}

let siteSeoPromise: Promise<SiteSeoPayload | null> | null = null;
let siteSeoCache: SiteSeoPayload | null = null;

/** Fetches site-wide Organization & WebSite JSON-LD from /api/seo/site/ once per session. */
export function useSiteSeo() {
  useEffect(() => {
    if (siteSeoCache?.json_ld) {
      setJsonLd('data-seo-site', siteSeoCache.json_ld);
      return;
    }
    if (!siteSeoPromise) {
      siteSeoPromise = api<SiteSeoPayload>('/api/seo/site/')
        .then((res) => {
          siteSeoCache = res;
          return res;
        })
        .catch(() => null);
    }
    let cancelled = false;
    siteSeoPromise.then((res) => {
      if (cancelled) return;
      if (res?.json_ld) {
        setJsonLd('data-seo-site', res.json_ld);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);
}
