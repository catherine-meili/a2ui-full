import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

function applyEnvLine(line: string): void {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return;

  const eq = trimmed.indexOf('=');
  if (eq <= 0) return;

  const key = trimmed.slice(0, eq).trim();
  let value = trimmed.slice(eq + 1).trim();

  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }

  if (process.env[key] === undefined) {
    process.env[key] = value;
  }
}

function loadEnvFile(path: string): boolean {
  if (!existsSync(path)) return false;
  const content = readFileSync(path, 'utf-8');
  for (const line of content.split('\n')) {
    applyEnvLine(line);
  }
  return true;
}

/** 从仓库根目录加载 .env（server 包 cwd 可能为根或 server 目录） */
const envCandidates = [
  join(process.cwd(), '.env'),
  join(process.cwd(), '../../.env'),
  join(__dirname, '../../../.env'),
  join(__dirname, '../../../../.env'),
];

let loadedEnvPath: string | null = null;
for (const envPath of envCandidates) {
  if (loadEnvFile(envPath)) {
    loadedEnvPath = envPath;
    break;
  }
}

if (loadedEnvPath) {
  console.log(`[a2ui-server] 已加载 ${loadedEnvPath}`);
} else {
  console.warn('[a2ui-server] 未找到 .env，LLM 需设置 OPENAI_API_KEY 环境变量');
}
