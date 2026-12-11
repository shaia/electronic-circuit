/**
 * A source network driving a load (lesson 2.1, figures fig-2-1a and fig-2-1b).
 *
 * Top: the schematic. Either the real network (a source V through R1 into a node with R2 to
 * ground, terminals a–b, a load RL across them) or, with `showEquivalent`, its Thévenin equivalent
 * (Vth in series with Rth). The network is solved by the nodal solver (src/physics/circuits.ts):
 * the equivalent is computed from the network, never typed in.
 *
 * Bottom, two views:
 *   - 'iv': the source's terminal line V = Vth − I·Rth, the load line V = I·RL through the origin,
 *     and the operating point where they cross: the voltage and current the load actually gets.
 *   - 'power': power into the load against RL on a log axis, peaking at RL = Rth.
 */

import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Lang } from '~/i18n';
import { equivalentOf, loadPoint, solveCircuit, type Circuit } from '~/physics/circuits';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { eng } from './core/format';
import { arrow, withAlpha } from './core/ink';
import { drawAxes, drawCurve, drawMarker, insetBox, makePlot } from './core/plot';
import { dot, ground, label, resistor, terminal, voltageSource, wire } from './core/schematic';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { useNarrow } from './core/useNarrow';

export type TheveninTaskId = 'open-circuit' | 'half-voltage' | 'equivalent' | 'max-power';
type View = 'iv' | 'power';

export interface TheveninLoadProps {
  id?: string;
  lang: Lang;
  view?: View;
  /** source voltage [V] */
  V?: number;
  R1?: number;
  R2?: number;
  RL?: number;
  showEquivalent?: boolean;
  tasks?: TheveninTaskId[];
}

const R_MIN = 10;
const R_MAX = 1e6;
const clampR = (v: unknown, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(R_MAX, Math.max(R_MIN, v)) : d);
/** slider positions are log10(R) in steps of 0.01 decade; snap so preset values round-trip */
const snap = (r: number) => 10 ** (Math.round(Math.log10(r) * 100) / 100);

const iso = (s: string) => `⁦${s}⁩`;

const TEXT = {
  en: {
    task: {
      'open-circuit': 'Raise RL above 100 Rth: the load now reads within 1 % of the open-circuit voltage Vth.',
      'half-voltage': 'Set RL equal to Rth: the load voltage falls to exactly half of Vth.',
      equivalent: 'Switch to the Thévenin equivalent: the operating point does not move.',
      'max-power': 'In the power view, find the load that takes the most power. Where is it?',
    } satisfies Record<TheveninTaskId, string>,
    label: 'Live figure: a source network drives a load resistor; below, the operating point of the load.',
    network: 'network',
    equivalent: 'Thévenin equivalent',
    showEq: 'Thévenin equivalent',
    viewIV: 'Voltage vs current',
    viewP: 'Power vs load',
    I: 'load current I (mA)',
    V: 'load voltage V (V)',
    RL: 'load resistance RL (Ω, log scale)',
    P: 'power into the load P (mW)',
    open: 'open circuit',
    short: 'short circuit',
    terminalLine: 'source: V = Vth − I·Rth',
    loadLine: 'load: V = I·RL',
    match: 'RL = Rth',
    describe: (Vth: number, Rth: number, RL: number, V: number, I: number, P: number) =>
      `Vth = ${eng(Vth, 'V')}, Rth = ${eng(Rth, 'Ω')}. With RL = ${eng(RL, 'Ω')} the load gets ${eng(V, 'V')} at ${eng(I, 'A')}, ${eng(P, 'W')}.`,
  },
  he: {
    task: {
      'open-circuit': `הגדילו את ${iso('RL')} מעל ${iso('100 Rth')}: העומס מודד עכשיו מתח שסוטה פחות מ-${iso('1 %')} ממתח ההדקים הפתוחים ${iso('Vth')}.`,
      'half-voltage': `קבעו ${iso('RL = Rth')}: המתח על העומס יורד בדיוק לחצי מ-${iso('Vth')}.`,
      equivalent: 'עברו לשקול תבנן: נקודת העבודה לא זזה.',
      'max-power': 'בתצוגת ההספק, מצאו את העומס שמקבל את ההספק הגדול ביותר. היכן הוא?',
    } satisfies Record<TheveninTaskId, string>,
    label: 'איור חי: רשת מקור מזינה נגד עומס; למטה, נקודת העבודה של העומס.',
    network: 'הרשת',
    equivalent: 'שקול תבנן',
    showEq: 'שקול תבנן',
    viewIV: 'מתח מול זרם',
    viewP: 'הספק מול עומס',
    I: `זרם העומס ${iso('I (mA)')}`,
    V: `מתח העומס ${iso('V (V)')}`,
    RL: `התנגדות העומס ${iso('RL (Ω)')}, ציר לוגריתמי`,
    P: `ההספק בעומס ${iso('P (mW)')}`,
    open: 'הדקים פתוחים',
    short: 'קצר',
    terminalLine: iso('V = Vth − I·Rth'),
    loadLine: iso('V = I·RL'),
    match: iso('RL = Rth'),
    describe: (Vth: number, Rth: number, RL: number, V: number, I: number, P: number) =>
      `${iso(`Vth = ${eng(Vth, 'V')}`)}, ${iso(`Rth = ${eng(Rth, 'Ω')}`)}. עם ${iso(`RL = ${eng(RL, 'Ω')}`)} העומס מקבל ${iso(eng(V, 'V'))} בזרם ${iso(eng(I, 'A'))}, הספק ${iso(eng(P, 'W'))}.`,
  },
} satisfies Record<Lang, unknown>;

