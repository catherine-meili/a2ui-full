import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ConfigProvider, Input, Typography, message as antMessage } from 'antd';
import { init, a2uiParser, type A2UIMessage, type ComponentTree, type DataModel } from 'a2ui-core';
import {
  createDefaultActionListener,
  renderComponentTree,
  findComponentIdFromEvent,
  isInsideInteractiveElement,
  type UserActionPayload,
} from 'a2ui-react';
import { playgroundRenderMap } from './a2ui/playgroundRenderMap';
import {
  consumeAgentChatSse,
  consumeAgentRunSse,
  extractA2uiMessagesInOrder,
  fetchAgentRunJson,
} from './aguiClient';
import { pickRandomCompositeMockId, type StreamSourceMode } from './agentChatConstants';
import {
  consumeLlmChatSse,
  fetchLlmStatus,
  ensureLlmConfigured,
  type LlmStatusResponse,
} from './llmChatClient';
import {
  buildProtocolSnapshot,
  buildProtocolSnapshotFromDocument,
  type ProtocolSnapshot,
} from './protocolSnapshot';
import {
  resolveAgentChatMode,
  shouldOmitPriorChatForCreate,
  shouldOmitPriorChatForRefine,
  type AgentChatMode,
} from './agentChatMode';
import {
  documentToJsonl,
  replayJsonlChunkStream,
  resetParserForNewRun,
} from './stream/jsonlChunkPlayer';
import { replayDocumentJsonStream } from './stream/replayDocumentJsonStream';
import { readImageFiles } from './imageUpload';
import { postClientUserAction } from './eventsClient';
import { PlaygroundPreview } from './components/PlaygroundPreview';
import { PlaygroundOnboardingTour } from './components/PlaygroundOnboardingTour';
import { PlaygroundToolbar } from './components/PlaygroundToolbar';
import { PlaygroundPreviewHeader } from './components/PlaygroundPreviewHeader';
import { PlaygroundChatPanel } from './components/PlaygroundChatPanel';
import { EvalCasesModal } from './components/EvalCasesModal';
import { ProtocolJsonModal } from './components/ProtocolJsonModal';
import { StoreDebugModal } from './components/StoreDebugModal';
import { hasCompletedOnboarding, markOnboardingCompleted } from './onboarding/storage';
import { PLAYGROUND_DEFAULT_PRIMARY, CHAT_SCROLL_STICK_THRESHOLD_PX, AGENT_STREAM_CHUNK_DELAY_MS } from './playground/constants';
import type { StoreViewSnapshot } from './storeSnapshot';
import type { EvalPromptCase } from './eval/evalPrompts';
import type { ChatMessage } from './playground/types';
import {
  MOCK_OPTIONS,
  buildA2uiAgentMessages,
  buildLlmHistory,
  findCompositeMock,
  isAgentProtocolSnapshot,
  resolveAgentRefineDocument,
} from './playground/chatHelpers';
import {
  markAllHydrateNodesMounted,
  playgroundSurfacePreviewStyle,
  readStoreSnapshot,
} from './playground/parserHelpers';
import {
  buildToolbarStatusParts,
  getDefaultToolbarHint,
  getPreviewPlaceholder,
  getStreamStatusText,
} from './playground/previewStatus';

const { Text: AntText } = Typography;

