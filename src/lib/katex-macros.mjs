// The course's project-wide TeX macros. Plain .mjs so astro.config.mjs can import it as well as the
// TypeScript code. KaTeX may add to a macros object it is given, so every render gets a fresh copy:
// katexMacros().
//
// Electrical engineering writes the imaginary unit j (i is current). Phasors are bold capitals.
const MACROS = {
  '\\jj': '\\mathrm{j}',
  '\\Real': '\\operatorname{Re}',
  '\\Imag': '\\operatorname{Im}',
  '\\Vth': 'V_{\\mathrm{Th}}',
  '\\Rth': 'R_{\\mathrm{Th}}',
  '\\Ino': 'I_{\\mathrm{N}}',
  '\\RL': 'R_{\\mathrm{L}}',
  '\\ESR': '\\mathrm{ESR}',
  '\\ESL': '\\mathrm{ESL}',
  '\\fsr': 'f_{\\mathrm{SR}}',
};

export const katexMacros = () => ({ ...MACROS });
