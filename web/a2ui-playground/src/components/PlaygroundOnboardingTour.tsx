import { useMemo, type RefObject } from 'react';
import { Tour, type TourProps, type TourStepProps } from 'antd';

export interface PlaygroundOnboardingTargets {
  chatComposer: RefObject<HTMLElement | null>;
  imageButton: RefObject<HTMLElement | null>;
  llmOnlySwitch: RefObject<HTMLElement | null>;
  pickIdControl: RefObject<HTMLElement | null>;
}

export interface PlaygroundOnboardingTourProps {
  open: boolean;
  targets: PlaygroundOnboardingTargets;
  onClose: () => void;
}

function tourTarget(ref: RefObject<HTMLElement | null>): TourStepProps['target'] {
  return (() => ref.current ?? null) as TourStepProps['target'];
}

export function PlaygroundOnboardingTour({
  open,
  targets,
  onClose,
}: PlaygroundOnboardingTourProps) {
  const steps = useMemo<TourProps['steps']>(
    () => [
      {
        title: '① 与大模型对话',
        description:
          '在输入框用自然语言描述想要的界面，点击「发送」即可与真实大模型交互；左侧会流式生成 A2UI 预览（需配置 .env 中的 OPENAI_API_KEY）。',
        target: tourTarget(targets.chatComposer),
        placement: 'top',
      },
      {
        title: '② 上传参考图片',
        description:
          '点击「图片」按钮上传界面截图或设计稿，模型会参考图片生成风格相近的 A2UI 布局（需 vision 模型，如 gpt-4o）。',
        target: tourTarget(targets.imageButton),
        placement: 'top',
      },
      {
        title: '③ 仅模型对话',
        description:
          '打开「仅模型对话」后进入纯聊天模式：只与 LLM 文字交流，不解析 A2UI 协议、不更新左侧预览，适合测试 prompt 或模型连通性。',
        target: tourTarget(targets.llmOnlySwitch),
        placement: 'bottom',
      },
      {
        title: '④ 点选组件 @id',
        description:
          '左侧生成 UI 后，开启「点选 @id」并点击预览中的组件，@组件 id 会填入输入框，便于描述「改这个按钮颜色」等微调指令。',
        target: tourTarget(targets.pickIdControl),
        placement: 'right',
      },
    ],
    [targets],
  );

  return (
    <Tour
      open={open}
      steps={steps}
      onClose={onClose}
      onFinish={onClose}
      mask={{
        color: 'rgba(0, 0, 0, 0.45)',
      }}
      scrollIntoViewOptions={{ block: 'center', behavior: 'smooth' }}
    />
  );
}
