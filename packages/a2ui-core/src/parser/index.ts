import {
  ErrorType,
  type HydrateNode,
  type RenderMap,
  type RenderFunction,
  type Surface,
  type A2uiStore,
} from "../store";
import { JsonStreamBuffer, type JsonStreamBufferMode } from "../buffer";
import { buildComponentTree, type ComponentTree } from "../treeBuilder";
import { resolveComponentBindings } from "../dataModel";

export type { ComponentTree } from "../treeBuilder";

export type { RenderMap, RenderFunction };

export interface A2UIMessage {
  beginRendering?: BeginRendering;
  surfaceUpdate?: SurfaceUpdate;
  dataModelUpdate?: DataModelUpdate;
  deleteSurface?: DeleteSurface;
}

export interface BeginRendering {
  surfaceId: string;
  catalogId?: string;
  root: string;
  styles?: Record<string, unknown>;
}

export interface SurfaceUpdate {
  surfaceId: string;
  components: Component[];
}

export interface Component {
  id: string;
  weight?: number;
  component: Record<string, unknown>;
}

export interface DataModelUpdate {
  surfaceId: string;
  path?: string;
  contents: DataEntry[];
}

export interface DataEntry {
  key: string;
  valueString?: string;
  valueNumber?: number;
  valueBoolean?: boolean;
  valueMap?: MapEntry[];
}

export interface MapEntry {
  key: string;
  valueString?: string;
  valueNumber?: number;
  valueBoolean?: boolean;
  valueMap?: MapEntry[];
}

export interface DeleteSurface {
  surfaceId: string;
}

export interface ParseMessageResult {
  surface?: Surface;
  hydrateNodes?: HydrateNode[];
  componentTree?: ComponentTree;
  dataModelUpdate?: DataModelUpdate;
  deleteSurface?: DeleteSurface;
}

export interface ParseContext {
  rootId?: string;
  surfaceId?: string;
  /** beginRendering.styles — surface theme (font, primaryColor) */
  surfaceStyles?: Record<string, unknown>;
}

export interface ParseStepLog {
  index: number;
  messageType:
    | "beginRendering"
    | "surfaceUpdate"
    | "dataModelUpdate"
    | "deleteSurface"
    | "unknown";
  componentIds: string[];
  totalComponents: number;
  hasComponentTree: boolean;
}

export interface ParseStreamOptions {
  /** 流结束时冲刷剩余 buffer */
  flush?: boolean;
  /** jsonl：agent 逐行流式；document：整包 JSON 凑齐后转换 */
  bufferMode?: JsonStreamBufferMode;
}

export interface ParseStreamResult {
  results: ParseMessageResult[];
  pending: string;
  hasPending: boolean;
}

export class A2UIParser {
  private static instance: A2UIParser;
  private store: A2uiStore | null = null;
  private context: ParseContext = {};
  private renderTree: ((tree: ComponentTree | null) => void) | null = null;
  private streamBuffer: JsonStreamBuffer | null = null;

  static getInstance(): A2UIParser {
    if (!A2UIParser.instance) {
      A2UIParser.instance = new A2UIParser();
    }
    return A2UIParser.instance;
  }
  // 设置 store
  setStore(store: A2uiStore | null): void {
    this.store = store;
    this.context = {};
    this.resetStreamBuffer();
  }
  getStore(): A2uiStore | null {
    return this.store;
  }
  // 重置流缓冲区
  resetStreamBuffer(mode?: JsonStreamBufferMode): void {
    if (mode) {
      this.streamBuffer = new JsonStreamBuffer({ mode });
      return;
    }
    this.streamBuffer?.reset();
    this.streamBuffer = null;
  }
  /** 重置解析上下文（新文档 / clear store 后必须调用，否则 getComponentTree 可能用旧 rootId） */
  resetContext(): void {
    this.context = {};
  }
  /** 新文档首屏：清空 store + 解析上下文 + 流 buffer */
  resetForNewDocument(): void {
    this.store?.getState().clear();
    this.resetContext();
    this.resetStreamBuffer();
  }
  // 获取流缓冲区剩余数据
  getStreamBufferPending(): string {
    return this.streamBuffer?.getPending() ?? "";
  }
  // 设置渲染树
  setRenderTree(
    renderTree: ((tree: ComponentTree | null) => void) | null,
  ): void {
    this.renderTree = renderTree;
  }
  // 获取上下文
  getContext(): ParseContext {
    return { ...this.context };
  }

