import { useEffect, useMemo, useState } from 'react';
import { ChevronDownIcon, ChevronUpIcon } from 'lucide-react';
import { specIcon } from '../../utils/productHighlights';
import { SpecIcon } from './SpecIcon';
import type { Specification } from '../../types/api';

interface ProductSpecificationsProps {
  specs: Specification[];
  productId: number;
}

const SINGLE_GROUP_INITIAL = 4;
const MULTI_GROUP_INITIAL_GROUPS = 2;
const MULTI_GROUP_PER_CARD = 3;

export function ProductSpecifications({ specs, productId }: ProductSpecificationsProps) {
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    setExpanded(false);
  }, [productId]);

  const sortedSpecs = useMemo(
    () => [...specs].sort((a, b) => a.display_order - b.display_order),
    [specs]
  );

  const specGroups = useMemo(() => {
    const groups = new Map<string, Specification[]>();
    sortedSpecs.forEach((s) => {
      const groupName = s.group?.trim() || 'General';
      groups.set(groupName, [...(groups.get(groupName) ?? []), s]);
    });
    return Array.from(groups.entries());
  }, [sortedSpecs]);

  if (specGroups.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface/40 px-5 py-10 text-center text-sm text-muted">
        No technical specifications are listed for this product yet.
      </div>
    );
  }

  const isSingleGroup = specGroups.length === 1;

  const hiddenCount = isSingleGroup
    ? Math.max(0, specGroups[0][1].length - SINGLE_GROUP_INITIAL)
    : (() => {
        const shownCount = specGroups
          .slice(0, MULTI_GROUP_INITIAL_GROUPS)
          .reduce((sum, [, list]) => sum + Math.min(list.length, MULTI_GROUP_PER_CARD), 0);
        return Math.max(0, sortedSpecs.length - shownCount);
      })();

  const toggleButton = hiddenCount > 0 && (
    <div className="mt-6 flex justify-center sm:justify-start">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="btn-outline !px-5 !py-2.5 !text-sm">
        {expanded ? (
          <>
            See less <ChevronUpIcon className="h-4 w-4" aria-hidden="true" />
          </>
        ) : (
          <>
            See more ({hiddenCount} more) <ChevronDownIcon className="h-4 w-4" aria-hidden="true" />
          </>
        )}
      </button>
    </div>
  );

  if (isSingleGroup) {
    const [groupName, list] = specGroups[0];
    const visibleList = expanded ? list : list.slice(0, SINGLE_GROUP_INITIAL);

    return (
      <div>
        <div className="min-w-0 rounded-2xl border border-line bg-surface/40 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold break-words">{groupName}</h3>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-muted ring-1 ring-line">
              {!expanded && list.length > visibleList.length
                ? `${visibleList.length} of ${list.length}`
                : list.length}
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-1 gap-x-8 divide-y divide-line border-t border-line text-sm md:grid-cols-2 md:divide-y-0">
            {visibleList.map((s) => (
              <div
                key={s.id}
                className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-start sm:gap-4 md:border-b md:border-line">
                <dt className="flex min-w-0 items-start gap-2 text-muted">
                  <SpecIcon icon={specIcon(s.key)} className="mt-0.5 h-4 w-4 shrink-0 text-ink/70" />
                  <span className="min-w-0 break-words">{s.key}</span>
                </dt>
                <dd className="min-w-0 break-words pl-6 font-medium text-ink sm:pl-0 sm:text-right">
                  {s.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
        {toggleButton}
      </div>
    );
  }

  const visibleGroups = expanded
    ? specGroups.map(([name, list]) => ({ name, list, total: list.length }))
    : specGroups.slice(0, MULTI_GROUP_INITIAL_GROUPS).map(([name, list]) => ({
        name,
        list: list.slice(0, MULTI_GROUP_PER_CARD),
        total: list.length
      }));

  return (
    <div>
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {visibleGroups.map(({ name, list, total }) => (
          <div key={name} className="min-w-0 rounded-2xl border border-line bg-surface/40 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold break-words">{name}</h3>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-muted ring-1 ring-line">
                {!expanded && total > list.length ? `${list.length} of ${total}` : total}
              </span>
            </div>
            <dl className="mt-3 divide-y divide-line border-t border-line text-sm">
              {list.map((s) => (
                <div
                  key={s.id}
                  className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] sm:items-start sm:gap-4">
                  <dt className="flex min-w-0 items-start gap-2 text-muted">
                    <SpecIcon icon={specIcon(s.key)} className="mt-0.5 h-4 w-4 shrink-0 text-ink/70" />
                    <span className="min-w-0 break-words">{s.key}</span>
                  </dt>
                  <dd className="min-w-0 break-words pl-6 font-medium text-ink sm:pl-0 sm:text-right">
                    {s.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
      {toggleButton}
    </div>
  );
}
