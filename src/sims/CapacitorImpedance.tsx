/**
 * Real capacitors and decoupling (lesson 17.1, figures fig-17-1a and fig-17-1b).
 *
 * |Z| against frequency on log–log axes, 1 kHz to 1 GHz, from the series C–ESR–ESL model in
 * src/physics/passives.ts.
 *   - mode 'single': one capacitor. Its |Z| falls as 1/(2πfC), bottoms out at its ESR at the
 *     self-resonant frequency, then rises as 2πf·ESL. Dashed: the ideal C and the ideal L.
 *   - mode 'bank': a decoupling bank on a rail: one 10 µF bulk part plus `count` copies of a small
 *     part, each with the mounting inductance of its pads and vias added, against a target impedance
 *     over the band where the load draws current. DC bias derates the ceramics' capacitance.
 *
 * Part values are typical illustrative numbers for small ceramic (MLCC) packages, not a datasheet.
 */

import { useEffect, useMemo, useState } from 'preact/hooks';
import type { Lang } from '~/i18n';
import {
  antiResonance,
  capZ,
  dcBiasRetention,
  logspace,
  parallelZ,
  selfResonance,
  type CapModel,
} from '~/physics/passives';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { eng } from './core/format';
import { withAlpha } from './core/ink';
import { drawAxes, drawCurve, drawMarker, insetBox, makePlot } from './core/plot';
import SimShell, { Slider, Toggle, type TaskDef } from './core/SimShell';
import { useNarrow } from './core/useNarrow';

export type PartId = '10u' | '1u' | '100n' | '10n' | '1n';
export type CapTaskId = 'bigger-c' | 'more-esl' | 'esr-floor' | 'dc-bias' | 'anti-resonance' | 'meet-target';
type Mode = 'single' | 'bank';

/** Typical small-MLCC values: C, ESR, the part's own ESL, and the DC bias at which it keeps half its C. */
export const PARTS: Record<PartId, CapModel & { v50: number }> = {
  '10u': { C: 10e-6, esr: 0.005, esl: 0.8e-9, v50: 2.5 },
  '1u': { C: 1e-6, esr: 0.01, esl: 0.6e-9, v50: 5 },
  '100n': { C: 100e-9, esr: 0.02, esl: 0.5e-9, v50: 12 },
  '10n': { C: 10e-9, esr: 0.05, esl: 0.5e-9, v50: 40 },
  '1n': { C: 1e-9, esr: 0.1, esl: 0.5e-9, v50: 100 },
};
const NAME: Record<PartId, string> = { '10u': '10 μF', '1u': '1 μF', '100n': '100 nF', '10n': '10 nF', '1n': '1 nF' };

export interface CapacitorImpedanceProps {
  id?: string;
  lang: Lang;
  mode?: Mode;
  /** single mode: the part */
  part?: PartId;
  /** single mode: ESL [nH] and ESR [Ω]; default: the part's own */
  esl?: number;
  esr?: number;
  showIdeal?: boolean;
  /** bank mode: the small part, how many of it, mounting inductance per part [nH], DC bias [V] */
  small?: PartId;
  count?: number;
  mountL?: number;
  bias?: number;
  /** bank mode: target impedance [Ω] and the band [Hz] it must hold over */
  target?: number;
  band?: [number, number];
  tasks?: CapTaskId[];
}

const F_MIN = 1e3;
const F_MAX = 1e9;
const Z_MIN = 1e-3;
const Z_MAX = 1e3;
const iso = (s: string) => `⁦${s}⁩`;
const isPart = (v: unknown): v is PartId => typeof v === 'string' && v in PARTS;
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

