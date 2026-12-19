import { isValidHex } from '../../utils/format';

interface VariantColorInfoProps {
  variantName?: string | null;
  color?: string | null;
  colorHex?: string | null;
  className?: string;
}

export function VariantColorInfo({ variantName, color, colorHex, className = '' }: VariantColorInfoProps) {
  const cleanColor = color?.trim() || null;
  const cleanHex = isValidHex(colorHex) ? colorHex.trim().toUpperCase() : null;
  const cleanName = variantName?.trim() || null;

  if (!cleanColor && !cleanHex && !cleanName) return null;

  const showNameSeparately =
    cleanName !== null &&
    (!cleanColor || cleanName.toLowerCase() !== cleanColor.toLowerCase());

  return (
    <span className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted ${className}`}>
      {(cleanColor || cleanHex) && (
        <span className="inline-flex items-center gap-1.5">
          {cleanHex && (
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 shrink-0 rounded-full border border-black/20"
              style={{ backgroundColor: cleanHex }}
            />
          )}
          {cleanColor && <span>{cleanColor}</span>}
        </span>
      )}
      {showNameSeparately && <span>{cleanColor || cleanHex ? `· ${cleanName}` : cleanName}</span>}
    </span>
  );
}
