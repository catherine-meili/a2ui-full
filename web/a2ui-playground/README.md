# a2ui-playground

A2UI Playground Web 应用：Mock 预览、JSONL 流式模拟、LLM Agent 对话联调。

## 启动

在仓库根目录：

```bash
pnpm install
pnpm dev
```

访问 http://localhost:3000（API 代理至 http://localhost:8787）。

## 功能

- **Catalog / Atomic Mock**：下拉选择文档整包渲染
- **模拟流**：本地 JSONL 字节流回放 + 组件淡入
- **LLM Agent（token 级真流式）**：自然语言 / 图片生成 A2UI（需根目录 `.env`）；LLM 边生成边推送 `a2ui.message`，组件随生成进度渐进出现
- **点选 @id**：点击预览组件填入对话输入框
- **Store / JSON 调试**：查看 hydrateNodeMap、dataModel、协议 JSON

## 目录

```
src/
  App.tsx                 # 布局与状态编排
  components/             # 预览区、Demo 引导等
  aguiClient.ts           # Agent SSE 客户端
  stream/jsonlChunkPlayer.ts
```

## 构建

```bash
pnpm --filter a2ui-playground build
```
