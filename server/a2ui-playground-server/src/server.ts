import http from "http";
import { handleAgentChat } from "./routes/agentChat.js";
import { handleAgentRun } from "./routes/agentRun.js";
import { handleGenerate } from "./routes/generate.js";
import { handleLlmChat, handleLlmStatus } from "./routes/llmChat.js";
import { handleClientEvent } from "./routes/events.js";
import { loadCatalog } from "./agent/index.js";
import { setCorsHeaders } from "./http/util.js";

export interface ServerOptions {
  port?: number;
  host?: string;
}

export function createServer(): http.Server {
  return http.createServer(async (req, res) => {
    setCorsHeaders(res);

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }

    const host = req.headers.host ?? "localhost";
    const url = new URL(req.url ?? "/", `http://${host}`);

    if (req.method === "POST" && url.pathname.startsWith("/api")) {
      console.log(`[a2ui-server] ${req.method} ${url.pathname}${url.search}`);
    }

    try {
      if (req.method === "GET" && url.pathname === "/health") {
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({ ok: true, service: "a2ui-playground-server" }),
        );
        return;
      }

      if (req.method === "GET" && url.pathname === "/api/v1/mocks") {
        const mocks = loadCatalog().map((m) => ({
          id: m.id,
          label: m.label,
          description: m.description,
        }));
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ mocks }));
        return;
      }
      if (
        req.method === "POST" &&
        (url.pathname === "/api/agent" || url.pathname === "/api/v1/agent")
      ) {
        await handleAgentChat(req, res, url.searchParams);
        return;
      }

      // AG-UI agent 运行
      if (req.method === "POST" && url.pathname === "/api/v1/agent/run") {
        await handleAgentRun(req, res, url.searchParams);
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/v1/generate") {
        await handleGenerate(req, res, url.searchParams);
        return;
      }

      if (req.method === "GET" && url.pathname === "/api/v1/llm/status") {
        handleLlmStatus(req, res);
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/v1/chat") {
        await handleLlmChat(req, res);
        return;
      }

      if (req.method === "POST" && url.pathname === "/api/v1/events") {
        await handleClientEvent(req, res, url.searchParams);
        return;
      }

      res.writeHead(404, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "未找到", path: url.pathname }));
    } catch (error) {
      console.error("[a2ui-server]", error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "application/json" });
        res.end(
          JSON.stringify({
            error: error instanceof Error ? error.message : "内部服务器错误",
          }),
        );
      } else {
        res.end();
      }
    }
  });
}

export function startServer(options: ServerOptions = {}): http.Server {
  const port = options.port ?? Number(process.env.PORT ?? 8787);
  const host = options.host ?? process.env.HOST ?? "0.0.0.0";
  const server = createServer();

  server.listen(port, host, () => {
    console.log(`[a2ui-server] 监听 http://${host}:${port}`);
    console.log(`[a2ui-server] agent=${process.env.A2UI_AGENT ?? "mock"} (mock | template | llm)`);
    const llmModel =
      process.env.OPENAI_MODEL ??
      process.env.DASHSCOPE_MODEL ??
      "(未配置 OPENAI_MODEL)";
    const llmReady = !!(
      process.env.OPENAI_API_KEY?.trim() || process.env.DASHSCOPE_API_KEY?.trim()
    );
    console.log(
      `[a2ui-server] llm=${llmReady ? `openai-compatible · ${llmModel}` : "未配置"}`,
    );
    console.log(
      "[a2ui-server] POST /api/v1/chat          纯文本 LLM 对话 · SSE",
    );
    console.log(
      "[a2ui-server] POST /api/agent           Agent 对话 · JSONL chunk SSE",
    );
    console.log(
      "[a2ui-server] POST /api/v1/agent/run  RunAgentInput → AG-UI SSE",
    );
    console.log(
      "[a2ui-server] POST /api/v1/generate    { input } → AG-UI SSE（别名）",
    );
    console.log(
      "[a2ui-server] POST /api/v1/events     userAction（+ ?stream=true）",
    );
  });

  return server;
}
