import React, { useMemo, useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import { A2UI_PRIMARY_TINT_VAR, A2UI_PRIMARY_VAR } from '../theme';
import type { StringArrayBinding, StringBinding } from './types';
import { resolveString, resolveStringArray } from './utils';

export interface MultipleChoiceOption {
  label: StringBinding;
  value: string;
}

export type MultipleChoiceVariant = 'checkbox' | 'chips';

export interface MultipleChoiceProps {
  id?: string;
  selections: StringArrayBinding;
  options: MultipleChoiceOption[];
  maxAllowedSelections?: number;
  variant?: MultipleChoiceVariant;
  filterable?: boolean;
}

export const MultipleChoice: React.FC<MultipleChoiceProps> = ({
  id,
  selections,
  options,
  maxAllowedSelections,
  variant = 'checkbox',
  filterable = false,
}) => {
  const dataModel = useA2uiDataModel();
  const initialSelections = resolveStringArray(selections, dataModel);
  const [selected, setSelected] = useState<string[]>(initialSelections);
  const [filter, setFilter] = useState('');

  const filteredOptions = useMemo(() => {
    if (!filterable || !filter.trim()) return options;
    const query = filter.trim().toLowerCase();
    return options.filter((option) =>
      resolveString(option.label, dataModel).toLowerCase().includes(query),
    );
  }, [dataModel, filter, filterable, options]);

  const toggleSelection = (value: string) => {
    setSelected((prev) => {
      if (prev.includes(value)) {
        return prev.filter((item) => item !== value);
      }
      if (maxAllowedSelections != null && prev.length >= maxAllowedSelections) {
        return prev;
      }
      return [...prev, value];
    });
  };

  return (
    <div id={id} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {filterable ? (
        <input
          type="search"
          placeholder="Filter options..."
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          style={{
            padding: '8px 12px',
            borderRadius: 6,
            border: '1px solid #d9d9d9',
            fontSize: 14,
          }}
        />
      ) : null}

      <div
        style={{
          display: 'flex',
          flexDirection: variant === 'chips' ? 'row' : 'column',
          flexWrap: variant === 'chips' ? 'wrap' : 'nowrap',
          gap: 8,
        }}
      >
        {filteredOptions.map((option) => {
          const label = resolveString(option.label, dataModel);
          const isSelected = selected.includes(option.value);

          if (variant === 'chips') {
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => toggleSelection(option.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: 16,
                  border: isSelected ? `1px solid ${A2UI_PRIMARY_VAR}` : '1px solid #d9d9d9',
                  backgroundColor: isSelected ? A2UI_PRIMARY_TINT_VAR : '#fff',
                  color: isSelected ? A2UI_PRIMARY_VAR : '#333',
                  cursor: 'pointer',
                }}
              >
                {label}
              </button>
            );
          }

          return (
            <label
              key={option.value}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <input
                type="checkbox"
                checked={isSelected}
                onChange={() => toggleSelection(option.value)}
              />
              <span>{label}</span>
            </label>
          );
        })}
      </div>
    </div>
  );
};
