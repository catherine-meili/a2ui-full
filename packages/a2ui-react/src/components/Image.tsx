import React, { useEffect, useState } from 'react';
import type { StringBinding } from './types';
import { resolveString } from './utils';
import { useA2uiDataModel } from '../context/DataModelContext';

export type ImageFit = 'contain' | 'cover' | 'fill' | 'none' | 'scale-down';

export type ImageUsageHint =
  | 'icon'
  | 'avatar'
  | 'smallFeature'
  | 'mediumFeature'
  | 'largeFeature'
  | 'header';

export interface ImageProps {
  id?: string;
  url: StringBinding;
  fit?: ImageFit;
  usageHint?: ImageUsageHint;
}

const PLACEHOLDER_BG = '#e8e8e8';

const usageHintStyles: Record<ImageUsageHint, React.CSSProperties> = {
  icon: { width: 24, height: 24, borderRadius: 4 },
  avatar: { width: 48, height: 48, borderRadius: '50%' },
  smallFeature: { width: 120, height: 80, borderRadius: 8 },
  mediumFeature: { width: 240, height: 160, borderRadius: 8 },
  largeFeature: { width: 360, height: 240, borderRadius: 8 },
  header: { width: '100%', height: 200, borderRadius: 0 },
};

export const Image: React.FC<ImageProps> = ({
  id,
  url,
  fit = 'cover',
  usageHint = 'mediumFeature',
}) => {
  const dataModel = useA2uiDataModel();
  const src = resolveString(url, dataModel).trim();
  const [loadFailed, setLoadFailed] = useState(false);
  const hintStyle = usageHintStyles[usageHint] ?? usageHintStyles.mediumFeature;

  useEffect(() => {
    setLoadFailed(false);
  }, [src]);

  const boxStyle: React.CSSProperties = {
    display: 'block',
    objectFit: fit,
    backgroundColor: PLACEHOLDER_BG,
    ...hintStyle,
  };

  if (!src || loadFailed) {
    return (
      <div
        id={id}
        role="img"
        aria-hidden="true"
        style={boxStyle}
      />
    );
  }

  return (
    <img
      id={id}
      src={src}
      alt={usageHint ? `Image (${usageHint})` : 'A2UI image'}
      onError={() => setLoadFailed(true)}
      style={boxStyle}
    />
  );
};
