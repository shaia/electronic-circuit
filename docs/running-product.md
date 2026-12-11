# The running product: a battery-powered cellular sensor node

Every Part B (practice) lesson ends with an `<Product>` section that applies the lesson to this one
product. Keep every number here consistent across lessons; when a lesson needs a new fact about the
product, add it here first. All values are illustrative design targets for teaching, not a real
company's product, and lessons say so where it matters.

## What it does

A field sensor that measures temperature and strain on industrial equipment, stores readings, and
reports them every 15 minutes over a cellular low-power network (LTE-M). It runs on one Li-ion cell
for a year between charges and is charged over USB-C.

## Block diagram

```
USB-C 5 V ─► charger IC ─► Li-ion cell 3.0–4.2 V (1200 mAh) ─┬─► buck regulator ─► 3V3 rail
                                                             │     (2.2 MHz, 600 mA max)
                                                             └─► (battery voltage sense divider ─► ADC)
3V3 rail ─┬─► microcontroller (Cortex-M class, 64 MHz, internal 12-bit ADC)
          ├─► cellular modem (LTE-M), transmit bursts up to 0.4 A
          └─► analog front end: thermistor divider + strain-gauge bridge ─► instrumentation amplifier ─► ADC
```

## Numbers lessons share

| Item | Value |
|---|---|
| Cell | Li-ion, 3.0 V empty to 4.2 V full, nominal 3.7 V, 1200 mAh |
| Main rail | 3.3 V, tolerance ± 3 % at the load (± 0.1 V) |
| Buck regulator | 2.2 MHz switching, 600 mA maximum, control loop crossover about 50 kHz |
| Load step on the rail | 0.4 A (modem transmit burst plus MCU), edges of tens of nanoseconds from the MCU core |
| Target impedance of the 3V3 rail | 0.25 Ω from 100 kHz to 30 MHz (0.1 V / 0.4 A) |
| Sleep current budget | 15 μA total |
| Thermistor | NTC 10 kΩ at 25 °C, in a divider with a 10 kΩ fixed resistor from 3.3 V |
| ADC | 12-bit, 0–3.3 V full scale, sampling capacitor about 5 pF, input should see under 10 kΩ source resistance |
| Battery sense divider | 1 MΩ over 330 kΩ (keeps sleep current low; its high Thévenin resistance needs a buffer capacitor at the ADC pin) |
| 3V3 decoupling (decided in lesson 17.1) | 3 × 10 μF X5R (also the buck's output capacitor) + 6 × 100 nF X7R split between MCU and modem, vias in pads, about 0.5 nH mounting inductance per part: 0.138 Ω nominal, 0.181 Ω worst case at 3.3 V bias |
| PCB | 4 layers, 1.6 mm, 50 × 30 mm, signal / ground / power / signal |
| Production volume | 10 000 units per year, built by a contract manufacturer |

## Where each Part B lesson touches it

- 15 Requirements: the one-year battery life budget and the block diagram above.
- 16 Component selection: the thermistor and divider tolerance budget, derating the buck inductor.
- 17 Real passives and decoupling: decoupling the MCU and modem on the 3V3 rail, the buck output
  capacitor's DC-bias derating.
- 18 Schematic review: reverse-polarity and ESD protection on the USB-C input.
- 19 Power tree: buck vs LDO, sequencing the modem.
- 20–22 Layout and EMC: return paths under the modem's antenna feed, emissions from the buck.
- 23 Bring-up: first power-on of the first 5 prototype boards.
- 24–26 Manufacturing: panelisation, test points for the ICT fixture, BOM cost target.
- 27–28 Reliability and production: field returns from a cracked MLCC, PVT build.
