/** Which keys do what. Each action has two slots, and a key belongs to one action at a time. */
export const ACTIONS = {
  up: ['Move forward', 'KeyW', 'ArrowUp'], down: ['Move back', 'KeyS', 'ArrowDown'], left: ['Move left', 'KeyA', 'ArrowLeft'], right: ['Move right', 'KeyD', 'ArrowRight'],
  jump: ['Jump', 'Space', ''], dash: ['Dash', 'ShiftLeft', ''], crouch: ['Crouch', 'ControlLeft', 'KeyZ'], scores: ['Scores', 'Tab', ''], info: ['Read abilities', 'F1', ''], dev: ['Developer camera', 'Backquote', ''],
  fire: ['Shoot', 'M0', ''], melee: ['Melee', 'M2', ''], block: ['Block', 'KeyF', ''], reload: ['Reload', 'KeyR', ''],
  q: ['Ability 1', 'Digit1', ''], e: ['Ability 2', 'Digit2', ''], r: ['Ability 3', 'Digit3', ''], c: ['Ultimate', 'Digit4', ''],
} as const;
export type Action = keyof typeof ACTIONS; type Pair = [string, string];
export const NAMES_OF = Object.keys(ACTIONS) as Action[];
const fresh = () => Object.fromEntries(NAMES_OF.map(a => [a, [ACTIONS[a][1], ACTIONS[a][2]]])) as Record<Action, Pair>;
export let bound = fresh();
const SPOT = 'arena.keys', isCode = (c: unknown): c is string => typeof c === 'string' && /^[A-Za-z0-9]{0,24}$/.test(c);
/** The left and right Shift, Ctrl and Alt count as one key. */
export const same = (code: string) => code.replace(/^(Shift|Control|Alt)Right$/, '$1Left');
/** Escape always opens the menu, and the Windows or Command key belongs to the computer. */
export const allowed = (code: string) => code !== '' && code !== 'Escape' && !/^(Meta|OS)/.test(code) && isCode(code);
export function load() {
  bound = fresh(); try { const s = JSON.parse(localStorage.getItem(SPOT) ?? 'null') as Record<string, unknown> | null; if (s) for (const a of NAMES_OF) { const p = s[a] ?? (a === 'block' ? s.parry : undefined); /* its name in older saves */ if (Array.isArray(p) && p.length === 2 && p.every(isCode)) bound[a] = [p[0] as string, p[1] as string]; } /* Saved when right mouse was the other fire and melee was on Q: melee takes its place. */ const alt = s?.alt; if (Array.isArray(alt) && alt.includes('M2')) bound.melee = ['M2', bound.melee.find(c => c && c !== 'KeyQ') ?? '']; } catch { /* storage blocked or damaged: the usual keys */ }
}
const save = () => { try { localStorage.setItem(SPOT, JSON.stringify(bound)); } catch { /* storage blocked: they last until the page closes */ } };
export function reset() { bound = fresh(); try { localStorage.removeItem(SPOT); } catch { /* nothing saved */ } }
/** Put a key in a slot, or empty the slot with ''. If another slot had that key, it gets this slot's old one in exchange. Returns the other action that changed. */
export function bind(a: Action, slot: 0 | 1, code: string): Action | null {
  code = same(code); const old = bound[a][slot]; let other: Action | null = null; if (code && code !== old) for (const b of NAMES_OF) for (const i of [0, 1] as const) if (bound[b][i] === code) { bound[b][i] = old; if (b !== a) other = b; } bound[a][slot] = code; save(); return other;
}
export const actionOf = (code: string) => NAMES_OF.find(a => bound[a].includes(code));
const MOUSE = ['Left mouse', 'Middle mouse', 'Right mouse', 'Mouse 4', 'Mouse 5'], WORDS: Record<string, string> = { ShiftLeft: 'Shift', ControlLeft: 'Ctrl', AltLeft: 'Alt', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: '\'', Comma: ',', Period: '.', Slash: '/', CapsLock: 'Caps', PageUp: 'Page up', PageDown: 'Page down' };
export const label = (code: string) => !code ? '' : /^M\d$/.test(code) ? MOUSE[+code[1]!] ?? `Mouse ${+code[1]! + 1}` : WORDS[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
/** The first key of an action, for small spaces. */
export const first = (a: Action) => label(bound[a][0] || bound[a][1]) || 'None';
/** Every key of an action, for sentences. */
export const all = (a: Action) => bound[a].filter(Boolean).map(label).join(' or ') || 'None';
/** The four movement keys: WASD, or spelled out when they are not single letters. */
export const moves = () => { const k = (['up', 'left', 'down', 'right'] as const).map(first); return k.join(k.every(x => x.length === 1) ? '' : ' '); };
