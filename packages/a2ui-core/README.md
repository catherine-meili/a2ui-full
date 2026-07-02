# a2ui-core

A2UI v0.8 协议解析与状态管理 SDK（无 React 依赖）。

## 安装

```bash
pnpm add a2ui-core
```

## 快速用法

```typescript
import { init, a2uiParser, documentToMessages } from 'a2ui-core';
import type { RenderMap } from 'a2ui-core';

const renderMap: RenderMap = {
  Text: (props) => ({ type: 'Text', props }),
};

init({
  renderMap,
  renderTree: (tree) => console.log('tree updated', tree),
});

for (const message of documentToMessages(mockDocument)) {
  a2uiParser.parseMessage(message);
}

const tree = a2uiParser.getComponentTree();
const dataModel = a2uiParser.getDataModel();
```

## 流式 JSONL

```typescript
a2uiParser.resetStreamBuffer('jsonl');
const { results } = a2uiParser.parseMessage(chunk, { bufferMode: 'jsonl' });
```

## 模块

| 模块 | 说明 |
|------|------|
| `parser` | 解析 A2UI 消息，维护 Store |
| `treeBuilder` | `explicitList` → 嵌套 `ComponentTree` |
| `buffer` | JSONL / Document 流式缓冲 |
| `dataModel` | path 绑定解析 |
| `agent/chatMode` | Agent create/refine 模式判定 |

## 测试

```bash
pnpm test
```
