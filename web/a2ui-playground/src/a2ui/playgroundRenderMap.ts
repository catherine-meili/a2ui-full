import React from 'react';
import { renderMap as baseRenderMap, type IconProps, type RenderMap } from 'a2ui-react';
import { A2uiAntdIcon } from './A2uiAntdIcon';

/** Playground 专用 renderMap：Icon 使用 @ant-design/icons Outlined 风格 */
export const playgroundRenderMap: RenderMap = {
  ...baseRenderMap,
  Icon: (props) =>
    React.createElement(A2uiAntdIcon, props as unknown as IconProps),
};
