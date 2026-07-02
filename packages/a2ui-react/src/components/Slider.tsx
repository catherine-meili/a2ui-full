import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import type { NumberBinding } from './types';
import { resolveNumber } from './utils';

export interface SliderProps {
  id?: string;
  value: NumberBinding;
  minValue?: number;
  maxValue?: number;
}

export const Slider: React.FC<SliderProps> = ({
  id,
  value,
  minValue = 0,
  maxValue = 100,
}) => {
  const dataModel = useA2uiDataModel();
  const initialValue = resolveNumber(value, dataModel);
  const [currentValue, setCurrentValue] = useState(initialValue);

  return (
    <div id={id} style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
      <input
        type="range"
        min={minValue}
        max={maxValue}
        value={currentValue}
        onChange={(event) => setCurrentValue(Number(event.target.value))}
        style={{ flex: 1 }}
      />
      <span style={{ minWidth: 40, fontSize: 14, color: '#666' }}>{currentValue}</span>
    </div>
  );
};
