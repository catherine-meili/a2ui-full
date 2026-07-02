import React from 'react';
import { InfoCircleOutlined } from '@ant-design/icons';
import { useA2uiDataModel, resolveString, type IconName, type IconProps } from 'a2ui-react';
import {
  a2uiAntdIconMap,
  a2uiAntdIconStyleOverrides,
} from './a2uiAntdIconMap';

const ICON_SIZE = 24;

export const A2uiAntdIcon: React.FC<IconProps> = ({ id, name }) => {
  const dataModel = useA2uiDataModel();
  const iconName = (resolveString(name, dataModel) || 'info') as IconName;
  const IconComponent = a2uiAntdIconMap[iconName] ?? InfoCircleOutlined;
  const styleOverride = a2uiAntdIconStyleOverrides[iconName];

  return (
    <span
      id={id}
      aria-hidden="true"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        verticalAlign: 'middle',
        flexShrink: 0,
        lineHeight: 1,
        color: 'inherit',
      }}
    >
      <IconComponent
        style={{
          fontSize: ICON_SIZE,
          ...(styleOverride ?? {}),
        }}
      />
    </span>
  );
};
