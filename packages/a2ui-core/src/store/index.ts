import { createStore, type StoreApi } from 'zustand/vanilla';
import type { DataModel, DataModelUpdatePayload } from '../dataModel';
import { applyDataModelUpdate } from '../dataModel';

export enum ErrorType {
  PARE_ERROR = 'PARE_ERROR',
}

export interface A2uiError {
  type: ErrorType;
  content: string;
}

export interface HydrateNode {
  componentId: string;
  _vnode: unknown;
  ownerSurfaceId: string;
  protocal: string;
  /** stream 场景：新组件为 false，淡入动画结束后置为 true */
  hasMounted?: boolean;
}

export interface Surface {
  surfaceId: string;
  beginrender: boolean;
  rootNode: HydrateNode;
}

export type RenderFunction = (props: Record<string, unknown>) => unknown;

export interface RenderMap {
  [componentName: string]: RenderFunction;
}

export type { DataModel, DataModelUpdatePayload } from '../dataModel';

export interface A2uiStoreState {
  surfaceMap: Record<string, Surface>;
  hydrateNodeMap: Record<string, HydrateNode>;
  dataModelMap: Record<string, DataModel>;
  errorMap: Record<string, A2uiError>;
  renderMap: RenderMap | null;

  addSurface: (surface: Surface) => void;
  updateSurface: (surfaceId: string, updates: Partial<Surface>) => void;
  removeSurface: (surfaceId: string) => void;
  getSurface: (surfaceId: string) => Surface | undefined;

  addHydrateNode: (node: HydrateNode) => void;
  updateHydrateNode: (componentId: string, updates: Partial<HydrateNode>) => void;
  removeHydrateNode: (componentId: string) => void;
  getHydrateNode: (componentId: string) => HydrateNode | undefined;

  addError: (error: A2uiError) => string;
  updateError: (errorId: string, updates: Partial<A2uiError>) => void;
  removeError: (errorId: string) => void;
  getError: (errorId: string) => A2uiError | undefined;
  getErrors: () => A2uiError[];

  setRenderMap: (renderMap: RenderMap) => void;
  getRenderMap: () => RenderMap | null;

  getDataModel: (surfaceId: string) => DataModel | undefined;
  setDataModel: (surfaceId: string, model: DataModel) => void;
  applyDataModelUpdate: (update: DataModelUpdatePayload) => DataModel;
  removeDataModel: (surfaceId: string) => void;

  clear: () => void;
}

export type A2uiStore = StoreApi<A2uiStoreState>;

let errorIdCounter = 0;

function createErrorId(): string {
  errorIdCounter += 1;
  return `error-${Date.now()}-${errorIdCounter}`;
}

export const createA2uiStore = (): A2uiStore =>
  createStore<A2uiStoreState>((set, get) => ({
    surfaceMap: {},
    hydrateNodeMap: {},
    dataModelMap: {},
    errorMap: {},
    renderMap: null,

    addSurface: (surface) =>
      set((state) => ({
        surfaceMap: { ...state.surfaceMap, [surface.surfaceId]: surface },
      })),

    updateSurface: (surfaceId, updates) =>
      set((state) => {
        const existing = state.surfaceMap[surfaceId];
        if (!existing) return state;
        return {
          surfaceMap: {
            ...state.surfaceMap,
            [surfaceId]: { ...existing, ...updates },
          },
        };
      }),

    removeSurface: (surfaceId) =>
      set((state) => {
        const hydrateNodeMap = { ...state.hydrateNodeMap };
        for (const [componentId, node] of Object.entries(hydrateNodeMap)) {
          if (node.ownerSurfaceId === surfaceId) {
            delete hydrateNodeMap[componentId];
          }
        }
        const surfaceMap = { ...state.surfaceMap };
        delete surfaceMap[surfaceId];
        const dataModelMap = { ...state.dataModelMap };
        delete dataModelMap[surfaceId];
        return { surfaceMap, hydrateNodeMap, dataModelMap };
      }),

    getSurface: (surfaceId) => get().surfaceMap[surfaceId],

    addHydrateNode: (node) =>
      set((state) => ({
        hydrateNodeMap: { ...state.hydrateNodeMap, [node.componentId]: node },
      })),

    updateHydrateNode: (componentId, updates) =>
      set((state) => {
        const existing = state.hydrateNodeMap[componentId];
        if (!existing) return state;

        const updatedNode = { ...existing, ...updates };
        const hydrateNodeMap = {
          ...state.hydrateNodeMap,
          [componentId]: updatedNode,
        };

        const surfaceMap = { ...state.surfaceMap };
        for (const [surfaceId, surface] of Object.entries(surfaceMap)) {
          if (surface.rootNode.componentId === componentId) {
            surfaceMap[surfaceId] = { ...surface, rootNode: updatedNode };
          }
        }

        return { hydrateNodeMap, surfaceMap };
      }),

    removeHydrateNode: (componentId) =>
      set((state) => {
        const hydrateNodeMap = { ...state.hydrateNodeMap };
        delete hydrateNodeMap[componentId];
        return { hydrateNodeMap };
      }),

    getHydrateNode: (componentId) => get().hydrateNodeMap[componentId],

    addError: (error) => {
      const errorId = createErrorId();
      set((state) => ({
        errorMap: { ...state.errorMap, [errorId]: error },
      }));
      return errorId;
    },

    updateError: (errorId, updates) =>
      set((state) => {
        const existing = state.errorMap[errorId];
        if (!existing) return state;
        return {
          errorMap: {
            ...state.errorMap,
            [errorId]: { ...existing, ...updates },
          },
        };
      }),

    removeError: (errorId) =>
      set((state) => {
        const errorMap = { ...state.errorMap };
        delete errorMap[errorId];
        return { errorMap };
      }),

    getError: (errorId) => get().errorMap[errorId],
    getErrors: () => Object.values(get().errorMap),

    setRenderMap: (renderMap) => set({ renderMap }),
    getRenderMap: () => get().renderMap,

    getDataModel: (surfaceId) => get().dataModelMap[surfaceId],
    setDataModel: (surfaceId, model) =>
      set((state) => ({
        dataModelMap: { ...state.dataModelMap, [surfaceId]: model },
      })),
    applyDataModelUpdate: (update) => {
      const current = get().dataModelMap[update.surfaceId] ?? {};
      const nextModel = applyDataModelUpdate(current, update);
      set((state) => ({
        dataModelMap: {
          ...state.dataModelMap,
          [update.surfaceId]: nextModel,
        },
      }));
      return nextModel;
    },
    removeDataModel: (surfaceId) =>
      set((state) => {
        const dataModelMap = { ...state.dataModelMap };
        delete dataModelMap[surfaceId];
        return { dataModelMap };
      }),

    clear: () =>
      set((state) => ({
        surfaceMap: {},
        hydrateNodeMap: {},
        dataModelMap: {},
        errorMap: {},
        renderMap: state.renderMap,
      })),
  }));

export const a2uiStore = createA2uiStore();
