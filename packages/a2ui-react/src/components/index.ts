import React from 'react';
import { Text, type TextProps } from './Text';
import { Column, type ColumnProps } from './Column';
import { Row, type RowProps } from './Row';
import { Image, type ImageProps } from './Image';
import { Icon, type IconProps } from './Icon';
import { Video, type VideoProps } from './Video';
import { AudioPlayer, type AudioPlayerProps } from './AudioPlayer';
import { List, type ListProps } from './List';
import { Card, type CardProps } from './Card';
import { Tabs, type TabsProps } from './Tabs';
import { Divider, type DividerProps } from './Divider';
import { Modal, type ModalProps } from './Modal';
import { Button, type ButtonProps } from './Button';
import { CheckBox, type CheckBoxProps } from './CheckBox';
import { TextField, type TextFieldProps } from './TextField';
import { DateTimeInput, type DateTimeInputProps } from './DateTimeInput';
import { MultipleChoice, type MultipleChoiceProps } from './MultipleChoice';
import { Slider, type SliderProps } from './Slider';
import { StatusBadge, type StatusBadgeProps } from './StatusBadge';
import { SectionPanel, type SectionPanelProps } from './SectionPanel';
import { StreamFade, type StreamFadeProps } from './StreamFade';

export interface RenderFunction {
  (props: Record<string, unknown>): React.ReactElement;
}

export interface RenderMap {
  [componentName: string]: RenderFunction;
}

/** Standard catalog render map — all 18 atomic components from v0_8 standard_catalog_definition.json */
export const renderMap: RenderMap = {
  Text: (props) => React.createElement(Text, props as unknown as TextProps),
  Image: (props) => React.createElement(Image, props as unknown as ImageProps),
  Icon: (props) => React.createElement(Icon, props as unknown as IconProps),
  Video: (props) => React.createElement(Video, props as unknown as VideoProps),
  AudioPlayer: (props) =>
    React.createElement(AudioPlayer, props as unknown as AudioPlayerProps),
  Row: (props) => React.createElement(Row, props as unknown as RowProps),
  Column: (props) => React.createElement(Column, props as unknown as ColumnProps),
  List: (props) => React.createElement(List, props as unknown as ListProps),
  Card: (props) => React.createElement(Card, props as unknown as CardProps),
  Tabs: (props) => React.createElement(Tabs, props as unknown as TabsProps),
  Divider: (props) => React.createElement(Divider, props as unknown as DividerProps),
  Modal: (props) => React.createElement(Modal, props as unknown as ModalProps),
  Button: (props) => React.createElement(Button, props as unknown as ButtonProps),
  CheckBox: (props) => React.createElement(CheckBox, props as unknown as CheckBoxProps),
  TextField: (props) =>
    React.createElement(TextField, props as unknown as TextFieldProps),
  DateTimeInput: (props) =>
    React.createElement(DateTimeInput, props as unknown as DateTimeInputProps),
  MultipleChoice: (props) =>
    React.createElement(MultipleChoice, props as unknown as MultipleChoiceProps),
  Slider: (props) => React.createElement(Slider, props as unknown as SliderProps),
  StatusBadge: (props) =>
    React.createElement(StatusBadge, props as unknown as StatusBadgeProps),
  SectionPanel: (props) =>
    React.createElement(SectionPanel, props as unknown as SectionPanelProps),
};

export {
  Text,
  Column,
  Row,
  Image,
  Icon,
  Video,
  AudioPlayer,
  List,
  Card,
  Tabs,
  Divider,
  Modal,
  Button,
  CheckBox,
  TextField,
  DateTimeInput,
  MultipleChoice,
  Slider,
  StatusBadge,
  SectionPanel,
  StreamFade,
};

export type {
  TextProps,
  ColumnProps,
  RowProps,
  ImageProps,
  IconProps,
  VideoProps,
  AudioPlayerProps,
  ListProps,
  CardProps,
  TabsProps,
  DividerProps,
  ModalProps,
  ButtonProps,
  CheckBoxProps,
  TextFieldProps,
  DateTimeInputProps,
  MultipleChoiceProps,
  SliderProps,
  StatusBadgeProps,
  SectionPanelProps,
  StreamFadeProps,
};

export type { StatusBadgeVariant } from './StatusBadge';
export type { SectionPanelAccent } from './SectionPanel';

export type {
  StringBinding,
  BooleanBinding,
  NumberBinding,
  StringArrayBinding,
  ActionDefinition,
  IconName,
  FlexDistribution,
  FlexAlignment,
} from './types';

export { STREAM_FADE_DURATION_MS } from './StreamFade';
export { resolveString } from './utils';
