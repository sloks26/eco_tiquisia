import React from 'react';
import { getWebpUploadUrl } from '../../utils';

interface OptimizedPictureProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  loading?: 'eager' | 'lazy';
  fetchPriority?: 'high' | 'low' | 'auto';
  imgStyle?: React.CSSProperties;
  pictureStyle?: React.CSSProperties;
  onError?: React.ReactEventHandler<HTMLImageElement>;
}

const DEFAULT_PICTURE_STYLE: React.CSSProperties = {
  display: 'block',
  width: '100%',
  height: '100%',
};

export const OptimizedPicture: React.FC<OptimizedPictureProps> = ({
  src,
  alt,
  width,
  height,
  className,
  loading = 'lazy',
  fetchPriority,
  imgStyle,
  pictureStyle,
  onError,
}) => {
  const webpSrc = getWebpUploadUrl(src);

  return (
    <picture
      style={pictureStyle ? { ...DEFAULT_PICTURE_STYLE, ...pictureStyle } : DEFAULT_PICTURE_STYLE}
    >
      {webpSrc && <source srcSet={webpSrc} type="image/webp" />}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        className={className}
        loading={loading}
        decoding="async"
        fetchPriority={fetchPriority}
        style={imgStyle}
        onError={onError}
      />
    </picture>
  );
};
