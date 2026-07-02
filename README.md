# A2UI Playground

[![CI](https://github.com/catherine-meili/a2ui-full/actions/workflows/ci.yml/badge.svg)](https://github.com/catherine-meili/a2ui-full/actions/workflows/ci.yml)

基于 [A2UI v0.8](https://github.com/google/A2UI) 协议的 Agent 流式 UI 渲染与调试平台。支持 JSONL 增量解析、组件树构建、React 渲染，以及 Mock / LLM 双通道 Agent 联调。

**LLM 为 token 级真流式**：调用 `chat/completions` 时开启 `stream: true`，边接收 token 边增量解析 JSONL，每凑齐一条协议消息就立即推送并渲染——组件随 LLM 生成进度逐个出现，而非等整包 JSON 生成完再一次性渲染。

## Quick Start

### 环境要求

- Node.js 20+
- pnpm 9+

### 安装与启动

```bash
pnpm install
cp .env.example .env   # 可选：配置 LLM（见下方）
pnpm dev
```

| 服务 | 地址 | 说明 |
|------|------|------|
| Playground | http://localhost:3000 | Web 预览与对话 |
| API Server | http://localhost:8787 | Agent / LLM / SSE |

`pnpm dev` 会并行启动 `a2ui-core`、`a2ui-react`、`a2ui-playground`、`a2ui-playground-server`。

### LLM 配置（可选）

在仓库根目录 `.env` 中设置：

```env
OPENAI_API_KEY=your_key
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o-mini
A2UI_AGENT=llm

# 可选：LLM 流式开关（默认 true = token 级真流式）
# 若你的网关不支持 stream，设为 false 回退到「整包生成 + JSONL 分片回放」
A2UI_LLM_STREAM=true
```

未配置时仍可使用 **Mock 文档** 与 **本地 JSONL 流式模拟**，无需 LLM。

> 真流式模式下会自动**关闭 `response_format: json_schema`**（多数网关不支持 stream + json_schema 组合），改由系统 Prompt 约束 JSONL 输出 + 服务端逐条规范化保证结构正确。

### 常用命令

```bash
pnpm dev          # 开发（core + react + web + server）
pnpm build        # 构建所有包
pnpm typecheck    # TypeScript 检查
pnpm test         # 运行 core / react / server 单测
pnpm dev:web      # 仅 Web
pnpm dev:server   # 仅 Server
```

## Demo 演示路径（面试 / 验收）

1. **整包渲染**：下拉选择 `Agent Callback（商品列表）` → 预览区立即展示双商品卡片（含 Image path 绑定）
2. **流式模拟**：选择任意 Catalog Mock → 点击「模拟流」→ 本地 JSONL 按 chunk 回放，组件逐个出现 + 淡入
3. **LLM 真流式**（需 `.env`）：Stream 选 `LLM Agent` → 输入「生成一个商品列表 UI」→ **LLM 边生成边推送 `a2ui.message`，左侧组件随生成进度渐进出现**（不再空白等整包）

## 项目架构

```text
packages/
  a2ui-core/      # 协议解析、Store、TreeBuilder、JsonStreamBuffer
  a2ui-react/     # React 组件库 + Renderer

web/
  a2ui-playground/    # Playground Web 应用

server/
  a2ui-playground-server/   # Agent SSE / LLM API
```

### 数据流

**LLM 真流式（默认）**：

```text
LLM chat/completions（stream: true）
  → 逐 token content delta
  → A2uiJsonlStreamParser（增量拼行 + 每行凑齐即产出）
  → 服务端逐条规范化（补 surfaceId / Button 子节点）
  → SSE CUSTOM(a2ui.message)  ← 与 LLM 生成同步推送
  → 客户端 parseMessage
  → Store → TreeBuilder → renderComponentTree（React + StreamFade 淡入）
```

**Mock / 本地回放**：

```text
Mock JSONL / 完整文档
  → JsonStreamBuffer（按行/字节拼包）
  → Parser（parseMessage）
  → Store（hydrateNodeMap + dataModelMap）
  → TreeBuilder（explicitList → 嵌套树）
  → renderComponentTree（React）
  → Playground 预览
```

## Packages

### `a2ui-core`

- `parser`：解析 `beginRendering` / `surfaceUpdate` / `dataModelUpdate` 等消息
- `store`：Zustand vanilla 状态（Surface、HydrateNode、DataModel）
- `treeBuilder`：扁平节点 → 嵌套 `ComponentTree`
- `buffer`：JSONL / Document 流式缓冲

### `a2ui-react`

- 20+ A2UI 标准 / 扩展组件（Column、Button、Modal、StatusBadge 等）
- `renderComponentTree`：递归渲染 + StreamFade 流式淡入
- `beginRendering.styles.primaryColor` → CSS 变量 `--a2ui-primary-color`

## Web & Server

- **Playground**：Mock 选择、流式模拟、LLM 对话、Store/JSON 调试、组件 Pick 模式
- **Server**：详见 [server/a2ui-playground-server/README.md](server/a2ui-playground-server/README.md)

## 协议参考目录

以下目录为 A2UI 协议规范与 eval 参考，**不在 pnpm workspace 内**，不参与 `pnpm dev` 构建：

- `v0_8/` — 当前 Playground 实现的 v0.8 JSON Schema 与 catalog
- `specification0.9/` — v0.9 规范参考

架构图详见 [docs/architecture.md](docs/architecture.md)。

## 测试

```bash
pnpm test                              # 全部
pnpm --filter a2ui-core test           # Parser / Buffer / TreeBuilder 等
pnpm --filter a2ui-react test
pnpm --filter a2ui-playground-server test
```

CI 在 push / PR 时自动运行 `typecheck` + `test`。
