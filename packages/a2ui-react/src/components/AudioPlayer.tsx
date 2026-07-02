import React from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { StringBinding } from './types';
import { resolveString } from './utils';

export interface AudioPlayerProps {
  id?: string;
  url: StringBinding;
  description?: StringBinding;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  id,
  url,
  description,
}) => {
  const dataModel = useA2uiDataModel();
  const src = resolveString(url, dataModel);
  const label = resolveString(description, dataModel);

  return (
    <div
      id={id}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: 12,
        borderRadius: 8,
        border: '1px solid #e8e8e8',
        backgroundColor: '#fafafa',
      }}
    >
      {label ? (
        <span style={{ fontSize: 14, fontWeight: 500, color: '#333' }}>{label}</span>
      ) : null}
      <audio src={src || undefined} controls style={{ width: '100%' }} />
    </div>
  );
};