const TEXT = {
  en: {
    task: {
      'bigger-c': 'Choose the 10 μF part: its self-resonance moves down in frequency, and above it, it is no better than the 100 nF.',
      'more-esl': 'Raise ESL to 2 nH or more: everything above the self-resonance rises with it.',
      'esr-floor': 'Raise ESR to 0.1 Ω or more: the notch flattens into a floor at the ESR.',
      'dc-bias': 'Apply 3.3 V of DC bias: the bulk capacitor loses most of its capacitance and the low end rises.',
      'anti-resonance': 'Swap the small part for 1 nF: a tall anti-resonance peak opens between the two self-resonances.',
      'meet-target': 'Make the bank meet the target across the whole shaded band.',
    } satisfies Record<CapTaskId, string>,
    label: 'Live figure: impedance magnitude of real capacitors against frequency, on logarithmic axes.',
    f: 'frequency f (Hz, log scale)',
    z: '|Z| (Ω, log scale)',
    capacitive: 'capacitive',
    inductive: 'inductive',
    idealC: '1/(2πfC)',
    idealL: '2πf·ESL',
    showIdeal: 'Ideal C and L',
    part: 'Part',
    small: 'Small part',
    count: 'Small parts',
    mountL: 'Mounting L per part',
    bias: 'DC bias',
    esl: 'ESL',
    esr: 'ESR',
    target: 'target',
    pass: 'meets the target',
    fail: 'misses the target',
    bulk: 'bulk',
    describeSingle: (part: string, fsr: number, esr: number) => `${part}: self-resonance at ${eng(fsr, 'Hz')}, where |Z| = ESR = ${eng(esr, 'Ω')}.`,
    describeBank: (zmax: number, target: number, ok: boolean) => `Largest |Z| in the band ${eng(zmax, 'Ω')} against a target of ${eng(target, 'Ω')}: ${ok ? 'meets' : 'misses'} the target.`,
  },
  he: {
    task: {
      'bigger-c': `בחרו את הקבל ${iso('10 μF')}: תדר התהודה העצמית שלו יורד, ומעליו הוא לא טוב יותר מהקבל ${iso('100 nF')}.`,
      'more-esl': `הגדילו את ${iso('ESL')} ל-${iso('2 nH')} או יותר: כל מה שמעל תדר התהודה העצמית עולה יחד איתו.`,
      'esr-floor': `הגדילו את ${iso('ESR')} ל-${iso('0.1 Ω')} או יותר: השקע משתטח לרצפה בגובה ה-${iso('ESR')}.`,
      'dc-bias': `הפעילו מתח ישר של ${iso('3.3 V')}: קבל האגירה מאבד את רוב הקיבול שלו והקצה הנמוך עולה.`,
      'anti-resonance': `החליפו את הקבל הקטן ב-${iso('1 nF')}: בין שני תדרי התהודה העצמית נפתח שיא גבוה של תהודה נגדית.`,
      'meet-target': 'גרמו לסוללת הקבלים לעמוד ביעד לאורך כל התחום המוצלל.',
    } satisfies Record<CapTaskId, string>,
    label: 'איור חי: גודל העכבה של קבלים ממשיים כתלות בתדר, על צירים לוגריתמיים.',
    f: `תדר ${iso('f (Hz)')}, ציר לוגריתמי`,
    z: `${iso('|Z| (Ω)')}, ציר לוגריתמי`,
    capacitive: 'קיבולי',
    inductive: 'השראותי',
    idealC: '1/(2πfC)',
    idealL: '2πf·ESL',
    showIdeal: 'קבל וסליל אידאליים',
    part: 'רכיב',
    small: 'הקבל הקטן',
    count: 'מספר הקבלים הקטנים',
    mountL: 'השראות הרכבה לרכיב',
    bias: 'מתח ישר',
    esl: 'ESL',
    esr: 'ESR',
    target: 'יעד',
    pass: 'עומד ביעד',
    fail: 'לא עומד ביעד',
    bulk: 'אגירה',
    describeSingle: (part: string, fsr: number, esr: number) =>
      `${iso(part)}: תהודה עצמית ב-${iso(eng(fsr, 'Hz'))}, שם ${iso(`|Z| = ESR = ${eng(esr, 'Ω')}`)}.`,
    describeBank: (zmax: number, target: number, ok: boolean) =>
      `העכבה הגדולה ביותר בתחום ${iso(eng(zmax, 'Ω'))} מול יעד של ${iso(eng(target, 'Ω'))}: ${ok ? 'עומד ביעד' : 'לא עומד ביעד'}.`,
  },
} satisfies Record<Lang, unknown>;

