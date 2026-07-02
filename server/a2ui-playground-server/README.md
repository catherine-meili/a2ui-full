# a2ui-playground-server

**A2UI Server**：接收用户输入，由 **LLM Agent**（真流式）或 **Mock Agent** 生成 A2UI 协议，经 **AG-UI** 事件流 + **SSE** 推送给客户端。

## 协议栈

**LLM Agent（token 级真流式，`POST /api/agent` 无 mockId 时）**：

```
用户输入 → LLM chat/completions(stream:true)
        → 逐 token → A2uiJsonlStreamParser 增量拼行
        → 每凑齐一条消息即规范化 → AG-UI CUSTOM(a2ui.message) → SSE（与生成同步）
```

**Mock Agent**：

```
用户输入 → Mock Agent → A2UI messages → 包装为 AG-UI CUSTOM(a2ui.message / a2ui.json.chunk) → SSE
```

详见 [docs/ag-ui-a2ui-mapping.md](./docs/ag-ui-a2ui-mapping.md)。

## 启动

```bash
pnpm dev:server
# 默认 http://0.0.0.0:8787
```

| 环境变量 | 说明 |
|----------|------|
| `PORT` | 端口，默认 `8787` |
| `A2UI_AGENT` | `mock`（默认）或 `llm` |
| `OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` | LLM Agent 配置（OpenAI 兼容；兼容 `DASHSCOPE_*`） |
| `A2UI_LLM_STREAM` | `true`（默认）= token 级真流式；`false` = 整包生成后 JSONL 分片回放（网关不支持 stream 时使用） |
| `A2UI_STREAM_DELAY_MS` | 回放/Mock 模式下每片 JSONL 间隔（默认 `24`）；真流式模式不使用 |

## 核心 API

### `POST /api/agent`（Agent 对话 · SSE）

`text/event-stream`。行为取决于是否携带 `mockId`：

- **无 `mockId`（LLM Agent）**：调用 LLM 真流式生成，边生成边推送 `CUSTOM`/`a2ui.message`（每条一个已规范化的 A2UI 协议消息）。`A2UI_LLM_STREAM=false` 时回退为整包生成后 `a2ui.json.chunk` 分片回放。
- **有 `mockId`（Mock）**：从对应 mock 文档生成 JSONL，以 `CUSTOM`/`a2ui.json.chunk` 分片推送。

```bash
curl -N -X POST 'http://localhost:8787/api/agent' \
  -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{"threadId":"t1","runId":"r1","messages":[{"role":"user","content":"你好"}]}'
```

Playground 首页左侧对话区发送消息即可触发（工具栏可选流式来源）。

### `POST /api/v1/agent/run`（推荐，AG-UI）

**Body** — `RunAgentInput`:

```json
{
  "threadId": "t1",
  "runId": "r1",
  "messages": [{ "role": "user", "content": "购物车" }],
  "forwardedProps": { "mockId": "shopping-cart" }
}
```

**Response** — `text/event-stream`，AG-UI 事件序列（`RUN_STARTED` → `CUSTOM`/`a2ui.message` × N → `RUN_FINISHED`）。

### `POST /api/v1/generate`（简写）

```json
{ "input": "购物车", "mockId": "shopping-cart" }
```

内部转换为 `RunAgentInput`，同样走 AG-UI SSE。

### `POST /api/v1/events`

A2UI `userAction`。默认 JSON 确认；`?stream=true` 时再推一轮 AG-UI SSE。

### `GET /api/v1/mocks` / `GET /health`

Mock 列表与健康检查。

## Query：`sse` 控制传输方式

| `sse` | 响应 |
|-------|------|
| `true` / `1`（**默认**） | `text/event-stream`，AG-UI 事件逐条推送 |
| `false` / `0` | `application/json`，一次性返回 `{ events: [...] }` |

也可用 `format=sse` / `format=json`（与 `sse` 等价）。  
`POST /api/v1/events` 仍可用 `stream=true`，或与 `sse=true` 相同。

```bash
# JSON 模式（不流式）
curl -X POST 'http://localhost:8787/api/v1/agent/run?sse=false' \
  -H 'Content-Type: application/json' \
  -d '{"threadId":"t1","runId":"r1","messages":[{"role":"user","content":"x"}],"forwardedProps":{"mockId":"local-update-button"}}'
```

## 示例

```bash
curl -N -X POST http://localhost:8787/api/v1/agent/run \
  -H 'Content-Type: application/json' \
  -H 'Accept: text/event-stream' \
  -d '{
    "threadId": "demo",
    "runId": "run-1",
    "messages": [{"role":"user","content":"local update"}],
    "forwardedProps": {"mockId": "local-update-button"}
  }'
```

## Playground 联调

Vite 已代理 `/api` → `8787`。客户端解析 AG-UI SSE，从 `CUSTOM`/`a2ui.message`（LLM 真流式）或 `CUSTOM`/`a2ui.json.chunk`（Mock / 回放）取出 A2UI 消息再 `parseMessage`，逐条增量渲染。
