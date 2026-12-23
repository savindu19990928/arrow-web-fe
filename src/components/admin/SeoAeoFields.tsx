import { ChevronDownIcon, PlusIcon, SparklesIcon, Trash2Icon } from 'lucide-react';
import type { SeoAeoFormState } from '../../utils/seoAeo';
import type { SeoComputed } from '../../types/api';

interface SeoAeoFieldsProps {
  value: SeoAeoFormState;
  onChange: (next: SeoAeoFormState) => void;
  computedSeo?: SeoComputed | null;
  disabled?: boolean;
  defaultOpen?: boolean;
}

export function SeoAeoFields({ value, onChange, computedSeo, disabled = false, defaultOpen = false }: SeoAeoFieldsProps) {
  const set = <K extends keyof SeoAeoFormState>(k: K, v: SeoAeoFormState[K]) => {
    onChange({ ...value, [k]: v });
  };

  const addHighlight = () => set('aeo_highlights', [...value.aeo_highlights, '']);
  const updateHighlight = (idx: number, text: string) =>
    set('aeo_highlights', value.aeo_highlights.map((h, i) => (i === idx ? text : h)));
  const removeHighlight = (idx: number) =>
    set('aeo_highlights', value.aeo_highlights.filter((_, i) => i !== idx));

  const addFaq = () => set('aeo_faqs', [...value.aeo_faqs, { question: '', answer: '' }]);
  const updateFaq = (idx: number, field: 'question' | 'answer', text: string) =>
    set('aeo_faqs', value.aeo_faqs.map((f, i) => (i === idx ? { ...f, [field]: text } : f)));
  const removeFaq = (idx: number) =>
    set('aeo_faqs', value.aeo_faqs.filter((_, i) => i !== idx));

  return (
    <details open={defaultOpen} className="group rounded-2xl border border-line bg-white">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-semibold">
        <span className="flex items-center gap-2">
          <SparklesIcon className="h-4 w-4 text-brand" aria-hidden="true" />
          SEO &amp; AEO Settings
        </span>
        <ChevronDownIcon className="h-4 w-4 shrink-0 text-muted transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
      </summary>

      <div className="space-y-4 border-t border-line p-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label className="label mb-0">Meta title</label>
              <span className={`text-[11px] ${value.meta_title.length > 60 ? 'text-amber-700' : 'text-muted'}`}>
                {value.meta_title.length}/70 (ideal ≤ 60)
              </span>
            </div>
            <input
              className="input mt-1"
              maxLength={70}
              disabled={disabled}
              value={value.meta_title}
              onChange={(e) => set('meta_title', e.target.value)}
              placeholder="Concise page title for search results"
            />
          </div>

          <div className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2">
              <label className="label mb-0">Meta description</label>
              <span className={`text-[11px] ${value.meta_description.length > 160 ? 'text-amber-700' : 'text-muted'}`}>
                {value.meta_description.length}/165 (ideal ≤ 160)
              </span>
            </div>
            <textarea
              className="input mt-1 min-h-[72px]"
              maxLength={165}
              disabled={disabled}
              value={value.meta_description}
              onChange={(e) => set('meta_description', e.target.value)}
              placeholder="Clear summary shown in search snippets"
            />
          </div>

          <div>
            <label className="label">Meta keywords</label>
            <input
              className="input"
              maxLength={255}
              disabled={disabled}
              value={value.meta_keywords}
              onChange={(e) => set('meta_keywords', e.target.value)}
              placeholder="e-bike, electric bicycle, Sri Lanka"
            />
          </div>

          <div>
            <label className="label">Canonical URL</label>
            <input
              className="input"
              type="url"
              maxLength={500}
              disabled={disabled}
              value={value.canonical_url}
              onChange={(e) => set('canonical_url', e.target.value)}
              placeholder="https://www.arrowventures.lk/..."
            />
          </div>

          <div>
            <label className="label">Open Graph title</label>
            <input
              className="input"
              maxLength={100}
              disabled={disabled}
              value={value.og_title}
              onChange={(e) => set('og_title', e.target.value)}
            />
          </div>

          <div>
            <label className="label">Open Graph image URL</label>
            <input
              className="input"
              type="url"
              maxLength={500}
              disabled={disabled}
              value={value.og_image}
              onChange={(e) => set('og_image', e.target.value)}
              placeholder="https://storage.googleapis.com/..."
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Open Graph description</label>
            <textarea
              className="input min-h-[60px]"
              maxLength={200}
              disabled={disabled}
              value={value.og_description}
              onChange={(e) => set('og_description', e.target.value)}
            />
          </div>

          <label className="flex items-center gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-ink"
              disabled={disabled}
              checked={value.robots_index}
              onChange={(e) => set('robots_index', e.target.checked)}
            />
            <span>Allow search &amp; AI indexing (include in sitemap &amp; /llms.txt)</span>
          </label>
        </div>

        <div className="space-y-4 border-t border-line pt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted">Answer Engine Optimization (AEO)</p>
          <div>
            <label className="label">Direct-answer AEO summary</label>
            <textarea
              className="input min-h-[80px]"
              disabled={disabled}
              value={value.aeo_summary}
              onChange={(e) => set('aeo_summary', e.target.value)}
              placeholder="Concise factual answer extracted by AI assistants (ChatGPT, Perplexity, Google AI Overviews)"
            />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="label mb-0">AEO highlights</label>
              {!disabled && (
                <button type="button" onClick={addHighlight} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" /> Add highlight
                </button>
              )}
            </div>
            {value.aeo_highlights.length === 0 ? (
              <p className="mt-1 text-xs text-muted">No highlights added yet.</p>
            ) : (
              <div className="mt-2 space-y-2">
                {value.aeo_highlights.map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input
                      className="input min-w-0 flex-1"
                      disabled={disabled}
                      value={h}
                      onChange={(e) => updateHighlight(i, e.target.value)}
                      placeholder={`Highlight #${i + 1}`}
                    />
                    {!disabled && (
                      <button
                        type="button"
                        onClick={() => removeHighlight(i)}
                        aria-label={`Remove highlight ${i + 1}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-surface hover:text-sale">
                        <Trash2Icon className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="label mb-0">AEO FAQs (Schema.org FAQPage)</label>
              {!disabled && (
                <button type="button" onClick={addFaq} className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline">
                  <PlusIcon className="h-3.5 w-3.5" aria-hidden="true" /> Add FAQ
                </button>
              )}
            </div>
            {value.aeo_faqs.length === 0 ? (
              <p className="mt-1 text-xs text-muted">No FAQs added yet.</p>
            ) : (
              <div className="mt-2 space-y-3">
                {value.aeo_faqs.map((faq, i) => (
                  <div key={i} className="space-y-2 rounded-xl border border-line bg-surface/50 p-3">
                    <div className="flex items-start gap-2">
                      <input
                        className="input min-w-0 flex-1"
                        disabled={disabled}
                        value={faq.question}
                        onChange={(e) => updateFaq(i, 'question', e.target.value)}
                        placeholder="Question"
                      />
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => removeFaq(i)}
                          aria-label={`Remove FAQ ${i + 1}`}
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-white hover:text-sale">
                          <Trash2Icon className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <textarea
                      className="input min-h-[60px]"
                      disabled={disabled}
                      value={faq.answer}
                      onChange={(e) => updateFaq(i, 'answer', e.target.value)}
                      placeholder="Direct, plain-text answer"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {computedSeo?.json_ld && (
          <details className="rounded-xl border border-line bg-surface/40 p-3">
            <summary className="cursor-pointer text-xs font-semibold text-muted">Preview server-generated JSON-LD</summary>
            <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-ink p-3 text-[11px] leading-relaxed text-white">
              {JSON.stringify(computedSeo.json_ld, null, 2)}
            </pre>
          </details>
        )}
      </div>
    </details>
  );
}