  /** Surface theme from beginRendering.styles (merged across incremental updates) */
  getSurfaceStyles(): Record<string, unknown> {
    return { ...(this.context.surfaceStyles ?? {}) };
  }
  // 渲染组件（解析 path 绑定后再调用 renderMap）
  private renderComponent(
    componentData: Record<string, unknown>,
    surfaceId: string,
  ): unknown {
    if (!this.store) {
      return componentData;
    }

    const state = this.store.getState();
    const renderMap = state.renderMap;
    if (!renderMap) {
      return componentData;
    }

    const dataModel = state.getDataModel(surfaceId) ?? {};
    const resolvedComponent = resolveComponentBindings(componentData, dataModel);

    const componentName = Object.keys(resolvedComponent)[0];
    const componentProps = resolvedComponent[componentName] as Record<
      string,
      unknown
    >;
    if (renderMap[componentName]) {
      return renderMap[componentName](componentProps);
    }

    state.addError({
      type: ErrorType.PARE_ERROR,
      content: `Component "${componentName}" is not registered in renderMap`,
    });
    return componentData;
  }

  /** dataModelUpdate 后按 protocal 重新解析绑定并刷新 _vnode */
  private refreshSurfaceHydrateNodes(surfaceId: string): void {
    if (!this.store) return;

    const state = this.store.getState();

    for (const [componentId, node] of Object.entries(state.hydrateNodeMap)) {
      if (node.ownerSurfaceId !== surfaceId) continue;

      try {
        const parsed = JSON.parse(node.protocal) as {
          component?: Record<string, unknown>;
        };
        if (!parsed.component) continue;

        const _vnode = this.renderComponent(parsed.component, surfaceId);
        state.updateHydrateNode(componentId, { _vnode });
      } catch {
        // ignore malformed protocal
      }
    }
  }

  parseMessage(message: A2UIMessage): ParseMessageResult;
  parseMessage(chunk: string, options?: ParseStreamOptions): ParseStreamResult;
  parseMessage(
    input: A2UIMessage | string,
    options?: ParseStreamOptions,
  ): ParseMessageResult | ParseStreamResult {
    if (typeof input === "string") {
      return this.parseStreamChunk(input, options);
    }

    return this.parseA2UIMessage(input);
  }

  /** 追加不完整 JSON / JSONL chunk，buffer 凑齐后自动 parseMessage */
  parseStreamChunk(
    chunk: string,
    options: ParseStreamOptions = {},
  ): ParseStreamResult {
    if (!this.streamBuffer) {
      this.streamBuffer = new JsonStreamBuffer({
        mode: options.bufferMode ?? "jsonl",
      });
    }

    const readyMessages = this.streamBuffer.append(chunk);
    const flushedMessages = options.flush ? this.streamBuffer.flush() : [];
    const messages = [...readyMessages, ...flushedMessages];
    const results = messages.map((message) => this.parseA2UIMessage(message));

    return {
      results,
      pending: this.streamBuffer.getPending(),
      hasPending: this.streamBuffer.getPending().length > 0,
    };
  }
  // 解析 A2UI 消息
  private parseA2UIMessage(message: A2UIMessage): ParseMessageResult {
    let result: ParseMessageResult;

    if (message.beginRendering) {
      result = this.parseBeginRendering(message.beginRendering);
      if (message.beginRendering.styles) {
        this.context = {
          ...this.context,
          surfaceStyles: {
            ...this.context.surfaceStyles,
            ...message.beginRendering.styles,
          },
        };
      }
    } else if (message.surfaceUpdate) {
      result = this.parseSurfaceUpdate(message.surfaceUpdate);
    } else if (message.dataModelUpdate) {
      result = this.parseDataModelUpdate(message.dataModelUpdate);
    } else if (message.deleteSurface) {
      result = this.parseDeleteSurface(message.deleteSurface);
    } else {
      throw new Error("Invalid A2UI message: no action specified");
    }

    if (this.store) {
      this.applyToStore(result);
      result.componentTree = this.getComponentTree() ?? undefined;
      this.notifyRenderTree();
    }

    return result;
  }