export default function App() {
  const [selectedMockId, setSelectedMockId] = useState<string | null>(null);
  const [streamSession, setStreamSession] = useState<number | null>(null);
  const [componentTree, setComponentTree] = useState<ComponentTree | null>(null);
  const [dataModel, setDataModel] = useState<DataModel>({});
  const [feedRunning, setFeedRunning] = useState(false);
  const [streamPhase, setStreamPhase] = useState<'streaming-json' | 'replaying-messages' | null>(
    null,
  );
  const [storeOpen, setStoreOpen] = useState(false);
  const [evalCasesOpen, setEvalCasesOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [protocolJsonTab, setProtocolJsonTab] = useState<'document' | 'jsonl'>('document');
  const [protocolSnapshot, setProtocolSnapshot] = useState<ProtocolSnapshot | null>(null);
  const [storeSnapshot, setStoreSnapshot] = useState<StoreViewSnapshot | null>(null);
  const [lastUserAction, setLastUserAction] = useState<UserActionPayload | null>(null);
  const [serverJsonLoading, setServerJsonLoading] = useState(false);
  const [serverJsonStatus, setServerJsonStatus] = useState<string | null>(null);
  const [serverJsonError, setServerJsonError] = useState<string | null>(null);
  const [streamSource, setStreamSource] = useState<StreamSourceMode>('llm');
  const [llmOnlyMode, setLlmOnlyMode] = useState(false);
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [llmStatus, setLlmStatus] = useState<LlmStatusResponse | null>(null);
  const [previewWarning, setPreviewWarning] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const [chatStatusLine, setChatStatusLine] = useState<string | null>(null);
  const [pickMode, setPickMode] = useState(false);
  const [pickedComponentId, setPickedComponentId] = useState<string | null>(null);
  const streamCancelRef = useRef<(() => void) | null>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const localJsonlCancelRef = useRef<(() => void) | null>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);
  const chatScrollRef = useRef<HTMLDivElement>(null);
  const chatStickToBottomRef = useRef(true);
  const chatInputRef = useRef<React.ComponentRef<typeof Input.TextArea>>(null);
  const onboardingChatComposerRef = useRef<HTMLDivElement>(null);
  const onboardingImageButtonRef = useRef<HTMLSpanElement>(null);
  const onboardingLlmOnlySwitchRef = useRef<HTMLDivElement>(null);
  const onboardingPickIdControlRef = useRef<HTMLDivElement>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const threadIdRef = useRef(crypto.randomUUID());
  const streamSourceRef = useRef(streamSource);
  const selectedMockIdRef = useRef(selectedMockId);

  useEffect(() => {
    streamSourceRef.current = streamSource;
  }, [streamSource]);

  useEffect(() => {
    selectedMockIdRef.current = selectedMockId;
  }, [selectedMockId]);

  useEffect(() => {
    if (hasCompletedOnboarding()) return;
    const timer = window.setTimeout(() => setOnboardingOpen(true), 500);
    return () => window.clearTimeout(timer);
  }, []);

  const finishOnboarding = useCallback(() => {
    markOnboardingCompleted();
    setOnboardingOpen(false);
  }, []);

  const reopenOnboarding = useCallback(() => {
    setOnboardingOpen(true);
  }, []);

  const scrollChatToBottom = useCallback((behavior: ScrollBehavior = 'auto') => {
    const el = chatScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }, []);

  const handleChatScroll = useCallback(() => {
    const el = chatScrollRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    chatStickToBottomRef.current = distanceFromBottom <= CHAT_SCROLL_STICK_THRESHOLD_PX;
  }, []);

  useLayoutEffect(() => {
    if (!chatStickToBottomRef.current) return;
    scrollChatToBottom(chatLoading ? 'auto' : 'smooth');
  }, [chatMessages, chatLoading, scrollChatToBottom]);

  const refreshStoreSnapshot = useCallback(() => {
    setStoreSnapshot(readStoreSnapshot());
  }, []);

  const applyProtocolSnapshot = useCallback((snapshot: ProtocolSnapshot) => {
    setProtocolSnapshot(snapshot);
  }, []);

  const handleOpenJsonModal = useCallback(() => {
    refreshStoreSnapshot();
    setJsonModalOpen(true);
  }, [refreshStoreSnapshot]);

  const handleCopyProtocolJson = useCallback(async () => {
    if (!protocolSnapshot) return;
    const text =
      protocolJsonTab === 'document' ? protocolSnapshot.documentJson : protocolSnapshot.jsonl;
    try {
      await navigator.clipboard.writeText(text);
      antMessage.success(protocolJsonTab === 'document' ? '已复制 Document JSON' : '已复制 JSONL');
    } catch {
      antMessage.error('复制失败，请手动选中复制');
    }
  }, [protocolSnapshot, protocolJsonTab]);

  const handleOpenStoreModal = useCallback(() => {
    refreshStoreSnapshot();
    setStoreOpen(true);
  }, [refreshStoreSnapshot]);

  const selectedMock = MOCK_OPTIONS.find((mock) => mock.id === selectedMockId);

  const refreshPreview = useCallback(() => {
    setComponentTree(a2uiParser.getComponentTree());
    setDataModel(a2uiParser.getDataModel());
    setStoreSnapshot(readStoreSnapshot());
    if (a2uiParser.getComponentTree()) {
      setPreviewWarning(null);
    }
  }, []);

  const handleMarkMounted = useCallback(
    (componentId: string) => {
      a2uiParser.markHydrateNodeMounted(componentId);
      refreshPreview();
    },
    [refreshPreview],
  );

  const cancelAllStreams = useCallback(() => {
    streamCancelRef.current?.();
    streamCancelRef.current = null;
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    localJsonlCancelRef.current?.();
    localJsonlCancelRef.current = null;
  }, []);

  const handleLlmOnlyModeChange = useCallback(
    (checked: boolean) => {
      setLlmOnlyMode(checked);
      if (checked) {
        cancelAllStreams();
        setPickedComponentId(null);
        setChatStatusLine(null);
      }
    },
    [cancelAllStreams],
  );

  const appendChatMessage = (role: ChatMessage['role'], content: string, images?: string[]) => {
    setChatMessages((prev) => [...prev, { id: crypto.randomUUID(), role, content, images }]);
  };

  const previewElement = componentTree
    ? renderComponentTree(componentTree, {
        onMarkMounted: handleMarkMounted,
        dataModel,
        pickedComponentId: pickMode ? pickedComponentId : null,
      })
    : null;

  const parserSurfaceStyles = a2uiParser.getSurfaceStyles();
  const surfacePreviewStyle = playgroundSurfacePreviewStyle(parserSurfaceStyles);
  const previewPrimaryColor = PLAYGROUND_DEFAULT_PRIMARY;

  const handleApplyEvalCase = useCallback((evalCase: EvalPromptCase) => {
    setChatInput(evalCase.userPrompt);
    setEvalCasesOpen(false);
    antMessage.success(`已应用：${evalCase.name}`);
    requestAnimationFrame(() => chatInputRef.current?.focus());
  }, []);

  const appendComponentPickToken = useCallback((componentId: string) => {
    setPickedComponentId(componentId);
    setChatInput((prev) => {
      const token = `@${componentId}`;
      if (prev.includes(token)) return prev;
      const prefix = prev.trim() ? `${prev.trim()} ` : '';
      return `${prefix}${token} `;
    });
    requestAnimationFrame(() => chatInputRef.current?.focus());
  }, []);

  const handlePreviewPick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      if (llmOnlyMode || !pickMode) return;

      const componentId = findComponentIdFromEvent(event.nativeEvent, previewContainerRef.current);
      if (!componentId) return;

      const insideInteractive = isInsideInteractiveElement(
        event.target,
        previewContainerRef.current,
      );
      if (!insideInteractive) {
        event.preventDefault();
        event.stopPropagation();
      }
      appendComponentPickToken(componentId);
      antMessage.success(`已选中 @${componentId}，在输入框继续描述修改`);
    },
    [pickMode, llmOnlyMode, appendComponentPickToken],
  );

  useEffect(() => {
    init({ renderMap: playgroundRenderMap });
    a2uiParser.setRenderTree(null);
    a2uiParser.resetStreamBuffer();
  }, []);

  useEffect(() => {
    void fetchLlmStatus()
      .then(setLlmStatus)
      .catch(() => setLlmStatus(null));
  }, []);

  useEffect(() => {
    if (streamSession === null || !selectedMock) return;

    setComponentTree(null);
    setDataModel({});
    setFeedRunning(true);
    setStreamPhase('streaming-json');

    const cancel = replayDocumentJsonStream(selectedMock.document, (payload) => {
      setStreamPhase(payload.phase);
      setComponentTree(payload.componentTree);
      setDataModel(a2uiParser.getDataModel());
      setStoreSnapshot(readStoreSnapshot());
      if (payload.done) {
        markAllHydrateNodesMounted();
        setComponentTree(a2uiParser.getComponentTree());
        setDataModel(a2uiParser.getDataModel());
        setStoreSnapshot(readStoreSnapshot());
        applyProtocolSnapshot(
          buildProtocolSnapshotFromDocument(
            selectedMock.document as A2UIMessage,
            `模拟流 · ${selectedMock.label}`,
          ),
        );
        setFeedRunning(false);
        setStreamPhase(null);
      }
    });

    streamCancelRef.current = cancel;

    return () => {
      cancel();
      streamCancelRef.current = null;
    };
  }, [streamSession, selectedMock?.document, selectedMock?.label, applyProtocolSnapshot]);

  useEffect(() => {
    return () => {
      cancelAllStreams();
    };
  }, [cancelAllStreams]);

  useEffect(() => {
    const refreshFromStore = () => {
      setComponentTree(a2uiParser.getComponentTree());
      setDataModel(a2uiParser.getDataModel());
      setStoreSnapshot(readStoreSnapshot());
    };

    return createDefaultActionListener({
      onUserAction: (payload) => {
        setLastUserAction(payload);
        refreshFromStore();
        void postClientUserAction(
          {
            userAction: payload,
            sessionId: threadIdRef.current,
            stream: streamSourceRef.current === 'server',
            mockId: selectedMockIdRef.current ?? undefined,
          },
          {
            onTreeUpdate: () => refreshPreview(),
            onRunFinished: () => {
              setChatStatusLine(`userAction「${payload.name}」已触发 Server 响应`);
            },
            onRunError: (message) => {
              antMessage.error(message);
            },
          },
        ).catch((error) => {
          antMessage.warning(error instanceof Error ? error.message : '上报 userAction 失败');
        });
      },
      onLocalUpdate: () => refreshFromStore(),
    });
  }, [refreshPreview]);

  const handleSimulateStream = () => {
    if (!selectedMock) {
      antMessage.info('请先选择模拟场景');
      return;
    }
    cancelAllStreams();
    setStreamSession(Date.now());
    setServerJsonStatus(null);
    setServerJsonError(null);
  };

  const handleServerJsonRun = useCallback(async () => {
    if (!selectedMockId || !selectedMock) {
      antMessage.info('请先选择模拟场景');
      return;
    }
    cancelAllStreams();
    setStreamSession(null);
    setFeedRunning(false);
    setStreamPhase(null);
    setServerJsonLoading(true);
    setServerJsonError(null);
    setServerJsonStatus(null);

    try {
      const result = await fetchAgentRunJson({
        mockId: selectedMockId,
        input: `Playground 请求 mock: ${selectedMock.label}`,
      });
      const messages = extractA2uiMessagesInOrder(result.events);
      if (messages.length === 0) {
        throw new Error('响应中没有 a2ui.message 事件');
      }

      init({ renderMap: playgroundRenderMap });
      a2uiParser.setRenderTree(null);
      a2uiParser.resetStreamBuffer();

      for (const message of messages) {
        a2uiParser.parseMessage(message);
      }

      markAllHydrateNodesMounted();
      setComponentTree(a2uiParser.getComponentTree());
      setDataModel(a2uiParser.getDataModel());
      setStoreSnapshot(readStoreSnapshot());
      applyProtocolSnapshot(buildProtocolSnapshot(messages, `agent/run · ${selectedMock.label}`));

      const customCount = result.events.filter((e) => e.type === 'CUSTOM').length;
      setServerJsonStatus(
        `transport=${result.transport}，${result.events.length} 条 AG-UI 事件（${customCount} 条 a2ui.message）`,
      );
    } catch (error) {
      setServerJsonError(error instanceof Error ? error.message : 'Server JSON 请求失败');
      setComponentTree(null);
    } finally {
      setServerJsonLoading(false);
    }
  }, [selectedMockId, selectedMock, applyProtocolSnapshot, cancelAllStreams]);

  const handleMockChange = (mockId: string) => {
    const mock = MOCK_OPTIONS.find((m) => m.id === mockId);
    cancelAllStreams();
    setStreamSession(null);
    setSelectedMockId(mockId);
    resetParserForNewRun();
    setComponentTree(null);
    setDataModel({});
    setStoreSnapshot(null);
    setServerJsonStatus(null);
    setServerJsonError(null);
    setPreviewWarning(null);
    if (mock) {
      applyProtocolSnapshot(
        buildProtocolSnapshotFromDocument(mock.document as A2UIMessage, `模拟场景 · ${mock.label}`),
      );
    } else {
      setProtocolSnapshot(null);
    }
  };

  const runLlmChat = async (userText: string) => {
    const status = await ensureLlmConfigured();
    setLlmStatus(status);

    const assistantId = crypto.randomUUID();
    setChatMessages((prev) => [...prev, { id: assistantId, role: 'assistant', content: '' }]);

    const controller = new AbortController();
    chatAbortRef.current = controller;

    let accumulated = '';

    await consumeLlmChatSse(
      {
        messages: [...buildLlmHistory(chatMessages), { role: 'user', content: userText }],
        threadId: threadIdRef.current,
        signal: controller.signal,
      },
      {
        onRunStarted: () => setChatStatusLine('LLM 生成中…'),
        onDelta: (delta) => {
          accumulated += delta;
          setChatMessages((prev) =>
            prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m)),
          );
        },
        onRunFinished: () => {
          setChatStatusLine('回复完成');
          setChatLoading(false);
        },
        onRunError: (err) => {
          antMessage.error(err);
          if (!accumulated) {
            setChatMessages((prev) => prev.filter((m) => m.id !== assistantId));
          }
          setChatLoading(false);
        },
      },
    );
  };

  const runLlmA2uiChat = async (
    userText: string,
    images: string[],
    agentMessages: Array<{
      role: 'user' | 'assistant';
      content: string;
      images?: string[];
    }>,
    currentA2uiDocument: A2UIMessage | undefined,
    agentChatMode: AgentChatMode,
  ) => {
    const status = await ensureLlmConfigured();
    setLlmStatus(status);

    if (images.length > 0 && status.supportsVision === false) {
      antMessage.warning(
        '当前模型可能不支持图片输入，请在 .env 中配置 vision 模型（如 qwen-vl-plus、gpt-4o）',
      );
    }

    const isRefine = agentChatMode === 'refine';

    if (isRefine) {
      a2uiParser.resetStreamBuffer();
    } else {
      resetParserForNewRun();
      setComponentTree(null);
    }

    const controller = new AbortController();
    chatAbortRef.current = controller;

    appendChatMessage(
      'assistant',
      isRefine
        ? images.length
          ? '正在基于当前 UI 与参考图片微调（POST /api/agent · SSE）…'
          : '正在基于当前 UI 微调（POST /api/agent · SSE）…'
        : images.length
          ? '正在根据参考图片生成 UI（POST /api/agent · SSE）…'
          : agentChatMode === 'create' && componentTree
            ? '正在生成新页面（POST /api/agent · SSE）…'
            : '正在请求 POST /api/agent（A2UI LLM Agent · SSE）…',
    );
    setChatStatusLine(isRefine ? '多轮微调 · POST /api/agent …' : 'A2UI 生成 · POST /api/agent …');
    setFeedRunning(true);
    setStreamPhase('streaming-json');

    let receivedProtocol = false;

    await consumeAgentChatSse(
      {
        input: userText,
        images: images.length ? images : undefined,
        threadId: threadIdRef.current,
        signal: controller.signal,
        messages: agentMessages,
        currentA2uiDocument: isRefine ? currentA2uiDocument : undefined,
      },
      {
        onRunStarted: () =>
          setChatStatusLine(isRefine ? 'LLM 微调 A2UI 中…' : 'LLM A2UI Agent 生成中…'),
        onStreamRenderStarted: () => setStreamPhase('replaying-messages'),
        onChunk: (index) => {
          if (index % 8 === 0) setChatStatusLine(`JSONL 分片 #${index}`);
        },
        onTreeUpdate: () => refreshPreview(),
        onProtocolMessages: (messages) => {
          receivedProtocol = messages.length > 0;
          applyProtocolSnapshot(
            buildProtocolSnapshot(
              messages,
              isRefine ? 'POST /api/agent · refine' : 'POST /api/agent',
            ),
          );
          refreshPreview();
        },
        onRunFinished: () => {
          markAllHydrateNodesMounted();
          refreshPreview();
          setFeedRunning(false);
          setStreamPhase(null);
          const hasTree = Boolean(a2uiParser.getComponentTree());
          if (!receivedProtocol || !hasTree) {
            appendChatMessage(
              'assistant',
              'Agent 未返回有效 A2UI JSON，请查看 Network 中 POST /api/agent 的 RUN_ERROR 或重试',
            );
            setChatStatusLine('A2UI 生成失败：无有效协议');
          } else {
            appendChatMessage('assistant', isRefine ? '已微调 UI 并渲染' : '已生成 UI 并渲染');
            setChatStatusLine('A2UI 预览加载完成');
          }
          setChatLoading(false);
        },
        onRunError: (err) => {
          appendChatMessage('assistant', `Agent 错误：${err}`);
          antMessage.error(err);
          setFeedRunning(false);
          setStreamPhase(null);
          setChatLoading(false);
        },
      },
      {
        mode: isRefine ? 'refine' : 'create',
        baseDocument: isRefine ? currentA2uiDocument : undefined,
      },
    );

    if (!a2uiParser.getComponentTree()) {
      setPreviewWarning(
        'Agent 流已结束但未生成可渲染的组件树，请检查 beginRendering.root 与 surfaceUpdate 是否一致。',
      );
      console.warn('[A2UI] Agent 流结束但 componentTree 为空，请检查协议 root 与 surfaceUpdate');
    }
  };

  const runServerChatStream = async (userText: string) => {
    resetParserForNewRun();
    setComponentTree(null);

    const controller = new AbortController();
    chatAbortRef.current = controller;

    appendChatMessage('assistant', '正在请求 POST /api/v1/agent/run（Mock · SSE）…');
    setChatStatusLine('请求 POST /api/v1/agent/run …');
    setFeedRunning(true);
    setStreamPhase('replaying-messages');

    await consumeAgentRunSse(
      {
        input: userText,
        threadId: threadIdRef.current,
        signal: controller.signal,
      },
      {
        onRunStarted: () => setChatStatusLine('Agent 运行中…'),
        onStreamRenderStarted: () => setStreamPhase('replaying-messages'),
        onMockResolved: ({ mockId, label }) => {
          appendChatMessage(
            'assistant',
            `已选择场景：${label ?? mockId}（${mockId}），正在流式推送 JSONL…`,
          );
          setChatStatusLine(`场景 ${mockId} · JSONL 分片接收中`);
        },
        onChunk: (index) => {
          if (index % 8 === 0) setChatStatusLine(`已接收分片 #${index}`);
        },
        onTreeUpdate: () => refreshPreview(),
        onProtocolMessages: (messages) => {
          applyProtocolSnapshot(buildProtocolSnapshot(messages, 'POST /api/v1/agent/run'));
          refreshPreview();
        },
        onRunFinished: () => {
          setChatStatusLine('预览加载完成');
          setFeedRunning(false);
          setStreamPhase(null);
          setChatLoading(false);
        },
        onRunError: (err) => {
          antMessage.error(err);
          setFeedRunning(false);
          setStreamPhase(null);
          setChatLoading(false);
        },
      },
    );
  };

  const runLocalChatStream = () => {
    resetParserForNewRun();
    setComponentTree(null);

    const mockId = pickRandomCompositeMockId();
    const mock = findCompositeMock(mockId);
    if (!mock) {
      antMessage.error(`本地 mock 未找到: ${mockId}`);
      setChatLoading(false);
      return;
    }

    appendChatMessage('assistant', '本地 Mock 回放（无 HTTP 请求，不会出现在 Network 面板）');
    appendChatMessage('assistant', `本地模拟流：场景 ${mock.label}（${mockId}）`);
    setChatStatusLine(`本地模拟 · ${mockId}`);

    const jsonl = documentToJsonl(mock.document as A2UIMessage);
    localJsonlCancelRef.current = replayJsonlChunkStream(
      jsonl,
      {
        onTreeUpdate: () => refreshPreview(),
        onDone: () => {
          applyProtocolSnapshot(
            buildProtocolSnapshotFromDocument(
              mock.document as A2UIMessage,
              `本地模拟 · ${mock.label}`,
            ),
          );
          refreshPreview();
          setChatStatusLine('本地模拟流完成');
          setChatLoading(false);
          localJsonlCancelRef.current = null;
        },
      },
      { chunkSize: 48, chunkDelayMs: AGENT_STREAM_CHUNK_DELAY_MS },
    );
  };

  const handleImageFiles = (files: FileList | File[] | null) => {
    if (!files || (Array.isArray(files) ? files.length === 0 : !files.length)) {
      return;
    }
    void readImageFiles(files)
      .then((dataUrls) => {
        if (dataUrls.length === 0) {
          antMessage.warning('请选择图片文件');
          return;
        }
        setPendingImages((prev) => [...prev, ...dataUrls]);
      })
      .catch(() => antMessage.error('读取图片失败'));
  };

  const handleChatPaste = (event: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = event.clipboardData?.items;
    if (!items?.length) return;

    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) imageFiles.push(file);
      }
    }
    if (imageFiles.length === 0) return;

    event.preventDefault();
    handleImageFiles(imageFiles);
  };

  const handleChatSend = async () => {
    const text = chatInput.trim();
    const images = [...pendingImages];
    if ((!text && images.length === 0) || chatLoading) return;

    cancelAllStreams();
    setStreamSession(null);
    setFeedRunning(false);
    setStreamPhase(null);
    setChatInput('');
    setPendingImages([]);
    setChatLoading(true);
    setServerJsonStatus(null);
    setServerJsonError(null);
    chatStickToBottomRef.current = true;
    appendChatMessage('user', text || '（参考图片）', images.length ? images : undefined);

    const priorChatMessages = chatMessages;
    const hasExistingAgentUi =
      streamSource === 'llm' && !!componentTree && isAgentProtocolSnapshot(protocolSnapshot);
    const agentChatMode = resolveAgentChatMode(text, hasExistingAgentUi);
    const currentA2uiDocument =
      agentChatMode === 'refine'
        ? resolveAgentRefineDocument(streamSource, protocolSnapshot, componentTree)
        : undefined;
    const agentMessages =
      shouldOmitPriorChatForCreate(agentChatMode, hasExistingAgentUi) ||
      shouldOmitPriorChatForRefine(agentChatMode, !!currentA2uiDocument)
        ? buildA2uiAgentMessages([], {
            content: text || '（参考图片）',
            images: images.length ? images : undefined,
          })
        : buildA2uiAgentMessages(priorChatMessages, {
            content: text || '（参考图片）',
            images: images.length ? images : undefined,
          });

    try {
      if (llmOnlyMode) {
        await runLlmChat(text);
        return;
      }
      if (streamSource === 'llm') {
        await runLlmA2uiChat(text, images, agentMessages, currentA2uiDocument, agentChatMode);
      } else if (streamSource === 'server') {
        await runServerChatStream(text);
      } else {
        runLocalChatStream();
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        setChatStatusLine('已取消');
      } else {
        antMessage.error(error instanceof Error ? error.message : '请求失败');
      }
      setChatLoading(false);
    }
  };

  const showLlmConfigBanner =
    !llmOnlyMode && streamSource === 'llm' && llmStatus !== null && !llmStatus.configured;

  const streamStatusText = getStreamStatusText(feedRunning, streamPhase);

  const previewPlaceholder = getPreviewPlaceholder({
    llmOnlyMode,
    serverJsonLoading,
    chatLoading,
    feedRunning,
    streamPhase,
    selectedMock,
  });

  const toolbarStatusParts = buildToolbarStatusParts({
    serverJsonStatus,
    serverJsonError,
    chatStatusLine,
    streamStatusText,
    lastUserAction,
  });

  const defaultToolbarHint = getDefaultToolbarHint({
    componentTree,
    selectedMock,
    streamStatusText,
  });

  return (
    <ConfigProvider theme={{ token: { colorPrimary: previewPrimaryColor } }}>
      <div
        style={{
          padding: 12,
          height: '100%',
          boxSizing: 'border-box',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          minHeight: 0,
        }}
      >
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'flex',
            flexDirection: 'column',
            background: '#fff',
            border: '1px solid #f0f0f0',
            borderRadius: 8,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              flex: 1,
              minHeight: 0,
              display: 'flex',
              alignItems: 'stretch',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 0,
                padding: 12,
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              <PlaygroundToolbar
                selectedMockId={selectedMockId}
                streamSource={streamSource}
                feedRunning={feedRunning}
                serverJsonLoading={serverJsonLoading}
                chatLoading={chatLoading}
                llmOnlyMode={llmOnlyMode}
                onMockChange={handleMockChange}
                onStreamSourceChange={setStreamSource}
                onSimulateStream={handleSimulateStream}
                onServerJsonRun={() => void handleServerJsonRun()}
                onOpenStore={handleOpenStoreModal}
                onOpenJson={handleOpenJsonModal}
              />
              {toolbarStatusParts.length > 0 ? (
                <AntText
                  type="secondary"
                  style={{
                    fontSize: 12,
                    display: 'block',
                    lineHeight: 1.4,
                    marginBottom: 8,
                  }}
                  ellipsis
                >
                  {toolbarStatusParts.join(' · ')}
                </AntText>
              ) : (
                <AntText
                  type="secondary"
                  style={{ fontSize: 12, display: 'block', marginBottom: 8 }}
                >
                  {defaultToolbarHint}
                </AntText>
              )}
              <PlaygroundPreviewHeader
                llmOnlyMode={llmOnlyMode}
                pickMode={pickMode}
                pickedComponentId={pickedComponentId}
                componentTree={componentTree}
                chatLoading={chatLoading}
                pickIdControlRef={onboardingPickIdControlRef}
                onOpenEvalCases={() => setEvalCasesOpen(true)}
                onPickModeChange={setPickMode}
                onClearPickedId={() => setPickedComponentId(null)}
              />
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  overflow: 'hidden',
                }}
              >
                <PlaygroundPreview
                  previewContainerRef={previewContainerRef}
                  previewElement={previewElement}
                  previewPlaceholder={previewPlaceholder}
                  previewWarning={previewWarning}
                  showLlmConfigBanner={showLlmConfigBanner}
                  onDismissPreviewWarning={() => setPreviewWarning(null)}
                  pickMode={pickMode}
                  llmOnlyMode={llmOnlyMode}
                  componentTree={componentTree}
                  previewPrimaryColor={previewPrimaryColor}
                  surfacePreviewStyle={surfacePreviewStyle}
                  onPreviewPick={handlePreviewPick}
                />
              </div>
            </div>

            <PlaygroundChatPanel
              chatScrollRef={chatScrollRef}
              chatInputRef={chatInputRef}
              onboardingChatComposerRef={onboardingChatComposerRef}
              onboardingImageButtonRef={onboardingImageButtonRef}
              onboardingLlmOnlySwitchRef={onboardingLlmOnlySwitchRef}
              chatMessages={chatMessages}
              chatInput={chatInput}
              chatLoading={chatLoading}
              chatStatusLine={chatStatusLine}
              pendingImages={pendingImages}
              llmOnlyMode={llmOnlyMode}
              streamSource={streamSource}
              pickMode={pickMode}
              feedRunning={feedRunning}
              serverJsonLoading={serverJsonLoading}
              onChatScroll={handleChatScroll}
              onReopenOnboarding={reopenOnboarding}
              onLlmOnlyModeChange={handleLlmOnlyModeChange}
              onChatInputChange={setChatInput}
              onChatPaste={handleChatPaste}
              onChatSend={handleChatSend}
              onImageFiles={handleImageFiles}
              onRemovePendingImage={(index) =>
                setPendingImages((prev) => prev.filter((_, i) => i !== index))
              }
            />
          </div>
        </div>

        <PlaygroundOnboardingTour
          open={onboardingOpen}
          targets={{
            chatComposer: onboardingChatComposerRef,
            imageButton: onboardingImageButtonRef,
            llmOnlySwitch: onboardingLlmOnlySwitchRef,
            pickIdControl: onboardingPickIdControlRef,
          }}
          onClose={finishOnboarding}
        />

        <EvalCasesModal
          open={evalCasesOpen}
          onClose={() => setEvalCasesOpen(false)}
          onApply={handleApplyEvalCase}
        />

        <ProtocolJsonModal
          open={jsonModalOpen}
          protocolSnapshot={protocolSnapshot}
          protocolJsonTab={protocolJsonTab}
          onClose={() => setJsonModalOpen(false)}
          onTabChange={setProtocolJsonTab}
          onCopy={() => void handleCopyProtocolJson()}
          onRefreshStore={refreshStoreSnapshot}
        />

        <StoreDebugModal
          open={storeOpen}
          storeSnapshot={storeSnapshot}
          onClose={() => setStoreOpen(false)}
          onRefresh={refreshStoreSnapshot}
        />
      </div>
    </ConfigProvider>
  );
}
