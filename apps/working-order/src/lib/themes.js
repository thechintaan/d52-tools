// Casing + paper finishes. Applied as CSS custom properties on the app root.
// Text colours (--faded, --label, --accent-ink) are tuned to reach WCAG AA (4.5:1) on every casing and paper.

export const THEMES = [
  {
    id: "thermal",
    name: "Thermal",
    swatch: ["#E6E2D8", "#FDFBF7", "#D94E34"],
    vars: {
      "--backdrop": "radial-gradient(circle at 50% 18%, #2D2A26 0%, #141312 74%)",
      "--case": "#E6E2D8",
      "--case-2": "#D8D3C5",
      "--stroke": "#BFBAAA",
      "--screw": "#C4BEAD",
      "--paper": "#FDFBF7",
      "--paper-edge": "#EAE5D8",
      "--ink": "#1F1E1D",
      "--faded": "#777268",
      "--rule": "#D6CFBE",
      "--pen": "#C83B2B",
      "--accent": "#D94E34",
      "--accent-dark": "#9E3019",
      "--accent-ink": "#111210",
      "--label": "#5D5950",
    },
  },
  {
    id: "kraft",
    name: "Kraft",
    swatch: ["#C79A64", "#F5F1E6", "#D8402C"],
    vars: {
      "--backdrop": "radial-gradient(circle at 50% 18%, #2A241C 0%, #131110 76%)",
      "--case": "#C79A64",
      "--case-2": "#B58A57",
      "--stroke": "#9C7546",
      "--screw": "#A8804F",
      "--paper": "#F5F1E6",
      "--paper-edge": "#E3DCC9",
      "--ink": "#23211E",
      "--faded": "#726B5B",
      "--rule": "#CFC5AB",
      "--pen": "#D8402C",
      "--accent": "#DB4F3D",
      "--accent-dark": "#9C2A1B",
      "--accent-ink": "#111210",
      "--label": "#32281B",
    },
  },
  {
    id: "graphite",
    name: "Graphite",
    swatch: ["#3B3A37", "#EDEAE2", "#2B5CB8"],
    vars: {
      "--backdrop": "radial-gradient(circle at 50% 18%, #23252A 0%, #0F1013 76%)",
      "--case": "#3B3A37",
      "--case-2": "#2E2D2B",
      "--stroke": "#54524D",
      "--screw": "#57554F",
      "--paper": "#EDEAE2",
      "--paper-edge": "#DAD5C8",
      "--ink": "#1A1A19",
      "--faded": "#696861",
      "--rule": "#C6C1B4",
      "--pen": "#2B5CB8",
      "--accent": "#5B7FD6",
      "--accent-dark": "#37518F",
      "--accent-ink": "#111210",
      "--label": "#C9C5BA",
    },
  },
];

export const themeById = (id) => THEMES.find((t) => t.id === id) || THEMES[0];

// Paper stock, chosen independently of the casing finish.
export const PAPERS = [
  { id: "thermal", name: "Thermal", swatch: "#FDFBF7" },
  {
    id: "kraft",
    name: "Kraft",
    swatch: "#DCBB8C",
    vars: {
      "--paper": "#DCBB8C",
      "--paper-edge": "#C6A374",
      "--ink": "#2A211A",
      "--faded": "#594A38",
      "--rule": "#C4482F",
    },
  },
];

export const paperVars = (id) => PAPERS.find((p) => p.id === id)?.vars || {};

