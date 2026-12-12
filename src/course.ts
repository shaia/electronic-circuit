/**
 * The course map: every module of Electronic Circuit Design, in both languages, and the objectives
 * of every written lesson.
 *
 * The course has two tracks. Part A (academic, modules 1–14) follows the circuits-and-electronics
 * sequence of the Hebrew University of Jerusalem's engineering programme (docs/huji-alignment.md):
 * modules 1–9 the topics of 83335 Introduction to Electrical Engineering in syllabus order, 10–12 the
 * analog electronics of 83340 (BJT, MOSFET/CMOS, op-amps), 13–14 the digital electronics and A/D–D/A
 * conversion of 83394. Part B (practice, modules 15–28) is the daily work of engineering and
 * manufacturing a real product. Each Part B lesson teaches one industry topic and ends with an
 * <Product> section that applies it to the course's running product, a battery-powered wireless
 * sensor node (Li-ion cell and charger, buck regulator, microcontroller, analog sensor front end,
 * radio).
 *
 * Each module is a chapter on the platform, and its lesson is <module>.1: module 2 (nodal analysis
 * and Thévenin) is lesson 2.1, module 17 (real passives and decoupling) is lesson 17.1. Teaching
 * order is the order of `chapters`, which is also numeric order.
 *
 * Objective texts are plain text (lesson header, progress), no TeX. A formula inside Hebrew is
 * wrapped in U+2066 … U+2069 so the bidi algorithm keeps it in reading order.
 */

import type { Lang } from './i18n';

export type Text = Record<Lang, string>;

export interface Objective {
  id: string;
  text: Text;
}

export interface PlannedLesson {
  id: string;
  title: Text;
  objectives: Objective[];
}

/** The two halves of the course: the theory, and the work of shipping a product. */
export type Track = 'academic' | 'practice';

export const TRACKS: Record<Track, Text> = {
  academic: { en: 'Part A · Academic: circuit theory and design', he: 'חלק א׳ · אקדמי: תורת המעגלים ותכנונם' },
  practice: {
    en: 'Part B · In practice: engineering and manufacturing a product',
    he: 'חלק ב׳ · בפועל: הנדסה וייצור של מוצר',
  },
};

/** The sections of each track, in teaching order. */
export type Part =
  | 'circuitsI'
  | 'circuitsII'
  | 'analog'
  | 'digital'
  | 'definition'
  | 'schematic'
  | 'layout'
  | 'bringup'
  | 'production'
  | 'lifecycle';

export const PARTS: Record<Part, Text> = {
  circuitsI: { en: 'A1 · Circuit theory I: resistive and nonlinear circuits', he: 'א1 · תורת המעגלים א׳: מעגלים התנגדותיים ולא-ליניאריים' },
  circuitsII: { en: 'A2 · Circuit theory II: dynamic circuits and AC', he: 'א2 · תורת המעגלים ב׳: מעגלים דינמיים וזרם חילופין' },
  analog: { en: 'A3 · Analog electronics', he: 'א3 · אלקטרוניקה אנלוגית' },
  digital: { en: 'A4 · Digital electronics and conversion', he: 'א4 · אלקטרוניקה ספרתית והמרה' },
  definition: { en: 'B1 · Defining the product', he: 'ב1 · הגדרת המוצר' },
  schematic: { en: 'B2 · Schematic design', he: 'ב2 · תכנון השרטוט החשמלי' },
  layout: { en: 'B3 · PCB layout and EMC', he: 'ב3 · תכנון מעגל מודפס ותאימות אלקטרומגנטית' },
  bringup: { en: 'B4 · Bring-up', he: 'ב4 · הפעלה ראשונה' },
  production: { en: 'B5 · Manufacturing and test', he: 'ב5 · ייצור ובדיקות' },
  lifecycle: { en: 'B6 · Reliability and the product lifecycle', he: 'ב6 · אמינות ומחזור חיי המוצר' },
};

