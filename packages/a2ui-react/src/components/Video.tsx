import React from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { StringBinding } from './types';
import { resolveString } from './utils';

export interface VideoProps {
  id?: string;
  url: StringBinding;
}

export const Video: React.FC<VideoProps> = ({ id, url }) => {
  const dataModel = useA2uiDataModel();
  const src = resolveString(url, dataModel);

  return (
    <video
      id={id}
      src={src || undefined}
      controls
      style={{
        display: 'block',
        width: '100%',
        maxWidth: 640,
        borderRadius: 8,
        backgroundColor: '#000',
      }}
    />
  );
};
