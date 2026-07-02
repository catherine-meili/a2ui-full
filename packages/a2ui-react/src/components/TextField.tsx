import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { StringBinding } from './types';
import { resolveString } from './utils';

export type TextFieldType =
  | 'date'
  | 'longText'
  | 'number'
  | 'shortText'
  | 'obscured';

export interface TextFieldProps {
  id?: string;
  label: StringBinding;
  text?: StringBinding;
  textFieldType?: TextFieldType;
  validationRegexp?: string;
}

function toInputType(textFieldType: TextFieldType): string {
  switch (textFieldType) {
    case 'date':
      return 'date';
    case 'number':
      return 'number';
    case 'obscured':
      return 'password';
    default:
      return 'text';
  }
}

export const TextField: React.FC<TextFieldProps> = ({
  id,
  label,
  text,
  textFieldType = 'shortText',
  validationRegexp,
}) => {
  const dataModel = useA2uiDataModel();
  const labelText = resolveString(label, dataModel);
  const initialValue = resolveString(text, dataModel);
  const [value, setValue] = useState(initialValue);
  const [error, setError] = useState<string | null>(null);
  const isLongText = textFieldType === 'longText';

  const handleChange = (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const nextValue = event.target.value;
    setValue(nextValue);

    if (validationRegexp) {
      try {
        const valid = new RegExp(validationRegexp).test(nextValue);
        setError(valid ? null : 'Invalid format');
      } catch {
        setError(null);
      }
    }
  };

  const fieldId = id ?? `textfield-${labelText}`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
      <label htmlFor={fieldId} style={{ fontSize: 14, fontWeight: 500, color: '#333' }}>
        {labelText}
      </label>
      {isLongText ? (
        <textarea
          id={fieldId}
          value={value}
          onChange={handleChange}
          rows={4}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: `1px solid ${error ? '#ff4d4f' : '#d9d9d9'}`,
            fontSize: 14,
            resize: 'vertical',
          }}
        />
      ) : (
        <input
          id={fieldId}
          type={toInputType(textFieldType)}
          value={value}
          onChange={handleChange}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: `1px solid ${error ? '#ff4d4f' : '#d9d9d9'}`,
            fontSize: 14,
          }}
        />
      )}
      {error ? (
        <span style={{ fontSize: 12, color: '#ff4d4f' }}>{error}</span>
      ) : null}
    </div>
  );
};