  private notifyRenderTree(): void {
    if (!this.renderTree) return;
    this.renderTree(this.getComponentTree());
  }

  parseMessages(messages: A2UIMessage[]): ParseMessageResult[] {
    return messages.map((message) => this.parseA2UIMessage(message));
  }

  getComponentTree(rootId?: string): ComponentTree | null {
    if (!this.store) return null;

    const state = this.store.getState();
    const nodes = Object.values(state.hydrateNodeMap);
    if (nodes.length === 0) return null;

    const resolvedRootId = this.resolveRootComponentId(rootId);
    if (!resolvedRootId) return null;

    try {
      return buildComponentTree(nodes, resolvedRootId);
    } catch {
      return null;
    }
  }

  /** 在 context 与 store 不一致时（如 clear 后未 resetContext）回退到 surface.rootNode */
  private resolveRootComponentId(explicitRootId?: string): string | null {
    if (!this.store) return null;

    const state = this.store.getState();
    const nodes = Object.values(state.hydrateNodeMap);
    if (nodes.length === 0) return null;

    const candidates: string[] = [];
    if (explicitRootId) candidates.push(explicitRootId);
    if (this.context.rootId) candidates.push(this.context.rootId);

    const contextSurface = this.context.surfaceId
      ? state.getSurface(this.context.surfaceId)
      : undefined;
    if (contextSurface?.rootNode.componentId) {
      candidates.push(contextSurface.rootNode.componentId);
    }

    for (const surface of Object.values(state.surfaceMap)) {
      candidates.push(surface.rootNode.componentId);
    }

    candidates.push(nodes[0]!.componentId);

    for (const componentId of candidates) {
      if (state.getHydrateNode(componentId)) return componentId;
    }

    return null;
  }

  getDataModel(surfaceId?: string): Record<string, unknown> {
    if (!this.store) return {};

    const resolvedSurfaceId = surfaceId ?? this.context.surfaceId;
    if (!resolvedSurfaceId) return {};

    return this.store.getState().getDataModel(resolvedSurfaceId) ?? {};
  }

  // 创建解析步骤日志
  createParseStepLog(index: number, result: ParseMessageResult): ParseStepLog {
    return {
      index,
      messageType: this.getMessageType(result),
      componentIds: result.hydrateNodes?.map((node) => node.componentId) ?? [],
      totalComponents: this.store
        ? Object.keys(this.store.getState().hydrateNodeMap).length
        : 0,
      hasComponentTree: this.getComponentTree() != null,
    };
  }

