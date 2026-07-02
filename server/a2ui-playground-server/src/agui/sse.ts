import type { ServerResponse } from "http";
import type { AgUiEvent } from "./types.js";

export function encodeAgUiSseLine(event: AgUiEvent): string {
  return `data: ${JSON.stringify(event)}\n\n`;
}

export function initAgUiSseResponse(
  res: ServerResponse,
  extraHeaders?: Record<string, string>,
): void {
  res.writeHead(200, {
    "Content-Type": "text/event-stream; charset=utf-8",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive", // 保持连接
    "X-Accel-Buffering": "no", // 禁用 Nginx 缓冲
    "X-Protocol": "AG-UI", // 协议标识
    ...extraHeaders, // 额外头信息
  });
  res.write(": ag-ui connected\n\n");
}

export async function streamAgUiEvents(
  res: ServerResponse,
  events: AsyncIterable<AgUiEvent>,
): Promise<void> {
  for await (const event of events) {
    res.write(encodeAgUiSseLine(event));
  }
  res.end();
}
