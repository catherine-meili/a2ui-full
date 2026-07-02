import React, { useLayoutEffect, useRef } from "react";

export const STREAM_FADE_DURATION_MS = 300;

export interface StreamFadeProps {
  componentId: string;
  hasMounted?: boolean;
  onMounted?: (componentId: string) => void;
  children: React.ReactNode;
}

/**
 * stream 新组件淡入。树在流式回放时会频繁重渲染；若在动画完成前 effect 被清理，
 * 须把已开始淡入的节点标记为 mounted，否则会一直停在 opacity: 0。
 */
export const StreamFade: React.FC<StreamFadeProps> = ({
  componentId,
  hasMounted = true,
  onMounted,
  children,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const fadeStartedRef = useRef(false);

  useLayoutEffect(() => {
    fadeStartedRef.current = false;

    if (hasMounted || !onMounted) return;

    const el = containerRef.current;
    if (!el) return;

    fadeStartedRef.current = true;
    el.style.opacity = "0";
    el.style.transition = `opacity ${STREAM_FADE_DURATION_MS}ms ease-in-out`;

    const frame = requestAnimationFrame(() => {
      el.style.opacity = "1";
    });

    const timer = window.setTimeout(() => {
      onMounted(componentId);
    }, STREAM_FADE_DURATION_MS);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      if (fadeStartedRef.current) {
        onMounted(componentId);
      }
    };
  }, [componentId, hasMounted, onMounted]);

  if (hasMounted) {
    return <>{children}</>;
  }

  return (
    <div
      ref={containerRef}
      data-a2ui-component-id={componentId}
      style={{ opacity: 0, width: '100%', flexShrink: 0, alignSelf: 'stretch' }}
    >
      {children}
    </div>
  );
};
