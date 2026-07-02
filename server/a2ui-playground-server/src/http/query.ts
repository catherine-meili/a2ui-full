import type { AgentStreamMode } from '../agui/types.js';

/** 响应是否使用 SSE（AG-UI 事件流）。默认：true。 */
export function resolveUseSse(searchParams: URLSearchParams): boolean {
  const sse = searchParams.get("sse");
  if (sse !== null && sse !== "") {
    const normalized = sse.trim().toLowerCase();
    if (["0", "false", "no", "off"].includes(normalized)) {
      return false;
    }
    if (["1", "true", "yes", "on"].includes(normalized)) {
      return true;
    }
  }

  const format = searchParams.get("format")?.trim().toLowerCase();
  if (format === "json") return false;
  if (format === "sse") return true;

  return true;
}

/** agent/run 载荷：message（默认）或 jsonl-chunk */
export function resolveAgentStreamMode(
  searchParams: URLSearchParams,
): AgentStreamMode {
  const raw =
    searchParams.get('stream')?.trim().toLowerCase() ??
    searchParams.get('payload')?.trim().toLowerCase() ??
    '';

  if (raw === 'jsonl-chunk' || raw === 'jsonl' || raw === 'chunk') {
    return 'jsonl-chunk';
  }
  return 'message';
}

/** events 路由：?stream=true 与 ?sse=true 等价（sse 优先） */
export function resolveStreamFollowUp(searchParams: URLSearchParams): boolean {
  if (searchParams.has("sse")) {
    return resolveUseSse(searchParams);
  }
  return searchParams.get("stream") === "true";
}
