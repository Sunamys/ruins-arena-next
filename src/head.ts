import * as T from 'three';
import { PAINT as BOW } from './bow';
import { GLOVE, PAINT } from './lady';
import { HANDS, PAINT as ORACLE, STAFF } from './oracle';
import { PAINT as POT } from './pot';
import { GLOVES, PAINT as KING, SWORD } from './pendragon';
import { tex } from './world';
/** The paintings that everyone wears. */
type Picture = 'king' | 'gloves' | 'sword' | 'lady' | 'glove' | 'bow' | 'oracle' | 'hands' | 'staff' | 'pot'; const pictures = {} as Record<Picture, HTMLCanvasElement>;
/** Opens the paintings. Wait for it before the first fighter is built. */
export const unroll = () => Promise.all(([['king', KING], ['gloves', GLOVES], ['sword', SWORD], ['lady', PAINT], ['glove', GLOVE], ['bow', BOW], ['oracle', ORACLE], ['hands', HANDS], ['staff', STAFF], ['pot', POT]] as const).map(async ([k, src]) => { const i = new Image(); i.src = src; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); pictures[k] = c; })).then(() => {});
/** One of the paintings, for a material. Everyone who wears it shares it on the graphics card. */
const hung = new Map<Picture, T.Texture>(); export const picture = (k: Picture) => { let t = hung.get(k); if (!t) hung.set(k, t = tex(pictures[k])); return t; };
