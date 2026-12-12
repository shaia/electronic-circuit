import { useEffect, useState } from 'preact/hooks';
import type { Lang } from '~/i18n';
import { bias, deviceCurrent, response } from '~/physics/nonlinear';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { drawAxes, drawCurve, drawMarker, makePlot } from './core/plot';
import SimShell, { Slider, Toggle } from './core/SimShell';

const fmt = (n: number) => String(Number(n.toFixed(4)));

interface Props {
  id: string;
  lang: Lang;
  mode: 'bias' | 'signal';
}

export default function Nonlinear({ id, lang, mode }: Props) {
  const signal = mode === 'signal';
  const t = (en: string, he: string) => lang === 'he' ? he : en;
  const [vs, setVs] = useState(6);
  const [R, setR] = useState(1);
  const [tangent, setTangent] = useState(false);
  const [a, setA] = useState(0.2);
  const q = bias(vs, R);
  const wave = response(q.v, signal ? a : 0);
  useEffect(() => subscribeSteps(id, s => {
    if (signal) {
      if (typeof s.a === 'number' && s.a >= 0.02 && s.a <= 1.5) setA(s.a);
    } else {
      if (typeof s.vs === 'number' && s.vs > 0) setVs(s.vs);
      if (typeof s.R === 'number' && s.R > 0) setR(s.R);
      if (typeof s.tangent === 'boolean') setTangent(s.tangent);
    }
  }), [id, signal]);
  useEffect(() => {
    if (signal && Math.abs(a - 0.08) < 1e-6) markTask(id + ':one');
    if (signal && a >= 1) markTask(id + ':large');
    if (!signal && tangent) markTask(id + ':slope');
    if (!signal && Math.abs(q.v - 1) < 1e-6) markTask(id + ':volt');
  }, [id, signal, a, tangent, q.v]);

  const readings = signal ? [
    ['I₁', wave.fundamental, 'mA'], ['I₂', wave.second, 'mA'],
    ['Iavg', wave.mean, 'mA'], ['HD₂', 100 * wave.distortion, '%'],
  ] as const : [
    ['VQ', q.v, 'V'], ['IQ', q.i, 'mA'], ['RDC', q.dc * 1000, 'Ω'], ['rd', q.r * 1000, 'Ω'],
  ] as const;
  const live = readings.map(([name, value, unit]) => name + ' = ' + fmt(value) + ' ' + unit).join(', ');
  const title = signal ? t('Current over one cycle', 'הזרם לאורך מחזור אחד') : t('Intersection of the two laws', 'נקודת החיתוך של שני העקומים');
  const draw = ({ ctx, view: { w, h }, palette: p }: FrameInfo) => {
    const box = { x: 58, y: 58, w: w - 76, h: h - 106 };
    const solid = { color: p.voltage, width: 2.8 };
    const dashed = { color: p.load, width: 2, dash: [6, 4] };
    if (signal) {
      const plot = makePlot(box,
        { min: 0, max: 1, label: 't / T', ticks: [0, 0.25, 0.5, 0.75, 1], format: fmt },
        { min: q.i - wave.fundamental * 1.15, max: deviceCurrent(q.v + a) + wave.fundamental * 0.15, label: 'i (mA)', format: fmt });
      drawAxes(ctx, plot, p);
      drawCurve(ctx, plot, x => wave.exact(2 * Math.PI * x), solid);
      drawCurve(ctx, plot, x => wave.linear(2 * Math.PI * x), dashed);
    } else {
      const plot = makePlot(box, { min: 0, max: vs * 1.05, label: 'v (V)' },
        { min: 0, max: 1.1 * vs / R, label: 'i (mA)' });
      drawAxes(ctx, plot, p);
      drawCurve(ctx, plot, deviceCurrent, solid);
      drawCurve(ctx, plot, v => (vs - v) / R, dashed);
      if (tangent) drawCurve(ctx, plot, v => q.i + q.g * (v - q.v), { color: p.signal, width: 2, dash: [2, 3] });
      drawMarker(ctx, plot, q.v, q.i, p.current, { guides: true, radius: 5 });
    }
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [vs, R, tangent, a]);
  return (
    <SimShell fig={id} lang={lang} label={title + '. ' + live} canvasRef={canvasRef} aspect={1.15}
      live={live} onReset={() => { setVs(6); setR(1); setTangent(false); setA(0.2); }}
      tasks={signal ? [
        { id: 'large', label: t('Raise A to 1 V and compare the troughs.', 'הגדילו את A לוולט אחד והשוו את ערכי המינימום.') },
        { id: 'one', label: t('Find the amplitude for 1% HD₂.', 'מצאו את המשרעת שנותנת אחוז אחד של עיוות בהרמוניה השנייה.') },
      ] : [
        { id: 'slope', label: t('Show the tangent at Q.', 'הציגו את המשיק בנקודת העבודה.') },
        { id: 'volt', label: t('Adjust the source to put 1 V across the element.', 'כוונו את המקור כך שעל הרכיב ייפול וולט אחד.') },
      ]}
      readout={<div class="gas-readout">{readings.map(([name, value, unit]) =>
        <span key={name}><bdi class="ltr">{name} = <b class="q">{fmt(value)} {unit}</b></bdi></span>
      )}</div>}
      controls={signal ?
        <Slider label="A" min={0.02} max={1.5} step={0.02} value={a} format={x => fmt(x) + ' V'} onChange={setA} />
        : <>
          <Toggle label={t('Tangent at Q', 'משיק בנקודת העבודה')} on={tangent} onChange={setTangent} />
          <Slider label="Vs" min={1} max={12} step={0.5} value={vs} format={x => x + ' V'} onChange={setVs} />
          <Slider label="R" min={0.5} max={4} step={0.5} value={R} format={x => x + ' kΩ'} onChange={setR} />
        </>}
    />
  );
}
