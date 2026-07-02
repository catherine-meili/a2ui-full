import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { BooleanBinding, StringBinding } from './types';
import { resolveBoolean, resolveString } from './utils';

export interface CheckBoxProps {
  id?: string;
  label: StringBinding;
  value: BooleanBinding;
}

export const CheckBox: React.FC<CheckBoxProps> = ({ id, label, value }) => {
  const dataModel = useA2uiDataModel();
  const labelText = resolveString(label, dataModel);
  const initialChecked = resolveBoolean(value, dataModel);
  const [checked, setChecked] = useState(initialChecked);

  return (
    <label
      id={id}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        cursor: 'pointer',
        fontSize: 14,
        color: '#333',
      }}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => setChecked(event.target.checked)}
        style={{ width: 16, height: 16 }}
      />
      <span>{labelText}</span>
    </label>
  );
};
