# Electronic Circuit Design · תכנון מעגלים אלקטרוניים

An interactive university course on designing electronic circuits, in English and Hebrew, on the
"living book" platform of the sibling courses: text on one page, a live circuit figure on the
facing page, steps in the text driving the figure, then worked examples, questions, a workbook,
review problems and a module summary.

The course has two parts:

- **Part A · Academic (modules 1–14):** circuit theory and electronics at university level,
  following the Hebrew University of Jerusalem's sequence: 83335 Introduction to Electrical
  Engineering, 83340 Analog Electronics Lab and 83394 Digital Electronics Lab
  ([docs/huji-alignment.md](docs/huji-alignment.md)).
- **Part B · In practice (modules 15–28):** the day-to-day work of engineering and manufacturing a
  real product: requirements, component selection, real passives, schematic review, layout, EMC,
  bring-up, design for manufacturing and test, supply chain, reliability and mass production. Each
  lesson ends with a section applying it to one running product, a battery-powered cellular sensor
  node ([docs/running-product.md](docs/running-product.md)).

## Modules

| Part | # | Module | Status |
|---|---|---|---|
| A1 Circuit theory I (HUJI 83335) | 1 | Lumped circuits, elements and Kirchhoff's laws | **written** |
| | 2 | Nodal analysis, Thévenin equivalents and loading | **written** |
| | 3 | Nonlinear elements and small-signal analysis | **written** |
| A2 Circuit theory II (HUJI 83335) | 4 | First-order circuits: zero-input and zero-state response | planned |
| | 5 | Second-order circuits: zero-input and zero-state response | planned |
| | 6 | Higher-order circuits: Laplace, LTI circuits, convolution | planned |
| | 7 | Phasors, sinusoidal steady state and resonant circuits | planned |
| | 8 | Coupling elements: coupled inductors, transformers, controlled sources | planned |
| A3 Analog electronics (HUJI 83335, 83340) | 9 | Introduction to diodes | planned |
| | 10 | Bipolar transistors: DC operating point and AC operation | planned |
| | 11 | MOSFETs and CMOS circuits | planned |
| | 12 | Operational amplifiers | planned |
| A4 Digital electronics (HUJI 83394) | 13 | Gates, flip-flops, multivibrators, state machines, programmable logic | planned |
| | 14 | A/D and D/A converters | planned |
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
