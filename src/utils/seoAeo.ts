import type { AeoFaq, SeoAeoInput } from '../types/api';

export interface SeoAeoFormState {
  meta_title: string;
  meta_description: string;
  meta_keywords: string;
  canonical_url: string;
  og_title: string;
  og_description: string;
  og_image: string;
  robots_index: boolean;
  aeo_summary: string;
  aeo_highlights: string[];
  aeo_faqs: AeoFaq[];
}

export function emptySeoAeo(): SeoAeoFormState {
  return {
    meta_title: '',
    meta_description: '',
    meta_keywords: '',
    canonical_url: '',
    og_title: '',
    og_description: '',
    og_image: '',
    robots_index: true,
    aeo_summary: '',
    aeo_highlights: [],
    aeo_faqs: []
  };
}

export function extractSeoAeo(item?: SeoAeoInput | null): SeoAeoFormState {
  if (!item) return emptySeoAeo();
  return {
    meta_title: item.meta_title ?? '',
    meta_description: item.meta_description ?? '',
    meta_keywords: item.meta_keywords ?? '',
    canonical_url: item.canonical_url ?? '',
    og_title: item.og_title ?? '',
    og_description: item.og_description ?? '',
    og_image: item.og_image ?? '',
    robots_index: item.robots_index !== false,
    aeo_summary: item.aeo_summary ?? '',
    aeo_highlights: Array.isArray(item.aeo_highlights) ? [...item.aeo_highlights] : [],
    aeo_faqs: Array.isArray(item.aeo_faqs) ? item.aeo_faqs.map((f) => ({ question: f.question ?? '', answer: f.answer ?? '' })) : []
  };
}

export function cleanSeoAeoPayload(state: SeoAeoFormState): SeoAeoInput {
  const payload: SeoAeoInput = {
    meta_title: state.meta_title.trim(),
    meta_description: state.meta_description.trim(),
    meta_keywords: state.meta_keywords.trim(),
    og_title: state.og_title.trim(),
    og_description: state.og_description.trim(),
    robots_index: state.robots_index,
    aeo_summary: state.aeo_summary.trim(),
    aeo_highlights: state.aeo_highlights.map((h) => h.trim()).filter(Boolean),
    aeo_faqs: state.aeo_faqs
      .map((f) => ({ question: f.question.trim(), answer: f.answer.trim() }))
      .filter((f) => f.question && f.answer)
  };
  if (state.canonical_url.trim()) payload.canonical_url = state.canonical_url.trim();
  if (state.og_image.trim()) payload.og_image = state.og_image.trim();
  return payload;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
