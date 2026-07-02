# A2UI Playground 架构

```mermaid
flowchart TB
  subgraph sources [数据来源]
    Mock[Catalog Mock JSON]
    Stream[JSONL 字节流]
    Agent[SSE Agent / LLM]
  end

  subgraph core [a2ui-core]
    Buffer[JsonStreamBuffer]
    Parser[A2UIParser]
    Store[Zustand Store]
    TreeBuilder[TreeBuilder]
  end

  subgraph react [a2ui-react]
    Renderer[renderComponentTree]
    Components[Column Button Text ...]
  end

  subgraph ui [Playground]
    Preview[预览区]
    Chat[对话面板]
  end

  Mock --> Parser
  Stream --> Buffer --> Parser
  Agent --> Buffer
  Parser --> Store
  Store --> TreeBuilder
  TreeBuilder --> Renderer
  Renderer --> Components
  Components --> Preview
  Chat --> Agent
```

## 消息流

1. `beginRendering` — 创建 Surface，设置 `primaryColor`
2. `dataModelUpdate` — 写入 DataModel，刷新绑定节点 `_vnode`
3. `surfaceUpdate` — 增量合并组件，重建 `ComponentTree`
4. `renderTree` / `setComponentTree` — React 渲染

## 流式策略

- **jsonl 模式**：任意 chunk 边界，凑齐 `\n` 后 parse 一行
- **document 模式**：整包 JSON 凑齐后 `documentToMessages`

## Agent 模式

| 模式 | 说明 |
|------|------|
| create | 无现有 UI 或用户要求新页面 |
| refine | 在现有 `currentA2uiDocument` 上微调 |

逻辑见 `packages/a2ui-core/src/agent/chatMode.ts`。
