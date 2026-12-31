import type { Pose } from './body';

/** What is left in code of Arthur's sword: how he comes out of rest into a fight, and the overhead blow with Excalibur's light, which the owner loves. Everything else he does with it was made in Blender (`tools/anim/arthur_king.py`, and the held slash in `arts.py`). A form is a line of poses along a clock; the feet are part of it.
 *  Guards: Liechtenauer's vom Tag (from the roof) and Pflug (the plough), and Fiore's lady's guard.
 *  Places are measured from between his shoulders: `gx` ahead, `gy` up, `gz` to his right. `blade` says where the point goes: how far to his left, how far up (past 1.57 it hangs back over him), and how the edge is turned. */
type P = Partial<Pose>; export type Form = [number, P][];
const TIP = Math.PI / 2 - 0.36, blade = (out: number, up: number, edge = 0): P => ({ aw: out, ae: up - TIP, ar: edge, two: 1 });
/** Both feet: the right one ahead, up, tipped, out to its side; then the left. 5 is flat on the ground. */
const feet = (rx: number, ry: number, rt: number, rz: number, lx: number, ly: number, lt: number, lz: number): P => ({ f1x: rx, f1y: ry, f1t: rt, f1z: rz, f0x: lx, f0y: ly, f0t: lt, f0z: -lz });
/** The trunk: hips and shoulders turned (minus is to the right), bent, leaning over, ahead, down. */
const body = (hips: number, turn: number, bend: number, side: number, ahead: number, down: number): P => ({ pw: hips, cw: turn, ct: bend, cr: side, pr: 0, px: ahead, py: -down * 0.72 });
const at = (gx: number, gy: number, gz: number, b: P): P => ({ gx, gy, gz, ...b });

// ---- Guards. A cut begins in one and ends in another, so whatever follows is already begun.
export const RIGHT_LEADS = feet(13, 5, 0, 9, -14, 6, -0.12, 12), LEFT_LEADS = feet(-14, 6, -0.12, 12, 13, 5, 0, 9);
/** From the roof, at the right shoulder: the left foot leads. */ export const ROOF: P = { ...body(-0.34, -0.3, 0.05, 0.03, 0, 7), ...at(10, -4, 12, blade(-0.14, 1.98, 0.3)) };
/** The lady's guard at the left shoulder: the right foot leads. */ export const LADY: P = { ...body(0.36, 0.3, 0.06, -0.03, 0, 7), ...at(13, -4, -7, blade(0.5, 1.98, -0.3)) };
/** The plough: the hilt at his right hip and the point at a face. */ const PLOUGH: P = { ...body(-0.28, -0.22, 0.1, 0.02, 1, 8), ...at(13, -17, 11, blade(-0.12, 0.42, 0.5)) };

/** The charge with Excalibur's light drawn, the parting cut (Scheitelhau): the sword goes up over his crown and hangs down his back while the right knee comes up, for all to see. Then foot and blade come down as one, arms at full length. `k` is how far it is charged. */
export const CHOP = (k: number): Form => [
  [0, { ...ROOF, ...LEFT_LEADS }], [0.5, { ...body(-0.18, -0.14, -0.12, 0.02, -4, 5), ...at(12, 21, 5, blade(-0.04, 1.8, 0.1)), ...feet(-4, 11, -0.3, 10, 6, 5, 0, 9) }], [1, { ...body(-0.12, -0.08, -0.2 - 0.09 * k, 0, -6 - 2 * k, 4 + 2 * k), ...at(6 - 2 * k, 27, 3, blade(0, 2.3 + 0.3 * k, 0)), ...feet(14 + 2 * k, 24 + 11 * k, -0.35, 9, -3, 5, 0, 9) }],
  [1.3, { ...body(-0.04, -0.04, -0.14, 0, 2, 2), ...at(9, 30, 2, blade(0, 2, 0)), ...feet(27, 34, 0.15, 9, -8, 6, -0.2, 9) }], [1.62, { ...body(0.04, 0.02, 0.14, 0, 10, 8), ...at(29, 17, 1, blade(0, 0.95, 0)), ...feet(34, 14, 0.15, 9, -15, 8, -0.4, 10) }], [1.85, { ...body(0.08, 0.05, 0.42, 0, 15, 16), ...at(33, -6, 1, blade(0, -0.05, 0)), ...feet(34, 5, 0.05, 9, -22, 10, -0.6, 10) }], [2.05, { ...body(0.1, 0.06, 0.58, 0, 16, 20), ...at(27, -23, 0, blade(0, -0.5, 0)), ...feet(34, 5, 0, 9, -25, 10, -0.65, 10) }],
  [2.45, { ...body(0.1, 0.06, 0.54, 0, 15, 19), ...at(26, -24, 0, blade(0, -0.55, 0)), ...feet(33, 5, 0, 9, -24, 10, -0.6, 10) }], [2.75, { ...body(0, -0.04, 0.24, 0, 6, 12), ...at(18, -19, 6, blade(-0.05, 0.05, 0.3)), ...feet(20, 5, 0, 9, -8, 10, -0.25, 10) }], [3, { ...PLOUGH, ...feet(12, 5, 0, 10, -13, 5, -0.05, 11) }]];
/** Which foot comes down with each quick cut: 1 is the right. While he walks or runs, his stride is timed to it. */ export const LANDS = { quick: [1, 0, 1], light: [1, 0], /** Going right; the other foot going left. */ side: [1, 0, 1] };
