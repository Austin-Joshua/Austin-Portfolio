import { useEffect, useRef, useState } from 'react';
import { useOptionalMotionPreference } from '@/context/MotionPreferenceContext';

export interface BlurPlaceholderImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: 'lazy' | 'eager';
  decoding?: 'async' | 'sync' | 'auto';
  accentColor?: string;
  onError?: () => void;
}

function buildBlurSvgPlaceholder(accentHex = '#38BDF8'): string {
  const safeAccent = /^#[0-9a-f]{3,8}$/i.test(accentHex) ? accentHex : '#38BDF8';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 10"><defs><radialGradient id="g" cx="50%" cy="45%" r="70%"><stop offset="0%" stop-color="${safeAccent}" stop-opacity="0.28"/><stop offset="100%" stop-color="#070a11" stop-opacity="1"/></radialGradient></defs><rect width="16" height="10" fill="#070a11"/><rect width="16" height="10" fill="url(#g)"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/**
 * Progressive blurred placeholder image preventing loading flashes while preserving
 * exact container aspect ratio and reducing motion cleanly under user preference.
 */
export function BlurPlaceholderImage({
  src,
  alt,
  width,
  height,
  className = '',
  loading = 'lazy',
  decoding = 'async',
  accentColor = '#38BDF8',
  onError,
}: BlurPlaceholderImageProps) {
  const { prefersReducedMotion } = useOptionalMotionPreference();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      setLoadedSrc(src);
    }
  }, [src]);

  const isLoaded = loadedSrc === src;
  const placeholderBg = buildBlurSvgPlaceholder(accentColor);

  return (
    <div
      data-testid="blur-placeholder-wrapper"
      data-loaded={isLoaded ? 'true' : 'false'}
      className="relative overflow-hidden bg-[var(--surface-card)]"
      style={{
        backgroundImage: placeholderBg,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoadedSrc(src)}
        onError={onError}
        className={[
          className,
          prefersReducedMotion
            ? 'opacity-100 transition-none'
            : `transition-[opacity,filter,transform] duration-300 ease-out ${
                isLoaded
                  ? 'opacity-100 blur-0 scale-100'
                  : 'opacity-0 blur-[8px] scale-[1.015]'
              }`,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    </div>
  );
}