  private getMessageType(
    result: ParseMessageResult,
  ): ParseStepLog["messageType"] {
    if (result.surface?.beginrender) return "beginRendering";
    if (result.hydrateNodes?.length) return "surfaceUpdate";
    if (result.dataModelUpdate) return "dataModelUpdate";
    if (result.deleteSurface) return "deleteSurface";
    return "unknown";
  }
  // 标记组件已挂载
  markHydrateNodeMounted(componentId: string): void {
    if (!this.store) return;

    const node = this.store.getState().getHydrateNode(componentId);
    if (!node || node.hasMounted) return;

    this.store.getState().updateHydrateNode(componentId, { hasMounted: true });
  }
  // 应用结果到 store
  private applyToStore(result: ParseMessageResult): void {
    if (!this.store) return;

    const state = this.store.getState();

    if (result.surface?.beginrender) {
      const existing = state.getSurface(result.surface.surfaceId);
      if (existing && this.context.surfaceId === result.surface.surfaceId) {
        this.context = {
          ...this.context,
          surfaceId: result.surface.surfaceId,
          rootId: result.surface.rootNode.componentId,
        };
        return;
      }

      state.addSurface(result.surface);
      this.context = {
        ...this.context,
        rootId: result.surface.rootNode.componentId,
        surfaceId: result.surface.surfaceId,
      };
      return;
    }

    if (result.hydrateNodes?.length) {
      for (const node of result.hydrateNodes) {
        const existing = state.getHydrateNode(node.componentId);
        state.addHydrateNode({
          ...node,
          hasMounted: existing?.hasMounted ?? false,
        });
      }

      const surfaceId = this.context.surfaceId ?? result.surface?.surfaceId;
      const rootId =
        this.context.rootId ?? result.surface?.rootNode.componentId;

      if (surfaceId && rootId) {
        const rootNode = state.getHydrateNode(rootId);
        if (rootNode) {
          if (state.getSurface(surfaceId)) {
            state.updateSurface(surfaceId, {
              beginrender: false,
              rootNode,
            });
          } else {
            state.addSurface({
              surfaceId,
              beginrender: false,
              rootNode,
            });
          }
          this.context = { ...this.context, rootId, surfaceId };
        }
      }
    }

    if (result.deleteSurface) {
      state.removeSurface(result.deleteSurface.surfaceId);
      state.removeDataModel(result.deleteSurface.surfaceId);
      if (this.context.surfaceId === result.deleteSurface.surfaceId) {
        this.context = {};
      }
    }

    if (result.dataModelUpdate) {
      const surfaceId =
        result.dataModelUpdate.surfaceId ??
        this.context.surfaceId ??
        result.surface?.surfaceId;
      const update =
        surfaceId && !result.dataModelUpdate.surfaceId
          ? { ...result.dataModelUpdate, surfaceId }
          : result.dataModelUpdate;
      state.applyDataModelUpdate(update);
      if (update.surfaceId) {
        this.refreshSurfaceHydrateNodes(update.surfaceId);
      }
    }
  }
  // 解析 BeginRendering 消息
  parseBeginRendering(beginRendering: BeginRendering): { surface: Surface } {
    const tempRootNode: HydrateNode = {
      componentId: beginRendering.root,
      _vnode: {},
      ownerSurfaceId: beginRendering.surfaceId,
      protocal: JSON.stringify({ id: beginRendering.root, component: {} }),
    };

    const surface: Surface = {
      surfaceId: beginRendering.surfaceId,
      beginrender: true,
      rootNode: tempRootNode,
    };
    return { surface };
  }
  // 解析 SurfaceUpdate 消息
  parseSurfaceUpdate(surfaceUpdate: SurfaceUpdate): {
    surface?: Surface;
    hydrateNodes: HydrateNode[];
    componentTree?: ComponentTree;
  } {
    if (surfaceUpdate.components.length === 0) {
      return { hydrateNodes: [] };
    }

    const hydrateNodes: HydrateNode[] = surfaceUpdate.components.map(
      (component) => ({
        componentId: component.id,
        _vnode: this.renderComponent(component.component, surfaceUpdate.surfaceId),
        ownerSurfaceId: surfaceUpdate.surfaceId,
        protocal: JSON.stringify(component),
      }),
    );

    const rootHydrateNode = hydrateNodes.find(
      (node) => node.componentId === surfaceUpdate.components[0]?.id,
    );

    if (!rootHydrateNode) {
      throw new Error("Root component not found in surfaceUpdate");
    }

    const surface: Surface = {
      surfaceId: surfaceUpdate.surfaceId,
      beginrender: false,
      rootNode: rootHydrateNode,
    };

    return {
      surface,
      hydrateNodes,
      componentTree: buildComponentTree(hydrateNodes),
    };
  }
  // 解析 DataModelUpdate 消息
  parseDataModelUpdate(dataModelUpdate: DataModelUpdate): {
    dataModelUpdate: DataModelUpdate;
  } {
    return { dataModelUpdate };
  }
  // 解析 DeleteSurface 消息
  parseDeleteSurface(deleteSurface: DeleteSurface): {
    deleteSurface: DeleteSurface;
  } {
    return { deleteSurface };
  }
  // 解析 JSONL 消息
  parseJSONL(jsonl: string): ParseMessageResult[] {
    this.resetStreamBuffer("jsonl");
    return this.parseStreamChunk(`${jsonl}\n`, {
      flush: true,
      bufferMode: "jsonl",
    }).results;
  }
  // 将 A2UI 消息转换为 JSONL 字符串
  stringifyJSONL(messages: A2UIMessage[]): string {
    return messages.map((message) => JSON.stringify(message)).join("\n");
  }
  // 构建组件树
  treeBuild(hydrateNodes: HydrateNode[]): ComponentTree {
    return buildComponentTree(hydrateNodes);
  }
}

export const a2uiParser = A2UIParser.getInstance();
