# Part A and the Hebrew University syllabus

Part A (academic, modules 1–14) follows the circuits-and-electronics sequence of the Hebrew
University of Jerusalem's undergraduate engineering programme in applied physics (Edmond J. Safra
campus). HUJI does not offer a single lecture course titled "electronic circuits"; the material is
taught in three courses, and Part A takes their topics in their order:

| HUJI course | Credits | Format | Part A modules |
|---|---|---|---|
| 83335 Introduction to Electrical Engineering (מבוא להנדסת חשמל) | 5 | lecture, 1st semester | 1–9 |
| 83340 Analog Electronics Lab (מעבדה באלקטרוניקה אנלוגית) | 3 | lab | 10–12 |
| 83394 Digital Electronics Lab (מעבדה באלקטרוניקה ספרתית) | 4 | lab, 2nd semester | 13–14 |

## Sources

Read on 2026-12-11. The live Shnaton (shnaton.huji.ac.il) redirected every syllabus to a maintenance
page that day, so the text below comes from Wayback Machine snapshots of the Shnaton pages:

- 83335, syllabus last updated 31-07-2016:
  https://web.archive.org/web/20180528112424/http://shnaton.huji.ac.il:80/index.php/NewSyl/83335/2/2018/
- 83340, last updated 21-09-2016:
  https://web.archive.org/web/20170325043049/http://shnaton.huji.ac.il:80/index.php/NewSyl/83340/2/2017
- 83394, last updated 02-03-2017:
  https://web.archive.org/web/20170422162637/http://shnaton.huji.ac.il:80/index.php/NewSyl/83394/1/2017

Search-engine summaries of the current (2024–2025) 83335 syllabus describe the same topic list and
name Agarwal & Lang, *Foundations of Analog and Digital Electronic Circuits*, as recommended
reading. That page was not readable here; re-check it when the Shnaton is back and update this file.

## 83335 topic list → modules

The syllabus's course content, in its order: "Lumped circuits and elements; Kirchoff's laws;
Thevenin and Norton equivalents; Serial and Parallel connections; Non linear sources and elements;
low signal analysis; First order circuits; ZIR and ZSR of linear circuits. Second order circuits: ZIR
and ZSR, High order circuits using Laplace method; Introduction to linear and time-invariant circuits;
Convolution; Phasors; Sinusoidal steady-state analysis; Resonant circuits. Coupling Elements:
Inductors, transformers and controlled sources. Introduction to Diodes." Learning outcome: analysis
of electrical circuits in the time and frequency domain (first and second order). Additional reading:
Desoer & Kuh, *Basic Circuit Theory* (McGraw-Hill, 1969).

| Syllabus topic | Module |
|---|---|
| Lumped circuits and elements; Kirchhoff's laws | 1 |
| Thévenin and Norton equivalents; series and parallel connections | 2 (written: also nodal analysis and loading) |
| Nonlinear sources and elements; small-signal ("low signal") analysis | 3 |
| First-order circuits; ZIR and ZSR of linear circuits | 4 |
| Second-order circuits: ZIR and ZSR | 5 |
| Higher-order circuits by the Laplace method; LTI circuits; convolution | 6 |
| Phasors; sinusoidal steady-state analysis; resonant circuits | 7 |
| Coupling elements: inductors, transformers, controlled sources | 8 |
| Introduction to diodes | 9 |

## 83340 → modules 10–12

Content: "using different Lab test equipment (Oscilloscope, DVM, signal generator and power
supply). Understanding passive components and active analog circuitry bipolar transistors and CMOS.
Operational amplifiers. Working conditions in DC and AC voltage." Outcomes: proper use of lab
equipment, design and construction of electronic circuits, measurement and troubleshooting.
Additional reading: Sedra & Smith, *Microelectronic Circuits*.

- 10 Bipolar transistors: DC operating point and AC operation
- 11 MOSFETs and CMOS circuits
- 12 Operational amplifiers

The lab skills (instruments, measurement, troubleshooting) are taught in Part B, module 23
(bring-up and debugging), and practised in every lesson's figures.

## 83394 → modules 13–14

Content: "basic integrated circuits: gates, flip-flops, multivibrators of all kinds, D to A and A to
D, digital circuits, building a state machine, A/D D/A, programmable components." Outcomes: building
circuits with discrete logic gates and flip-flops, programming programmable components, projects with
A/D and D/A converters.

- 13 Digital building blocks: logic gates, flip-flops, multivibrators, state machines, programmable logic
- 14 Between analog and digital: A/D and D/A converters

## What is not from HUJI

Part B (modules 15–28) is not based on a university syllabus: it is the industry practice of
designing and manufacturing a product, around the running product in `docs/running-product.md`.
