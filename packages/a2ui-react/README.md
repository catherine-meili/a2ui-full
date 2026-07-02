# a2ui-react

基于 React 的 A2UI 渲染层，配合 `a2ui-core` 使用。

## 安装

```bash
pnpm add a2ui-react a2ui-core react
```

## 快速用法

### 声明式 `A2uiSurface`

```tsx
import { A2uiSurface, renderMap } from 'a2ui-react';
import mockDocument from './mock.json';

export function Demo() {
  return <A2uiSurface renderMap={renderMap} document={mockDocument} />;
}
```

### 命令式渲染

```tsx
import { renderComponentTree, renderMap } from 'a2ui-react';
import { a2uiParser } from 'a2ui-core';

const tree = a2uiParser.getComponentTree();
const element = tree
  ? renderComponentTree(tree, { dataModel: a2uiParser.getDataModel() })
  : null;
```

## 主题

在 `beginRendering.styles.primaryColor` 中设置主色，预览容器会注入 `--a2ui-primary-color`，Button / Tabs 等组件自动跟随。

## 导出

- `renderMap` + 20+ 组件
- `renderComponentTree`
- `A2uiSurface`
- `dispatchA2uiAction` / `createDefaultActionListener`
- `surfaceStylesToCss`
