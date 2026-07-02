import evalPromptsDocument from '../../../../docs/a2ui-eval-prompts.json';

export interface EvalPromptCase {
  id: string;
  name: string;
  tags?: string[];
  userPrompt: string;
}

export interface EvalPromptsDocument {
  version: string;
  protocol: string;
  description?: string;
  cases: EvalPromptCase[];
}

export const evalPrompts = evalPromptsDocument as EvalPromptsDocument;

export function formatEvalCaseTitle(index: number, name: string): string {
  const num = String(index + 1).padStart(2, '0');
  return `Case ${num}：${name}`;
}
