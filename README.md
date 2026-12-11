# Electronic Circuit Design · תכנון מעגלים אלקטרוניים

An interactive university course on designing electronic circuits, in English and Hebrew, on the
"living book" platform of the sibling courses: text on one page, a live circuit figure on the
facing page, steps in the text driving the figure, then worked examples, questions, a workbook,
review problems and a module summary.

The course has two parts:

- **Part A · Academic (modules 1–14):** circuit theory and design at university level, from
  Kirchhoff's laws to op-amps, feedback, power conversion and the mixed-signal interface.
- **Part B · In practice (modules 15–28):** the day-to-day work of engineering and manufacturing a
  real product: requirements, component selection, real passives, schematic review, layout, EMC,
  bring-up, design for manufacturing and test, supply chain, reliability and mass production. Each
  lesson ends with a section applying it to one running product, a battery-powered cellular sensor
  node ([docs/running-product.md](docs/running-product.md)).

## Modules

| Part | # | Module | Status |
|---|---|---|---|
| A1 Circuit analysis | 1 | Circuit variables, sources and Kirchhoff's laws | planned |
| | 2 | Nodal analysis, Thévenin equivalents and loading | **written** |
| A2 Energy storage, AC, frequency response | 3 | Capacitors, inductors and first-order transients | planned |
| | 4 | Second-order RLC circuits and damping | planned |
| | 5 | Sinusoidal steady state: phasors, impedance and AC power | planned |
| | 6 | Frequency response, Bode plots and passive filters | planned |
| A3 Semiconductor devices | 7 | Diodes | planned |
| | 8 | The bipolar transistor | planned |
| | 9 | The MOSFET | planned |
| A4 Op-amps, feedback, filters | 10 | Ideal op-amp circuits | planned |
| | 11 | Real op-amps, feedback and stability | planned |
| | 12 | Active filters and oscillators | planned |
| A5 Power and mixed signal | 13 | Linear regulators and switching converters | planned |
| | 14 | Logic levels, sampling, ADC, DAC and noise | planned |
| B1 Defining the product | 15 | Requirements, architecture and budgets | planned |
| | 16 | Datasheets and component selection | planned |
| B2 Schematic design | 17 | Real passives and decoupling | **written** |
| | 18 | Schematic capture and design review | planned |
| | 19 | The power tree | planned |
| B3 PCB layout and EMC | 20 | Stack-up, return paths, grounding, placement | planned |
| | 21 | Signal integrity and mixed-signal partitioning | planned |
| | 22 | EMC and compliance | planned |
| B4 Bring-up | 23 | Bring-up and debugging | planned |
| B5 Manufacturing and test | 24 | Design for manufacturing and assembly | planned |
| | 25 | Design for test | planned |
| | 26 | BOM cost, supply chain and lifecycle | planned |
| B6 Reliability and lifecycle | 27 | Reliability and failure analysis | planned |
| | 28 | EVT, DVT, PVT and mass production | planned |

## Running it

```sh
npm ci
npm run dev                 # http://localhost:4431/en/  and  /he/
npm run build && npm run preview
npx vitest run              # circuit models and platform unit tests
npm run lint:content        # content rules and English/Hebrew parity
npx astro check
npx playwright test         # end to end, desktop and phone, both languages
```

Node ≥ 22.23.4. Pushes to `master` test, build and publish to GitHub Pages
(`.github/workflows/pages.yml`) once the repository exists on GitHub.
