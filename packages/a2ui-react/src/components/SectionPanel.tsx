import React from 'react';
import { useA2uiDataModel } from '../context/DataModelContext';
import {
  A2UI_PRIMARY_DARK_VAR,
  A2UI_PRIMARY_VAR,
} from '../theme';
import type { StringBinding } from './types';
import { findChildById } from './layoutUtils';
import { resolveString } from './utils';

export type SectionPanelAccent = 'primary' | 'success' | 'neutral';

export interface SectionPanelProps {
  id?: string;
  /** 区块标题，可选 */
  title?: StringBinding;
  /** 左边框强调色 */
  accent?: SectionPanelAccent;
  /** 唯一子树根组件 id（可嵌套 Column / Row / SectionPanel 等） */
  child: string;
  children?: React.ReactNode;
}

const accentStyles: Record<
  SectionPanelAccent,
  { borderColor: string; headerColor: string }
> = {
  primary: { borderColor: A2UI_PRIMARY_VAR, headerColor: A2UI_PRIMARY_DARK_VAR },
  success: { borderColor: '#52c41a', headerColor: '#389e0d' },
  neutral: { borderColor: '#d9d9d9', headerColor: '#595959' },
};

/** Playground 扩展：带标题的嵌套容器，通过 child 引用子树以支持多层 SectionPanel */
export const SectionPanel: React.FC<SectionPanelProps> = ({
  id,
  title,
  accent = 'primary',
  child,
  children,
}) => {
  const dataModel = useA2uiDataModel();
  const titleText = resolveString(title, dataModel);
  const colors = accentStyles[accent] ?? accentStyles.primary;
  const content = findChildById(children, child);

  return (
    <section
      id={id}
      style={{
        border: '1px solid #f0f0f0',
        borderLeft: `4px solid ${colors.borderColor}`,
        borderRadius: 8,
        backgroundColor: '#fafafa',
        overflow: 'hidden',
      }}
    >
      {titleText ? (
        <header
          style={{
            padding: '10px 14px',
            borderBottom: '1px solid #f0f0f0',
            fontSize: 14,
            fontWeight: 600,
            color: colors.headerColor,
            backgroundColor: '#fff',
          }}
        >
          {titleText}
        </header>
      ) : null}
      <div style={{ padding: 14 }}>{content}</div>
    </section>
  );
};
