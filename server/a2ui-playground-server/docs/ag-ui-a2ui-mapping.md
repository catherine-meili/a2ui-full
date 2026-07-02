# AG-UI 传输层 × A2UI v0.8 载荷

本服务通过 **SSE** 推送 **[AG-UI](https://docs.ag-ui.com/)** 事件。  
A2UI 的 server→client 消息**不会**以原始 JSONL 发送；每一行 SSE 都是一条 AG-UI 事件。

## 端点

`POST /api/v1/agent/run`  
`Content-Type: application/json`  
`Accept: text/event-stream`

## 请求体（`RunAgentInput`）

```json
{
  "threadId": "thread-1",
  "runId": "run-1",
  "messages": [
    { "role": "user", "content": "显示购物车" }
  ],
  "forwardedProps": {
    "mockId": "shopping-cart"
  }
}
```

简写（兼容旧接口）：`POST /api/v1/generate`，body 为 `{ "input": "购物车", "mockId": "shopping-cart" }`。

## SSE 格式

每条事件占一行 SSE `data:`，内容为带 `type` 字段的 JSON 对象：

```
: ag-ui connected

data: {"type":"RUN_STARTED","threadId":"thread-1","runId":"run-1",...}

data: {"type":"STEP_STARTED","stepName":"mock.resolve",...}

data: {"type":"CUSTOM","name":"a2ui.message","value":{"index":0,"message":{"beginRendering":...}}}

data: {"type":"RUN_FINISHED","threadId":"thread-1","runId":"run-1",...}
```

## CUSTOM 事件中的 A2UI

| 字段 | 值 |
|------|-----|
| `type` | `CUSTOM` |
| `name` | `a2ui.message` |
| `value.index` | 本轮 run 中的消息顺序 |
| `value.message` | 一条 A2UI v0.8 对象（`beginRendering`、`surfaceUpdate`、`dataModelUpdate` 等） |

客户端处理流程：

1. 解析 SSE → 得到 AG-UI 事件  
2. 遇到 `CUSTOM` 且 `name === 'a2ui.message'` 时，将 `value.message` 传给 `a2uiParser.parseMessage()`  
3. 遇到 `RUN_FINISHED` 时，结束加载状态  

## Agent 实现

- **LLM Agent（token 级真流式）**：`POST /api/agent` 且无 `mockId` 时，调用 OpenAI 兼容 `chat/completions`（`stream: true`），经 `A2uiJsonlStreamParser` 增量拼行，每凑齐一条协议消息即规范化并以 `CUSTOM`/`a2ui.message` 推送——与 LLM 生成同步。`A2UI_LLM_STREAM=false` 时回退整包生成 + `a2ui.json.chunk` 分片回放。
- **Mock Agent**：`A2UI_AGENT=mock` 或携带 `mockId` 时，从 `packages/a2ui-core/mock/` 加载 JSON（按关键词或 `forwardedProps.mockId` 选择），以 JSONL 分片回放。

## 查询参数

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `sse` | `true` | `true`/`1` → SSE 流式；`false`/`0` → JSON 响应，一次性返回完整 `events[]` |
| `format` | — | 别名：`sse` 或 `json`（与 `sse` 查询参数等价） |
| `delayMs` | `50` | 每条 `a2ui.message` 事件之间的间隔（模拟流式；JSON 模式在收集事件时仍会应用该延迟） |
| `stream` | `message` | `jsonl-chunk`：整段 JSONL 以 `CUSTOM`/`a2ui.json.chunk` 分片推送 |
| `chunkSize` | `48` | `jsonl-chunk` 模式下每片字符数 |

### `POST /api/agent`（Agent 对话）

**SSE**。无 `mockId` 走 **LLM 真流式**，逐条推 `CUSTOM`/`a2ui.message`；有 `mockId` 走 **Mock**，以 `stream=jsonl-chunk` 分片推 `CUSTOM`/`a2ui.json.chunk`。  
客户端两种事件都处理：`a2ui.message` 直接 `parseMessage`；`a2ui.json.chunk` 先用 `JsonStreamBuffer({ mode: 'jsonl' })` 拼接再 `parseMessage`。
