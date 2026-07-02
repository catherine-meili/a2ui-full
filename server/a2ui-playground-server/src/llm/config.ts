export interface LlmConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
}

export interface LlmStatus {
  configured: boolean;
  provider: 'openai-compatible';
  model: string | null;
  baseUrl: string | null;
  /** 当前模型是否可能支持 image_url 多模态（启发式） */
  supportsVision: boolean;
}

const VISION_MODEL_PATTERN =
  /(gpt-4o|gpt-4-turbo|gpt-4-vision|qwen-vl|qwen.*vl|qwen.*plus|qwen.*max|qwen3|gemini|claude-3|vision|multimodal)/i;

export function modelSupportsVision(model: string | null | undefined): boolean {
  if (!model) return false;
  if (process.env.A2UI_VISION_MODEL === 'false') return false;
  if (process.env.A2UI_VISION_MODEL === 'true') return true;
  return VISION_MODEL_PATTERN.test(model);
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '');
}

/** 读取 OpenAI 兼容 API 配置（OPENAI_* 优先，兼容 DASHSCOPE_*） */
export function getLlmConfig(): LlmConfig | null {
  const apiKey =
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.DASHSCOPE_API_KEY?.trim() ||
    '';

  if (!apiKey) return null;

  const baseUrl = normalizeBaseUrl(
    process.env.OPENAI_BASE_URL?.trim() ||
      process.env.DASHSCOPE_BASE_URL?.trim() ||
      'https://api.openai.com/v1',
  );

  const model =
    process.env.OPENAI_MODEL?.trim() ||
    process.env.DASHSCOPE_MODEL?.trim() ||
    'gpt-4o-mini';

  return { apiKey, baseUrl, model };
}

export function getLlmStatus(): LlmStatus {
  const config = getLlmConfig();
  const model = config?.model ?? null;
  return {
    configured: config != null,
    provider: 'openai-compatible',
    model,
    baseUrl: config?.baseUrl ?? null,
    supportsVision: modelSupportsVision(model),
  };
}

export function requireLlmConfig(): LlmConfig {
  const config = getLlmConfig();
  if (!config) {
    throw new Error(
      '未配置 LLM：请在 .env 中设置 OPENAI_API_KEY（及可选 OPENAI_BASE_URL、OPENAI_MODEL）',
    );
  }
  return config;
}
