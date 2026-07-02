import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { StringBinding } from './types';
import { resolveString } from './utils';

export interface DateTimeInputProps {
  id?: string;
  value: StringBinding;
  enableDate?: boolean;
  enableTime?: boolean;
}

export const DateTimeInput: React.FC<DateTimeInputProps> = ({
  id,
  value,
  enableDate = true,
  enableTime = false,
}) => {
  const dataModel = useA2uiDataModel();
  const initialValue = resolveString(value, dataModel);
  const [currentValue, setCurrentValue] = useState(initialValue);

  const inputType =
    enableDate && enableTime
      ? 'datetime-local'
      : enableTime
        ? 'time'
        : 'date';

  return (
    <input
      id={id}
      type={inputType}
      value={currentValue}
      onChange={(event) => setCurrentValue(event.target.value)}
      style={{
        padding: '8px 12px',
        borderRadius: 6,
        border: '1px solid #d9d9d9',
        fontSize: 14,
      }}
    />
  );
};
