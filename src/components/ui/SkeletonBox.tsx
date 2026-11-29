export interface SkeletonBoxProps {
  className?: string;
  label?: string;
}

/**
 * Dimension-matched dark OKLCH loading placeholder preventing layout shifts.
 * Respects prefers-reduced-motion automatically via CSS shimmer fallback.
 */
export function SkeletonBox({
  className = '',
  label = 'Loading content',
}: SkeletonBoxProps) {
  return (
    <div
      role="status"
      aria-label={label}
      data-testid="skeleton-loader"
      className={[
        'skeleton-shimmer nested-surface border border-[var(--border-subtle)] bg-[var(--surface-card)]/70',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
