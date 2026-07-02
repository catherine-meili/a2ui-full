import type { DataModelUpdate } from 'a2ui-core';

/** A2UI data-binding value types aligned with standard_catalog_definition.json */

export interface StringBinding {
  literalString?: string;
  path?: string;
}

export interface BooleanBinding {
  literalBoolean?: boolean;
  path?: string;
}

export interface NumberBinding {
  literalNumber?: number;
  path?: string;
}

export interface StringArrayBinding {
  literalArray?: string[];
  path?: string;
}

export type FlexDistribution =
  | 'start'
  | 'center'
  | 'end'
  | 'spaceBetween'
  | 'spaceAround'
  | 'spaceEvenly';

export type FlexAlignment = 'start' | 'center' | 'end' | 'stretch';

export interface ChildrenDefinition {
  explicitList?: string[];
  template?: {
    componentId: string;
    dataBinding: string;
  };
}

export interface ActionContextEntry {
  key: string;
  value: {
    path?: string;
    literalString?: string;
    literalNumber?: number;
    literalBoolean?: boolean;
  };
}

export type ActionHandlerType = 'userAction' | 'localDataModelUpdate';

export interface ActionDefinition {
  name: string;
  /** Default userAction (v0.8). localDataModelUpdate is client-side only. */
  handler?: ActionHandlerType;
  context?: ActionContextEntry[];
  /** Required when handler is localDataModelUpdate */
  dataModelUpdate?: DataModelUpdate;
}

export type IconName =
  | 'accountCircle'
  | 'add'
  | 'arrowBack'
  | 'arrowForward'
  | 'attachFile'
  | 'calendarToday'
  | 'call'
  | 'camera'
  | 'check'
  | 'close'
  | 'delete'
  | 'download'
  | 'edit'
  | 'event'
  | 'error'
  | 'favorite'
  | 'favoriteOff'
  | 'folder'
  | 'help'
  | 'home'
  | 'info'
  | 'locationOn'
  | 'lock'
  | 'lockOpen'
  | 'mail'
  | 'menu'
  | 'moreVert'
  | 'moreHoriz'
  | 'notificationsOff'
  | 'notifications'
  | 'payment'
  | 'person'
  | 'phone'
  | 'photo'
  | 'print'
  | 'refresh'
  | 'search'
  | 'send'
  | 'settings'
  | 'share'
  | 'shoppingCart'
  | 'star'
  | 'starHalf'
  | 'starOff'
  | 'upload'
  | 'visibility'
  | 'visibilityOff'
  | 'warning';
