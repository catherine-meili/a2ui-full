import React, { useState } from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import { A2UI_PRIMARY_VAR } from '../theme';
import type { StringBinding } from './types';
import { resolveString } from './utils';
import { findChildById } from './layoutUtils';

export interface TabItemDefinition {
  title: StringBinding;
  child: string;
}

export interface TabsProps {
  id?: string;
  tabItems: TabItemDefinition[];
  children?: React.ReactNode;
}

export const Tabs: React.FC<TabsProps> = ({ id, tabItems, children }) => {
  const dataModel = useA2uiDataModel();
  const [activeIndex, setActiveIndex] = useState(0);
  const safeIndex = Math.min(activeIndex, Math.max(tabItems.length - 1, 0));
  const activeItem = tabItems[safeIndex];
  const activePanel = activeItem
    ? findChildById(children, activeItem.child)
    : null;

  return (
    <div id={id} style={{ width: '100%' }}>
      <div
        role="tablist"
        style={{
          display: 'flex',
          gap: 4,
          borderBottom: '1px solid #e8e8e8',
          marginBottom: 16,
        }}
      >
        {tabItems.map((item, index) => {
          const isActive = index === safeIndex;
          const title = resolveString(item.title, dataModel) || `Tab ${index + 1}`;

          return (
            <button
              key={item.child}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveIndex(index)}
              style={{
                padding: '10px 16px',
                border: 'none',
                borderBottom: isActive ? `2px solid ${A2UI_PRIMARY_VAR}` : '2px solid transparent',
                background: 'transparent',
                color: isActive ? A2UI_PRIMARY_VAR : '#666',
                fontWeight: isActive ? 600 : 400,
                cursor: 'pointer',
              }}
            >
              {title}
            </button>
          );
        })}
      </div>
      <div role="tabpanel">{activePanel}</div>
    </div>
  );
};