export default function TheveninLoad(props: TheveninLoadProps) {
  const figId = props.id ?? 'fig-2-1a';
  const L = TEXT[props.lang];
  const dir = props.lang === 'he' ? 'rtl' : 'ltr';
  const narrow = useNarrow();

  const base = {
    view: props.view ?? ('iv' as View),
    V: props.V ?? 12,
    R1: clampR(props.R1, 4e3),
    R2: clampR(props.R2, 12e3),
    RL: clampR(props.RL, 10e3),
    showEquivalent: props.showEquivalent ?? false,
  };
  const [view, setView] = useState<View>(base.view);
  const [Vs, setVs] = useState(base.V);
  const [R1, setR1] = useState(base.R1);
  const [R2, setR2] = useState(base.R2);
  const [RL, setRL] = useState(base.RL);
  const [showEq, setShowEq] = useState(base.showEquivalent);

  useEffect(
    () =>
      subscribeSteps(figId, (st) => {
        if (st.view === 'iv' || st.view === 'power') setView(st.view);
        if (typeof st.V === 'number') setVs(st.V);
        if (st.R1 !== undefined) setR1(clampR(st.R1, base.R1));
        if (st.R2 !== undefined) setR2(clampR(st.R2, base.R2));
        if (st.RL !== undefined) setRL(clampR(st.RL, base.RL));
        if (typeof st.showEquivalent === 'boolean') setShowEq(st.showEquivalent);
      }),
    [figId],
  );

  const network = useMemo<Circuit>(
    () => ({
      nodes: 3,
      elements: [
        { kind: 'V', a: 0, b: 1, emf: Vs, r: 0 },
        { kind: 'R', a: 1, b: 2, R: R1 },
        { kind: 'R', a: 2, b: 0, R: R2 },
      ],
    }),
    [Vs, R1, R2],
  );
  const eq = useMemo(() => equivalentOf(network, 2, 0) ?? { Vth: 0, Rth: 1, In: 0 }, [network]);
  // the operating point from the full network with the load attached: the equivalent must agree
  const op = useMemo(() => {
    const s = solveCircuit({ nodes: 3, elements: [...network.elements, { kind: 'R', a: 2, b: 0, R: RL }] });
    const lp = loadPoint(eq.Vth, eq.Rth, RL);
    if (!s.ok) return lp;
    const V = s.V[2];
    return { ...lp, V, I: V / RL, P: (V * V) / RL };
  }, [network, RL, eq]);

  const live = L.describe(eq.Vth, eq.Rth, RL, op.V, op.I, op.P);

  useEffect(() => {
    const t = props.tasks ?? [];
    if (t.includes('open-circuit') && RL >= 100 * eq.Rth) markTask(`${figId}:open-circuit`);
    if (t.includes('half-voltage') && Math.abs(RL / eq.Rth - 1) < 0.04) markTask(`${figId}:half-voltage`);
    if (t.includes('equivalent') && showEq) markTask(`${figId}:equivalent`);
    if (t.includes('max-power') && view === 'power' && Math.abs(RL / eq.Rth - 1) < 0.04) markTask(`${figId}:max-power`);
  }, [RL, eq.Rth, showEq, view]);

  const tasks: TaskDef[] = (props.tasks ?? []).filter((id) => id in L.task).map((id) => ({ id, label: L.task[id] }));

  const draw = ({ ctx, view: vw, palette: p }: FrameInfo) => {
    const hs = vw.h * (narrow ? 0.42 : 0.44);
    drawSchematic(ctx, vw.w, hs, p);
    const box = insetBox({ x: 0, y: hs, w: vw.w, h: vw.h - hs }, { l: narrow ? 50 : 58, r: 18, t: 14, b: 44 });
    if (view === 'iv') drawIV(ctx, box, p);
    else drawPower(ctx, box, p);
  };

  function drawSchematic(ctx: CanvasRenderingContext2D, w: number, h: number, p: FrameInfo['palette']) {
    const ink = { color: p.ink2, width: 2 };
    const yt = h * 0.24;
    const yb = h * 0.84;
    const x0 = w * 0.1;
    const xa = w * 0.4;
    const xt = w * 0.62;
    const xl = w * 0.84;
    // the box around the source (network or equivalent)
    ctx.save();
    ctx.strokeStyle = withAlpha(p.ink2, 0.5);
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    ctx.strokeRect(x0 - 34, yt - 26, xt - x0 + 22, yb - yt + 40);
    ctx.setLineDash([]);
    ctx.font = `600 11px ${p.fontUi}`;
    ctx.fillStyle = p.ink2;
    ctx.direction = dir;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(showEq ? L.equivalent : L.network, (x0 - 34 + xt - 12) / 2, yt - 29);
    ctx.restore();

    if (showEq) {
      voltageSource(ctx, x0, yb, x0, yt, { color: p.voltage, width: 2.2 });
      label(ctx, x0 - 22, (yt + yb) / 2, ['Vth', eng(eq.Vth, 'V')], p, { color: p.voltage, align: 'right' });
      resistor(ctx, x0, yt, xt, yt, ink);
      label(ctx, (x0 + xt) / 2, yt - 16, ['Rth', eng(eq.Rth, 'Ω')], p);
      wire(ctx, [[x0, yb], [xt, yb]], ink);
    } else {
      voltageSource(ctx, x0, yb, x0, yt, { color: p.voltage, width: 2.2 });
      label(ctx, x0 - 22, (yt + yb) / 2, ['V', eng(Vs, 'V')], p, { color: p.voltage, align: 'right' });
      resistor(ctx, x0, yt, xa, yt, ink);
      label(ctx, (x0 + xa) / 2, yt - 16, ['R1', eng(R1, 'Ω')], p);
      resistor(ctx, xa, yt, xa, yb, ink);
      label(ctx, xa + 12, (yt + yb) / 2, ['R2', eng(R2, 'Ω')], p, { align: 'left' });
      wire(ctx, [[xa, yt], [xt, yt]], ink);
      wire(ctx, [[x0, yb], [xt, yb]], ink);
      dot(ctx, xa, yt, p.ink);
      dot(ctx, xa, yb, p.ink);
    }
    // terminals and the load
    wire(ctx, [[xt, yt], [xl, yt]], ink);
    wire(ctx, [[xt, yb], [xl, yb]], ink);
    resistor(ctx, xl, yt, xl, yb, { color: p.load, width: 2.6 });
    label(ctx, xl + 12, (yt + yb) / 2 - 10, ['RL', eng(RL, 'Ω')], p, { color: p.load, align: 'left' });
    label(ctx, xl + 12, (yt + yb) / 2 + 26, [`V = ${eng(op.V, 'V')}`], p, { color: p.voltage, align: 'left', size: 11 });
    terminal(ctx, xt, yt, p, 'a', 'left');
    terminal(ctx, xt, yb, p, 'b', 'left');
    ground(ctx, xt, yb + 4, ink);
    // the load current, an arrow along the top wire
    const ax = (xt + xl) / 2;
    arrow(ctx, ax - 16, yt - 9, ax + 16, yt - 9, { color: p.current, width: 2, head: 7 });
    label(ctx, ax, yt - 22, [`I = ${eng(op.I, 'A')}`], p, { color: p.current, size: 11 });
  }

  function drawIV(ctx: CanvasRenderingContext2D, box: ReturnType<typeof insetBox>, p: FrameInfo['palette']) {
    const Imax = Math.max(1e-9, eq.In) * 1e3; // mA
    const plot = makePlot(box, { min: 0, max: Imax * 1.12, label: L.I }, { min: 0, max: eq.Vth * 1.18, label: L.V });
    drawAxes(ctx, plot, p, { dir });
    // terminal line of the source
    drawCurve(ctx, plot, (ImA) => eq.Vth - (ImA / 1e3) * eq.Rth, { color: p.voltage, width: 2.6, samples: 2 });
    // load line through the origin
    drawCurve(ctx, plot, (ImA) => (ImA / 1e3) * RL, { color: p.load, width: 2, dash: [6, 4], samples: 2 });
    drawMarker(ctx, plot, op.I * 1e3, op.V, p.current, { guides: true, radius: 6 });
    ctx.save();
    ctx.font = `600 11px ${p.fontUi}`;
    ctx.direction = dir;
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = p.voltage;
    ctx.textAlign = dir === 'rtl' ? 'right' : 'left';
    ctx.fillText(L.open, plot.px(0) + 8, plot.py(eq.Vth) - 4);
    ctx.textAlign = 'right';
    ctx.fillText(L.short, plot.px(Imax) - 4, plot.py(0) - 6);
    ctx.direction = 'ltr';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(TEXT.en.terminalLine, box.x + box.w - 4, box.y + 2);
    ctx.fillStyle = p.load;
    ctx.fillText(TEXT.en.loadLine, box.x + box.w - 4, box.y + 18);
    ctx.restore();
  }

  function drawPower(ctx: CanvasRenderingContext2D, box: ReturnType<typeof insetBox>, p: FrameInfo['palette']) {
    const lo = Math.max(R_MIN, eq.Rth / 100);
    const hi = Math.min(R_MAX, eq.Rth * 100);
    const Pmax = (eq.Vth * eq.Vth) / (4 * eq.Rth);
    const plot = makePlot(
      box,
      { min: lo, max: hi, scale: 'log', label: L.RL, format: (v) => eng(v, '').trim() },
      { min: 0, max: Pmax * 1e3 * 1.2, label: L.P },
    );
    drawAxes(ctx, plot, p, { dir });
    const xm = plot.px(eq.Rth);
    ctx.save();
    ctx.strokeStyle = withAlpha(p.ink2, 0.6);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(xm, box.y);
    ctx.lineTo(xm, box.y + box.h);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `600 11px ${p.fontUi}`;
    ctx.fillStyle = p.ink2;
    ctx.direction = 'ltr';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('RL = Rth', xm + 5, box.y + 2);
    ctx.restore();
    drawCurve(ctx, plot, (r) => loadPoint(eq.Vth, eq.Rth, r).P * 1e3, { color: p.signal, width: 2.6, samples: 240 });
    if (RL >= lo && RL <= hi) drawMarker(ctx, plot, RL, op.P * 1e3, p.current, { guides: true, radius: 6 });
  }

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [view, Vs, R1, R2, RL, showEq, narrow, props.lang, eq, op]);

  const reset = () => {
    setView(base.view);
    setVs(base.V);
    setR1(base.R1);
    setR2(base.R2);
    setRL(base.RL);
    setShowEq(base.showEquivalent);
  };

  const logSlider = (label: string, value: number, set: (v: number) => void) => (
    <Slider label={label} min={1} max={6} step={0.01} value={Math.log10(value)} format={() => eng(value, 'Ω')} onChange={(v) => set(snap(10 ** v))} />
  );

  return (
    <SimShell
      fig={figId}
      lang={props.lang}
      label={`${L.label} ${live}`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.72 : 1.05}
      live={live}
      tasks={tasks}
      onReset={reset}
      readout={
        <div class="gas-readout">
          <span>
            <bdi class="ltr">Vth</bdi> = <bdi class="ltr"><b class="q">{eng(eq.Vth, 'V')}</b></bdi>
          </span>
          <span>
            <bdi class="ltr">Rth</bdi> = <bdi class="ltr"><b class="q">{eng(eq.Rth, 'Ω')}</b></bdi>
          </span>
          <span>
            <bdi class="ltr">IN</bdi> = <bdi class="ltr"><b class="q">{eng(eq.In, 'A')}</b></bdi>
          </span>
          <span>
            <bdi class="ltr">V</bdi> = <bdi class="ltr"><b class="q">{eng(op.V, 'V')}</b></bdi>
          </span>
          <span>
            <bdi class="ltr">P</bdi> = <bdi class="ltr"><b class="q">{eng(op.P, 'W')}</b></bdi>
          </span>
          <span>
            <bdi class="ltr">η</bdi> = <bdi class="ltr"><b class="q">{(op.eta * 100).toFixed(1)} %</b></bdi>
          </span>
        </div>
      }
      controls={
        <>
          <div class="group">
            <Toggle label={L.viewIV} on={view === 'iv'} onChange={() => setView('iv')} swatch="var(--voltage)" />
            <Toggle label={L.viewP} on={view === 'power'} onChange={() => setView('power')} swatch="var(--signal)" />
            <Toggle label={L.showEq} on={showEq} onChange={setShowEq} />
          </div>
          {logSlider('R1', R1, setR1)}
          {logSlider('R2', R2, setR2)}
          {logSlider('RL', RL, setRL)}
        </>
      }
    />
  );
}