export default function CapacitorImpedance(props: CapacitorImpedanceProps) {
  const figId = props.id ?? 'fig-17-1a';
  const L = TEXT[props.lang];
  const dir = props.lang === 'he' ? 'rtl' : 'ltr';
  const narrow = useNarrow();

  const basePart: PartId = isPart(props.part) ? props.part : '100n';
  const base = {
    mode: props.mode ?? ('single' as Mode),
    part: basePart,
    esl: num(props.esl, 0.1, 5, PARTS[basePart].esl * 1e9),
    esr: num(props.esr, 0.001, 1, PARTS[basePart].esr),
    showIdeal: props.showIdeal ?? true,
    small: isPart(props.small) ? props.small : ('100n' as PartId),
    count: Math.round(num(props.count, 1, 10, 4)),
    mountL: num(props.mountL, 0, 3, 1),
    bias: num(props.bias, 0, 5, 0),
  };
  // 3.3 V ± 3 % over a 0.4 A step: 0.25 Ω, held from 100 kHz (the regulator's loop gives out) to 30 MHz
  const target = num(props.target, 1e-3, 10, 0.25);
  const band: [number, number] = props.band ?? [1e5, 3e7];

  const [mode, setMode] = useState<Mode>(base.mode);
  const [part, setPart] = useState<PartId>(base.part);
  const [esl, setEsl] = useState(base.esl);
  const [esr, setEsr] = useState(base.esr);
  const [showIdeal, setShowIdeal] = useState(base.showIdeal);
  const [small, setSmall] = useState<PartId>(base.small);
  const [count, setCount] = useState(base.count);
  const [mountL, setMountL] = useState(base.mountL);
  const [bias, setBias] = useState(base.bias);

  useEffect(
    () =>
      subscribeSteps(figId, (st) => {
        if (st.mode === 'single' || st.mode === 'bank') setMode(st.mode);
        if (isPart(st.part)) {
          setPart(st.part);
          if (st.esl === undefined) setEsl(PARTS[st.part].esl * 1e9);
          if (st.esr === undefined) setEsr(PARTS[st.part].esr);
        }
        if (st.esl !== undefined) setEsl(num(st.esl, 0.1, 5, base.esl));
        if (st.esr !== undefined) setEsr(num(st.esr, 0.001, 1, base.esr));
        if (typeof st.showIdeal === 'boolean') setShowIdeal(st.showIdeal);
        if (isPart(st.small)) setSmall(st.small);
        if (st.count !== undefined) setCount(Math.round(num(st.count, 1, 10, base.count)));
        if (st.mountL !== undefined) setMountL(num(st.mountL, 0, 3, base.mountL));
        if (st.bias !== undefined) setBias(num(st.bias, 0, 5, base.bias));
      }),
    [figId],
  );

  // single mode: the chosen part with its (possibly edited) ESL and ESR
  const one: CapModel = { C: PARTS[part].C, esl: esl * 1e-9, esr };
  const fsr = selfResonance(one);

  // bank mode: bulk 10 μF + count × small, each with mounting inductance and DC-bias derating
  const bank = useMemo(() => {
    const mk = (id: PartId): CapModel => ({
      C: PARTS[id].C * dcBiasRetention(bias, PARTS[id].v50),
      esr: PARTS[id].esr,
      esl: PARTS[id].esl + mountL * 1e-9,
    });
    const bulk = mk('10u');
    const sm = mk(small);
    const parts = [{ model: bulk }, { model: sm, count }];
    let zmax = 0;
    for (const f of logspace(band[0], band[1], 400)) zmax = Math.max(zmax, parallelZ(parts, f));
    const smEff: CapModel = { C: sm.C * count, esr: sm.esr / count, esl: sm.esl / count };
    return { bulk, sm, parts, zmax, ok: zmax <= target, far: antiResonance(bulk, smEff) };
  }, [small, count, mountL, bias, band[0], band[1], target]);

  const live = mode === 'single' ? L.describeSingle(NAME[part], fsr, esr) : L.describeBank(bank.zmax, target, bank.ok);

  useEffect(() => {
    const t = props.tasks ?? [];
    const mark = (id: CapTaskId, ok: boolean) => ok && t.includes(id) && markTask(`${figId}:${id}`);
    mark('bigger-c', mode === 'single' && part === '10u');
    mark('more-esl', mode === 'single' && esl >= 2);
    mark('esr-floor', mode === 'single' && esr >= 0.1);
    mark('dc-bias', mode === 'bank' && bias >= 3.3);
    mark('anti-resonance', mode === 'bank' && small === '1n');
    mark('meet-target', mode === 'bank' && bank.ok);
  }, [mode, part, esl, esr, bias, small, bank.ok]);

  const tasks: TaskDef[] = (props.tasks ?? []).filter((id) => id in L.task).map((id) => ({ id, label: L.task[id] }));

  const draw = ({ ctx, view: vw, palette: p }: FrameInfo) => {
    const box = insetBox({ x: 0, y: 0, w: vw.w, h: vw.h }, { l: narrow ? 50 : 58, r: 16, t: 46, b: 46 });
    const plot = makePlot(
      box,
      { min: F_MIN, max: F_MAX, scale: 'log', label: L.f, format: (v) => eng(v, 'Hz', 2).replace(' ', '') },
      { min: Z_MIN, max: Z_MAX, scale: 'log', label: L.z, format: (v) => eng(v, '', 2).trim() },
    );
    if (mode === 'bank') {
      // the band the bank must hold, and the target line
      ctx.save();
      ctx.fillStyle = withAlpha(p.power, 0.08);
      ctx.fillRect(plot.px(band[0]), box.y, plot.px(band[1]) - plot.px(band[0]), box.h);
      ctx.restore();
    }
    drawAxes(ctx, plot, p, { dir });
    ctx.save();
    ctx.font = `600 11px ${p.fontUi}`;
    ctx.textBaseline = 'bottom';
    ctx.direction = 'ltr';

    if (mode === 'single') {
      if (showIdeal) {
        drawCurve(ctx, plot, (f) => 1 / (2 * Math.PI * f * one.C), { color: withAlpha(p.signal, 0.55), width: 1.5, dash: [5, 4], samples: 2 });
        drawCurve(ctx, plot, (f) => 2 * Math.PI * f * one.esl, { color: withAlpha(p.parasitic, 0.7), width: 1.5, dash: [5, 4], samples: 2 });
        drawCurve(ctx, plot, () => one.esr, { color: withAlpha(p.ink2, 0.5), width: 1, dash: [2, 3], samples: 2 });
        ctx.fillStyle = p.signal;
        ctx.textAlign = 'left';
        ctx.fillText(L.idealC, plot.px(2e3), plot.py(Math.min(Z_MAX * 0.6, 1 / (2 * Math.PI * 2e3 * one.C))) - 4);
        ctx.fillStyle = p.parasitic;
        ctx.textAlign = 'right';
        ctx.fillText(L.idealL, plot.px(6e8), plot.py(Math.max(Z_MIN * 2, 2 * Math.PI * 6e8 * one.esl)) - 6);
        ctx.fillStyle = p.ink2;
        ctx.textAlign = 'left';
        ctx.fillText(`ESR ${eng(one.esr, 'Ω')}`, plot.px(2e3), plot.py(one.esr) - 3);
      }
      drawCurve(ctx, plot, (f) => capZ(one, f), { color: p.signal, width: 2.8, samples: 320 });
      if (fsr > F_MIN && fsr < F_MAX) {
        drawMarker(ctx, plot, fsr, one.esr, p.current, { radius: 6 });
        ctx.fillStyle = p.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(`f_SR ${eng(fsr, 'Hz')}`, plot.px(fsr), plot.py(one.esr) + 10);
      }
      // the two regions, in words
      ctx.direction = dir;
      ctx.font = `600 12px ${p.fontUi}`;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'center';
      ctx.fillStyle = withAlpha(p.signal, 0.9);
      if (fsr > 1e4) ctx.fillText(L.capacitive, (box.x + plot.px(fsr)) / 2, box.y + 6);
      ctx.fillStyle = withAlpha(p.parasitic, 0.95);
      if (fsr < 1e8) ctx.fillText(L.inductive, (plot.px(fsr) + box.x + box.w) / 2, box.y + 6);
    } else {
      drawCurve(ctx, plot, () => target, { color: p.power, width: 1.6, dash: [7, 4], samples: 2 });
      drawCurve(ctx, plot, (f) => capZ(bank.bulk, f), { color: withAlpha(p.ink2, 0.45), width: 1.4, samples: 240 });
      drawCurve(ctx, plot, (f) => capZ(bank.sm, f) / count, { color: withAlpha(p.parasitic, 0.55), width: 1.4, samples: 240 });
      drawCurve(ctx, plot, (f) => parallelZ(bank.parts, f), { color: bank.ok ? p.signal : p.voltage, width: 2.8, samples: 360 });
      // word + value: the run follows the page direction, the value stays an LTR isolate
      ctx.direction = dir;
      ctx.textAlign = dir === 'rtl' ? 'right' : 'left';
      const lx = (x: number, width: number) => (dir === 'rtl' ? x + width : x);
      ctx.fillStyle = p.power;
      ctx.fillText(`${L.target} ${iso(eng(target, 'Ω'))}`, lx(box.x + 6, 110), plot.py(target) - 3);
      ctx.fillStyle = p.ink2;
      ctx.fillText(`${L.bulk} ${iso('10 μF')}`, lx(plot.px(1.5e3), 80), plot.py(Math.min(Z_MAX * 0.5, capZ(bank.bulk, 1.5e3))) + 16);
      ctx.direction = 'ltr';
      ctx.fillStyle = p.parasitic;
      ctx.textAlign = 'right';
      ctx.fillText(`${count} × ${NAME[small]}`, box.x + box.w - 6, plot.py(Math.max(Z_MIN * 3, capZ(bank.sm, 8e8) / count)) + 16);
      if (bank.far > F_MIN && bank.far < F_MAX) {
        const zp = parallelZ(bank.parts, bank.far);
        if (zp > target * 0.2) drawMarker(ctx, plot, bank.far, zp, p.current, { radius: 5 });
      }
    }
    ctx.restore();
  };

  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [mode, part, esl, esr, showIdeal, small, count, mountL, bias, narrow, props.lang, bank]);

  const reset = () => {
    setMode(base.mode);
    setPart(base.part);
    setEsl(base.esl);
    setEsr(base.esr);
    setShowIdeal(base.showIdeal);
    setSmall(base.small);
    setCount(base.count);
    setMountL(base.mountL);
    setBias(base.bias);
  };
  const choosePart = (id: PartId) => {
    setPart(id);
    setEsl(PARTS[id].esl * 1e9);
    setEsr(PARTS[id].esr);
  };

  const readout =
    mode === 'single' ? (
      <div class="gas-readout">
        <span>
          <bdi class="ltr">C = <b class="q">{NAME[part]}</b></bdi>
        </span>
        <span>
          <bdi class="ltr">f_SR = <b class="q">{eng(fsr, 'Hz')}</b></bdi>
        </span>
        <span>
          <bdi class="ltr">|Z(1 MHz)| = <b class="q">{eng(capZ(one, 1e6), 'Ω')}</b></bdi>
        </span>
        <span>
          <bdi class="ltr">|Z(100 MHz)| = <b class="q">{eng(capZ(one, 1e8), 'Ω')}</b></bdi>
        </span>
      </div>
    ) : (
      <div class="gas-readout">
        <span>
          <bdi class="ltr">C_bulk = <b class="q">{eng(bank.bulk.C, 'F')}</b></bdi>
        </span>
        <span>
          <bdi class="ltr">C_small = <b class="q">{count} × {eng(bank.sm.C, 'F')}</b></bdi>
        </span>
        <span>
          <bdi class="ltr">max |Z| = <b class="q">{eng(bank.zmax, 'Ω')}</b></bdi>
        </span>
        <span>
          <b style={{ color: bank.ok ? 'var(--ok)' : 'var(--bad)' }}>{bank.ok ? `✓ ${L.pass}` : `✗ ${L.fail}`}</b>
        </span>
      </div>
    );

  const controls =
    mode === 'single' ? (
      <>
        <div class="group">
          <span class="slider-label">{L.part}</span>
          {(['100n', '1u', '10u'] as PartId[]).map((id) => (
            <Toggle key={id} label={<bdi dir="ltr">{NAME[id]}</bdi>} on={part === id} onChange={() => choosePart(id)} swatch="var(--signal)" />
          ))}
          <Toggle label={L.showIdeal} on={showIdeal} onChange={setShowIdeal} />
        </div>
        <Slider label={L.esl} min={-1} max={Math.log10(5)} step={0.01} value={Math.log10(esl)} format={() => eng(esl * 1e-9, 'H')} onChange={(v) => setEsl(10 ** v)} />
        <Slider label={L.esr} min={-3} max={0} step={0.01} value={Math.log10(esr)} format={() => eng(esr, 'Ω')} onChange={(v) => setEsr(10 ** v)} />
      </>
    ) : (
      <>
        <div class="group">
          <span class="slider-label">{L.small}</span>
          {(['100n', '10n', '1n'] as PartId[]).map((id) => (
            <Toggle key={id} label={<bdi dir="ltr">{NAME[id]}</bdi>} on={small === id} onChange={() => setSmall(id)} swatch="var(--parasitic)" />
          ))}
        </div>
        <Slider label={L.count} min={1} max={10} step={1} value={count} format={(v) => `${v}`} onChange={(v) => setCount(Math.round(v))} />
        <Slider label={L.mountL} min={0} max={3} step={0.1} value={mountL} format={(v) => eng(v * 1e-9, 'H')} onChange={setMountL} />
        <Slider label={L.bias} min={0} max={5} step={0.1} value={bias} format={(v) => `${v.toFixed(1)} V`} onChange={setBias} />
      </>
    );

  return (
    <SimShell
      fig={figId}
      lang={props.lang}
      label={`${L.label} ${live}`}
      canvasRef={canvasRef}
      aspect={narrow ? 0.9 : 1.3}
      live={live}
      tasks={tasks}
      onReset={reset}
      readout={readout}
      controls={controls}
    />
  );
}
