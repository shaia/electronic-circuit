import { useEffect, useState } from 'preact/hooks';
import type { Lang } from '~/i18n';
import { divider, parallelR } from '~/physics/circuits';
import { markTask } from '~/progress/store';
import { subscribeSteps } from '~/ui/steps';
import { useFigureCanvas, type FrameInfo } from './core/canvas';
import { dot, ground, label, resistor, voltageSource, wire } from './core/schematic';
import SimShell, { Slider, Toggle } from './core/SimShell';

export default function Junction({ id, lang }: { id: string; lang: Lang }) {
  const he = lang === 'he';
  const [closed, setClosed] = useState(false);
  const [R, setR] = useState(4);
  useEffect(() => subscribeSteps(id, state => {
    if (typeof state.closed === 'boolean') setClosed(state.closed);
    if (typeof state.R === 'number') setR(state.R);
  }), [id]);
  useEffect(() => {
    if (closed && R === 4) markTask(id + ':equal');
    if (closed && R === 2) markTask(id + ':double');
  }, [id, closed, R]);

  // kΩ and volts give branch currents in mA.
  const v = divider(12, 2, parallelR(4, closed ? R : Infinity));
  const fmt = (x: number) => String(Number(x.toFixed(2)));
  const readings = [
    ['VA', fmt(v) + ' V'], ['I₁', fmt((12 - v) / 2) + ' mA'],
    ['I₂', fmt(v / 4) + ' mA'], ['I₃', fmt(closed ? v / R : 0) + ' mA'],
  ];
  const live = readings.map(row => row.join(' = ')).join(', ');
  const draw = ({ ctx, view: { w, h }, palette: p }: FrameInfo) => {
    const ink = { color: p.ink2, width: 2 };
    const left = w * 0.1, a = w * 0.51, right = w * 0.9;
    const top = h * 0.29, bottom = h * 0.85, mid = (top + bottom) / 2;
    voltageSource(ctx, left, bottom, left, top, { color: p.voltage, width: 2 });
    label(ctx, left + 21, mid, ['12 V'], p, { align: 'left' });
    resistor(ctx, left, top, a, top, ink);
    label(ctx, (left + a) / 2, top - 22, ['R₁ · 2 kΩ'], p);
    wire(ctx, [[a, top], [right, top]], ink);
    wire(ctx, [[left, bottom], [right, bottom]], ink);
    resistor(ctx, a, top, a, bottom, ink);
    label(ctx, a - 16, mid, ['R₂', '4 kΩ'], p, { align: 'right' });
    dot(ctx, a, top, p.voltage);
    label(ctx, a + 12, top - 16, ['A'], p, { color: p.voltage });
    dot(ctx, a, bottom, p.ink2);
    ground(ctx, a, bottom, ink);
    const contact = top + (bottom - top) * 0.32;
    wire(ctx, [[right, top], [closed ? right : right - 24, contact]], { color: p.signal, width: 3 });
    dot(ctx, right, top, p.signal);
    dot(ctx, right, contact, p.signal);
    resistor(ctx, right, contact, right, bottom, ink);
    label(ctx, right - 16, (contact + bottom) / 2, ['R₃', R + ' kΩ'], p, { align: 'right' });
    label(ctx, (left + a) / 2, top + 23, ['I₁ →'], p, { color: p.signal });
    label(ctx, a + 19, mid, ['I₂ ↓'], p, { color: p.signal });
    label(ctx, right - 52, (top + contact) / 2, ['I₃ ↓'], p, { color: p.signal });
  };
  const { canvasRef, invalidate } = useFigureCanvas(draw, { worldWidth: 1, worldHeight: 1, animate: false });
  useEffect(invalidate, [closed, R]);
  const toggle = he ? 'מפסק סגור' : 'Switch closed';
  return (
    <SimShell fig={id} lang={lang} canvasRef={canvasRef} aspect={1.2} live={live}
      label={(he ? 'מקור מתח עם שני ענפים. ' : 'Supply with two return branches. ') + live}
      onReset={() => { setClosed(false); setR(4); }}
      tasks={[
        { id: 'equal', label: he ? 'סגרו את המפסק עם שני נגדים שווים.' : 'Close the switch with equal branch resistances.' },
        { id: 'double', label: he ? 'כוונו את הזרם בענף השלישי לפי שניים מהזרם בענף השני.' : 'Make I₃ twice I₂.' },
      ]}
      readout={<div class="gas-readout">{readings.map(([name, value]) =>
        <span key={name}><bdi class="ltr">{name} = <b class="q">{value}</b></bdi></span>
      )}</div>}
      controls={<>
        <Toggle label={toggle} on={closed} onChange={setClosed} />
        <Slider label="R₃" min={1} max={20} step={1} value={R} format={r => r + ' kΩ'} onChange={setR} />
      </>}
    />
  );
}
