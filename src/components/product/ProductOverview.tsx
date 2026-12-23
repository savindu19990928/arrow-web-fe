import { ArrowRightIcon, CircleCheckIcon } from 'lucide-react';
import { buildFeatureLines, specIcon } from '../../utils/productHighlights';
import { SpecIcon } from './SpecIcon';
import type { ProductDetail } from '../../types/api';

interface ProductOverviewProps {
  product: ProductDetail;
  onExplore: () => void;
  onViewSpecs?: () => void;
}

const OVERVIEW_SPEC_LIMIT = 6;

export function ProductOverview({ product, onExplore, onViewSpecs }: ProductOverviewProps) {
  const specs = [...product.specifications].sort((a, b) => a.display_order - b.display_order);
  const previewSpecs = specs.slice(0, OVERVIEW_SPEC_LIMIT);
  const features = buildFeatureLines(specs);
  const isCycle = product.category.slug === 'electric-bicycles';
  const aeoSummary = product.aeo_summary ?? product.seo?.aeo?.summary ?? '';
  const aeoHighlights = product.aeo_highlights ?? product.seo?.aeo?.highlights ?? [];

  return (
    <div
      className={
        specs.length > 0
          ? 'grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-start'
          : 'max-w-3xl'
      }>
      <div className="min-w-0">
        <h2 className="headline text-2xl sm:text-3xl md:text-4xl">
          {isCycle ? 'Power Meets Performance' : "Why You'll Love It"}
        </h2>
        {aeoSummary && (
          <p className="mt-4 rounded-xl border border-line bg-surface/60 p-4 text-sm font-medium leading-relaxed text-ink">
            {aeoSummary}
          </p>
        )}
        <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-ink-700">
          {product.description}
        </p>
        {aeoHighlights.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {aeoHighlights.map((item, i) => (
              <li key={i} className="flex items-start gap-2.5 text-sm text-ink-700">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden="true" />
                <span className="min-w-0 break-words">{item}</span>
              </li>
            ))}
          </ul>
        )}
        {features.length > 0 && (
          <ul className="mt-5 space-y-2">
            {features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-sm">
                <CircleCheckIcon className="mt-0.5 h-[18px] w-[18px] shrink-0 fill-ink text-white" aria-hidden="true" />
                <span className="min-w-0 break-words">{f}</span>
              </li>
            ))}
          </ul>
        )}
        <button type="button" onClick={onExplore} className="btn-primary mt-6 !px-5 !py-2.5 !text-[13px]">
          Explore More Features <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {specs.length > 0 && (
        <div className="min-w-0 rounded-2xl border border-line bg-surface/60 p-5 sm:p-6">
          <h3 className="font-display text-xl font-semibold">Technical Specifications</h3>
          <dl className="mt-4 divide-y divide-line border-t border-line text-sm">
            {previewSpecs.map((s) => (
              <div
                key={s.id}
                className="grid grid-cols-1 gap-1 py-2.5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-start sm:gap-3">
                <dt className="flex min-w-0 items-start gap-2 text-muted">
                  <SpecIcon icon={specIcon(s.key)} className="mt-0.5 h-[18px] w-[18px] shrink-0 text-ink/70" />
                  <span className="min-w-0 break-words">{s.key}</span>
                </dt>
                <dd className="min-w-0 break-words pl-6 font-medium text-ink sm:pl-0 sm:text-right">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
          {onViewSpecs && (
            <button
              type="button"
              onClick={onViewSpecs}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline">
              {specs.length > OVERVIEW_SPEC_LIMIT
                ? `See all ${specs.length} specifications`
                : 'View all specifications'}
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}