export const PART_TRACK: Record<Part, Track> = {
  circuitsI: 'academic',
  circuitsII: 'academic',
  analog: 'academic',
  digital: 'academic',
  definition: 'practice',
  schematic: 'practice',
  layout: 'practice',
  bringup: 'practice',
  production: 'practice',
  lifecycle: 'practice',
};

export interface Chapter {
  /** the module number */
  n: number;
  part: Part;
  title: Text;
  lessons: PlannedLesson[];
}

const LRI = '⁦';
const PDI = '⁩';
export const f = (formula: string) => `${LRI}${formula}${PDI}`;

/** A module not yet written: one planned lesson, titled like the module. */
const planned = (n: number, part: Part, en: string, he: string): Chapter => ({
  n,
  part,
  title: { en, he },
  lessons: [{ id: `${n}.1`, title: { en, he }, objectives: [] }],
});

export const chapters: Chapter[] = [
  /* ------------------------------------------------------------ Part A: academic */
  {
    n: 1,
    part: 'circuitsI',
    title: {
      en: 'Lumped circuits, elements and Kirchhoff’s laws',
      he: 'מעגלים מרוכזים, רכיבים וחוקי קירכהוף'
    },
    lessons: [
      {
        id: '1.1',
        title: {
          en: 'Lumped circuits, elements and Kirchhoff’s laws',
          he: 'מעגלים מרוכזים, רכיבים וחוקי קירכהוף'
        },
        objectives: [
          {
            id: 'OBJ-1.1-1',
            text: {
              en: 'Identify nodes, branches and loops, choose reference directions and state when a lumped model applies.',
              he: 'לזהות צמתים, ענפים ולולאות, לבחור כיווני ייחוס ולהסביר מתי מתאים מודל מרוכז.'
            }
          },
          {
            id: 'OBJ-1.1-2',
            text: {
              en: 'Use element laws and Kirchhoff’s current and voltage laws to find signed currents and voltages.',
              he: 'לחשב זרמים ומתחים על סימניהם בעזרת חוקי הרכיבים וחוקי הזרמים והמתחים של קירכהוף.'
            }
          },
          {
            id: 'OBJ-1.1-3',
            text: {
              en: 'Reduce series and parallel resistors and predict the effect of opening or closing a branch.',
              he: 'לחשב התנגדות שקולה של נגדים בטור ובמקביל ולחזות מה ישתנה בפתיחה או בסגירה של ענף.'
            }
          },
          {
            id: 'OBJ-1.1-4',
            text: {
              en: 'Use the passive sign convention to check power balance and calculate energy.',
              he: 'להשתמש במוסכמת הסימנים הפסיבית כדי לבדוק מאזן הספקים ולחשב אנרגיה.'
            }
          }
        ]
      }
    ]
  },
  {
    n: 2,
    part: 'circuitsI',
    title: { en: 'Nodal analysis, Thévenin equivalents and loading', he: 'ניתוח צמתים, שקול תבנן והעמסה' },
    lessons: [
      {
        id: '2.1',
        title: { en: 'Nodal analysis, Thévenin equivalents and loading', he: 'ניתוח צמתים, שקול תבנן והעמסה' },
        objectives: [
          {
            id: 'OBJ-2.1-1',
            text: {
              en: 'Write the node-voltage equations (KCL at every non-reference node) of a resistive network with independent sources, and solve them for every node voltage and branch current.',
              he: 'לכתוב את משוואות מתחי הצמתים (חוק הזרמים של קירכהוף בכל צומת שאינו צומת הייחוס) של רשת נגדים עם מקורות בלתי תלויים, ולפתור אותן לכל מתחי הצמתים וזרמי הענפים.',
            },
          },
          {
            id: 'OBJ-2.1-2',
            text: {
              en: 'Find the Thévenin and Norton equivalents of a linear two-terminal network from its open-circuit voltage, its short-circuit current, or by setting its sources to zero, and convert between them with Vth = IN Rth.',
              he: `למצוא את שקולי תבנן ונורטון של רשת ליניארית בעלת שני הדקים מתוך מתח ההדקים הפתוחים, זרם הקצר או איפוס המקורות, ולהמיר ביניהם בעזרת ${f('Vth = IN Rth')}.`,
            },
          },
          {
            id: 'OBJ-2.1-3',
            text: {
              en: 'Predict the terminal voltage, current and power for any load from the equivalent circuit, and explain why a voltage measured with no load differs from the voltage under load.',
              he: 'לחזות את מתח ההדקים, הזרם וההספק עבור כל עומס מתוך המעגל השקול, ולהסביר מדוע מתח שנמדד ללא עומס שונה מהמתח תחת עומס.',
            },
          },
          {
            id: 'OBJ-2.1-4',
            text: {
              en: 'Derive the maximum power transfer condition RL = Rth, and explain why most electronic designs deliberately work far from it, with RL much larger than Rth for voltage transfer and efficiency.',
              he: `לגזור את תנאי העברת ההספק המרבית ${f('RL = Rth')}, ולהסביר מדוע רוב התכנונים האלקטרוניים עובדים במכוון רחוק ממנו, עם ${f('RL')} גדול בהרבה מ-${f('Rth')} לשם העברת מתח ונצילות.`,
            },
          },
        ],
      },
    ],
  },
  {
    n: 3,
    part: 'circuitsI',
    title: {
      en: 'Nonlinear elements and small-signal analysis',
      he: 'רכיבים לא-ליניאריים וניתוח אות קטן'
    },
    lessons: [
      {
        id: '3.1',
        title: {
          en: 'Nonlinear elements and small-signal analysis',
          he: 'רכיבים לא-ליניאריים וניתוח אות קטן'
        },
        objectives: [
          {
            id: 'OBJ-3.1-1',
            text: {
              en: 'Construct a load line, find its intersection with a nonlinear characteristic and check that the operating point is physically admissible.',
              he: 'לבנות קו עומס, למצוא את חיתוכו עם אופיין לא־ליניארי ולבדוק שנקודת העבודה אפשרית מבחינה פיזיקלית.'
            }
          },
          {
            id: 'OBJ-3.1-2',
            text: {
              en: 'Distinguish static and differential resistance and estimate the local slope from a device law or measured data.',
              he: 'להבחין בין התנגדות סטטית להתנגדות דיפרנציאלית ולחשב שיפוע מקומי מחוק הרכיב או מנתוני מדידה.'
            }
          },
          {
            id: 'OBJ-3.1-3',
            text: {
              en: 'Linearize a device about its DC bias and solve the incremental circuit for a change in the source.',
              he: 'לקרב את אופיין הרכיב בקירוב ליניארי סביב נקודת העבודה ולחשב את התגובה לשינוי במקור בעזרת מעגל אות קטן.'
            }
          },
          {
            id: 'OBJ-3.1-4',
            text: {
              en: 'Quantify approximation error, DC shift and second-harmonic distortion, and select a signal amplitude that meets a specification.',
              he: 'לחשב שגיאת קירוב, שינוי בערך הממוצע ועיוות בהרמוניה השנייה ולבחור משרעת אות שעומדת בדרישה.'
            }
          }
        ]
      }
    ]
  },
  planned(4, 'circuitsII', 'First-order circuits: zero-input and zero-state response', 'מעגלים מסדר ראשון: תגובת כניסה אפס ותגובת מצב אפס'),
  planned(5, 'circuitsII', 'Second-order circuits: zero-input and zero-state response', 'מעגלים מסדר שני: תגובת כניסה אפס ותגובת מצב אפס'),
  planned(6, 'circuitsII', 'Higher-order circuits: the Laplace method, linear time-invariant circuits and convolution', 'מעגלים מסדר גבוה: שיטת לפלס, מעגלים ליניאריים קבועים בזמן וקונבולוציה'),
  planned(7, 'circuitsII', 'Phasors, sinusoidal steady state and resonant circuits', 'פאזורים, מצב מתמיד סינוסי ומעגלי תהודה'),
  planned(8, 'circuitsII', 'Coupling elements: coupled inductors, transformers and controlled sources', 'רכיבי צימוד: סלילים מצומדים, שנאים ומקורות מבוקרים'),
  planned(9, 'analog', 'Introduction to diodes', 'מבוא לדיודות'),
  planned(10, 'analog', 'Bipolar transistors: DC operating point and AC operation', 'טרנזיסטורים דו-קוטביים: נקודת עבודה ופעולה בזרם חילופין'),
  planned(11, 'analog', 'MOSFETs and CMOS circuits', 'טרנזיסטורי MOSFET ומעגלי CMOS'),
  planned(12, 'analog', 'Operational amplifiers', 'מגברי שרת'),
  planned(13, 'digital', 'Digital building blocks: logic gates, flip-flops, multivibrators, state machines and programmable logic', 'אבני בניין ספרתיות: שערים לוגיים, פליפלופים, רבי-רטט, מכונות מצבים ורכיבים מתכנתים'),
  planned(14, 'digital', 'Between analog and digital: A/D and D/A converters', 'בין אנלוגי לספרתי: ממירי A/D ו-D/A'),

  /* ------------------------------------------------------------ Part B: in practice */
  planned(15, 'definition', 'From requirements to architecture: specifications, block diagram and budgets', 'מדרישות לארכיטקטורה: מפרט, תרשים מלבנים ותקציבים'),
  planned(16, 'definition', 'Datasheets and component selection: tolerance, derating and worst case', 'דפי נתונים ובחירת רכיבים: סבולת, הורדת עומס ומקרה גרוע'),
  {
    n: 17,
    part: 'schematic',
    title: { en: 'Real passives and decoupling', he: 'רכיבים סבילים ממשיים וניתוק' },
    lessons: [
      {
        id: '17.1',
        title: { en: 'Real passives and decoupling', he: 'רכיבים סבילים ממשיים וניתוק' },
        objectives: [
          {
            id: 'OBJ-17.1-1',
            text: {
              en: 'Model a real capacitor as C in series with ESR and ESL, compute its impedance magnitude |Z(f)| and self-resonant frequency f_SR = 1 / (2 pi sqrt(ESL C)), and name the capacitive, resistive and inductive regions of its curve.',
              he: `למדל קבל ממשי כקיבול ${f('C')} בטור עם ${f('ESR')} ו-${f('ESL')}, לחשב את גודל העכבה ${f('|Z(f)|')} ואת תדר התהודה העצמית ${f('f_SR = 1 / (2 pi sqrt(ESL C))')}, ולזהות את התחום הקיבולי, ההתנגדותי והשראותי בעקומה.`,
            },
          },
          {
            id: 'OBJ-17.1-2',
            text: {
              en: 'Explain how a decoupling capacitor supplies a load’s fast current steps locally, and size a decoupling network from a target impedance Z_target = dV / dI over the frequency band where the load draws current.',
              he: `להסביר כיצד קבל ניתוק מספק מקרוב את קפיצות הזרם המהירות של עומס, ולתכנן רשת ניתוק מתוך עכבת יעד ${f('Z_target = dV / dI')} לאורך תחום התדרים שבו העומס צורך זרם.`,
            },
          },
          {
            id: 'OBJ-17.1-3',
            text: {
              en: 'Predict the anti-resonance peak of two different capacitors in parallel, and explain how ESR and the mounting inductance of pads, vias and traces set the impedance floor.',
              he: 'לחזות את שיא התהודה הנגדית של שני קבלים שונים במקביל, ולהסביר כיצד ה-ESR וההשראות של ההרכבה (רפידות, מעברים ומסלולים) קובעים את רצפת העכבה.',
            },
          },
          {
            id: 'OBJ-17.1-4',
            text: {
              en: 'Account for the DC-bias, temperature and tolerance derating of class II ceramic capacitors (X5R, X7R) when choosing a part, and apply it to the decoupling of the sensor node’s microcontroller and buck regulator output.',
              he: `להביא בחשבון את הירידה בקיבול של קבלים קרמיים מסוג II ‏(${f('X5R, X7R')}) עם מתח ישר, טמפרטורה וסבולת בבחירת רכיב, וליישם זאת בניתוק המיקרו-בקר ומוצא ממיר ההורדה של צומת החיישן.`,
            },
          },
        ],
      },
    ],
  },
  planned(18, 'schematic', 'Schematic capture and design review: conventions, ERC and protection', 'שרטוט חשמלי וסקר תכנון: מוסכמות, בדיקת חוקים והגנות'),
  planned(19, 'schematic', 'The power tree: regulator choice, sequencing and thermal design', 'עץ ההספק: בחירת מייצבים, סדר הדלקה ותכנון תרמי'),
  planned(20, 'layout', 'PCB layout I: stack-up, return paths, grounding and placement', 'תכנון מעגל מודפס א׳: מבנה שכבות, מסלולי חזרה, הארקה ומיקום רכיבים'),
  planned(21, 'layout', 'PCB layout II: signal integrity and mixed-signal partitioning', 'תכנון מעגל מודפס ב׳: שלמות אותות וחלוקה בין אנלוגי לדיגיטלי'),
  planned(22, 'layout', 'EMC and compliance: emissions, immunity and pre-compliance testing', 'תאימות אלקטרומגנטית ותקינה: פליטה, חסינות ובדיקות מקדימות'),
  planned(23, 'bringup', 'Bring-up and debugging: instruments, probing and a bring-up plan', 'הפעלה ראשונה וניפוי תקלות: מכשירי מדידה, מדידה נכונה ותוכנית הפעלה'),
  planned(24, 'production', 'Design for manufacturing and assembly: fabrication, SMT and output files', 'תכנון לייצור ולהרכבה: ייצור מעגלים, הרכבה משטחית וקובצי ייצור'),
  planned(25, 'production', 'Design for test: test points, in-circuit and functional test, yield', 'תכנון לבדיקות: נקודות בדיקה, בדיקה במעגל ובדיקה תפקודית, תפוקה'),
  planned(26, 'production', 'BOM cost, supply chain, component lifecycle and second sources', 'עלות רשימת החלקים, שרשרת אספקה, מחזור חיי רכיבים ומקורות חלופיים'),
  planned(27, 'lifecycle', 'Reliability and failure analysis: stress testing, field returns and ECOs', 'אמינות וניתוח כשלים: בדיקות עמידות, החזרות מהשטח ושינויים הנדסיים'),
  planned(28, 'lifecycle', 'EVT, DVT, PVT and mass production: documentation and the contract manufacturer', 'שלבי EVT,‏ DVT,‏ PVT וייצור סדרתי: תיעוד ועבודה עם קבלן ייצור'),
];

/** "2.1" → "2-1", the lesson's path segment. */
export const lessonSlug = (id: string) => id.replace('.', '-');

/** A module number as the course prints it: 4 → "04". */
export const moduleNumber = (n: number) => String(n).padStart(2, '0');

export function chapterOf(id: string): Chapter | undefined {
  const n = Number(id.split('.')[0]);
  return chapters.find((c) => c.n === n);
}

/** The track a lesson belongs to: practice lessons end with an <Product> section. */
export const trackOf = (id: string): Track | undefined => {
  const c = chapterOf(id);
  return c ? PART_TRACK[c.part] : undefined;
};

/** All planned lessons in course order. */
export const lessonOrder: PlannedLesson[] = chapters.flatMap((c) => c.lessons);

/** Every objective of the course, by id. */
export const objectiveById: Map<string, Objective & { lesson: string }> = new Map(
  lessonOrder.flatMap((l) => l.objectives.map((o) => [o.id, { ...o, lesson: l.id }] as const)),
);

/** The objectives of one chapter, in course order. */
export const chapterObjectives = (n: number): Objective[] =>
  (chapters.find((c) => c.n === n)?.lessons ?? []).flatMap((l) => l.objectives);
