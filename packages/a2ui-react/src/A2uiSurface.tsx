import React, { useEffect, useMemo, useState } from 'react';
import {
  a2uiParser,
  documentToMessages,
  init,
  type A2UIMessage,
  type ComponentTree,
  type DataModel,
} from 'a2ui-core';
import { renderComponentTree } from './renderer';
import { surfaceStylesToCss } from './surfaceStyles';
import type { RenderMap } from './components';

export interface A2uiSurfaceProps {
  renderMap: RenderMap;
  /** 完整 A2UI 文档或消息列表；变更时会 reset 并重新 parse */
  document?: A2UIMessage;
  messages?: A2UIMessage[];
  className?: string;
  style?: React.CSSProperties;
  onMarkMounted?: (componentId: string) => void;
}

function resolveMessages(props: A2uiSurfaceProps): A2UIMessage[] {
  if (props.messages?.length) return props.messages;
  if (props.document) return documentToMessages(props.document);
  return [];
}

/**
 * 声明式 A2UI 预览容器：init + parseMessage + renderComponentTree。
 * 适用于 Playground 或嵌入页一次性渲染协议文档。
 */
export function A2uiSurface({
  renderMap,
  document,
  messages,
  className,
  style,
  onMarkMounted,
}: A2uiSurfaceProps) {
  const [tree, setTree] = useState<ComponentTree | null>(null);
  const [dataModel, setDataModel] = useState<DataModel>({});

  const messageKey = useMemo(
    () => JSON.stringify(resolveMessages({ renderMap, document, messages })),
    [renderMap, document, messages],
  );

  useEffect(() => {
    init({
      renderMap,
      renderTree: (nextTree) => {
        setTree(nextTree);
        setDataModel(a2uiParser.getDataModel());
      },
    });
    a2uiParser.resetForNewDocument();
    for (const message of resolveMessages({ renderMap, document, messages })) {
      a2uiParser.parseMessage(message);
    }
  }, [renderMap, messageKey, document, messages]);

  const handleMarkMounted = (componentId: string) => {
    a2uiParser.markHydrateNodeMounted(componentId);
    onMarkMounted?.(componentId);
    setTree(a2uiParser.getComponentTree());
  };

  const previewElement = tree
    ? renderComponentTree(tree, {
        dataModel,
        onMarkMounted: handleMarkMounted,
      })
    : null;

  const surfaceStyle = {
    ...surfaceStylesToCss(a2uiParser.getSurfaceStyles()),
    ...style,
  };

  return (
    <div className={className} style={surfaceStyle}>
      {previewElement}
    </div>
  );
}
