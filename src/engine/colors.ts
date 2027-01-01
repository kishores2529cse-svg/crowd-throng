import type { ColorId, SymbolId } from './types';

export interface ColorMeta {
  id: ColorId;
  name: string;
  fill: string;
  dark: string;
  light: string;
  symbol: SymbolId;
  /** High-contrast ink color used for symbols/text placed on top of `fill`. */
  onColor: string;
}

export const COLOR_ORDER: ColorId[] = [
  'red',
  'green',
  'gold',
  'blue',
  'purple',
  'orange',
  'teal',
  'pink',
];

export const COLORS: Record<ColorId, ColorMeta> = {
  red: {
    id: 'red',
    name: 'Candy Red',
    fill: '#e33b4d',
    dark: '#9e1c2b',
    light: '#ff7c89',
    symbol: 'heart',
    onColor: '#ffffff',
  },
  green: {
    id: 'green',
    name: 'Pine Green',
    fill: '#20a867',
    dark: '#116d40',
    light: '#57dc9b',
    symbol: 'triangle',
    onColor: '#ffffff',
  },
  gold: {
    id: 'gold',
    name: 'Star Gold',
    fill: '#f4bc2e',
    dark: '#b57d08',
    light: '#ffe283',
    symbol: 'star',
    onColor: '#2b1b00',
  },
  blue: {
    id: 'blue',
    name: 'Ice Blue',
    fill: '#2b9cf2',
    dark: '#1564a8',
    light: '#7bc7ff',
    symbol: 'diamond',
    onColor: '#ffffff',
  },
  purple: {
    id: 'purple',
    name: 'Plum Berry',
    fill: '#9758e6',
    dark: '#632da8',
    light: '#c599ff',
    symbol: 'hex',
    onColor: '#ffffff',
  },
  orange: {
    id: 'orange',
    name: 'Ginger Orange',
    fill: '#f07926',
    dark: '#ad4809',
    light: '#ffaf72',
    symbol: 'circle',
    onColor: '#ffffff',
  },
  teal: {
    id: 'teal',
    name: 'Frost Teal',
    fill: '#13b5b5',
    dark: '#097373',
    light: '#64e2e2',
    symbol: 'square',
    onColor: '#05292c',
  },
  pink: {
    id: 'pink',
    name: 'Sugar Pink',
    fill: '#e6549f',
    dark: '#a32868',
    light: '#ff96cc',
    symbol: 'moon',
    onColor: '#ffffff',
  },
};
