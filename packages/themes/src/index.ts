import { palettes } from "./palettes.js";
export const themes = [
  {
    version: 1,
    id: "harbor",
    name: "Harbor",
    brand: { companyName: "Harbor Cloud" },
    colors: {
      primary: "#2455CF",
      secondary: "#112148",
      background: "#EEF3FC",
      text: "#384868",
    },
    typography: { fontFamily: "Arial" },
    radius: 14,
    footer: "Harbor Cloud   /   Account services",
  },
  {
    version: 1,
    id: "grove",
    name: "Grove",
    brand: { companyName: "Grove & Co." },
    colors: {
      primary: "#116653",
      secondary: "#123C34",
      background: "#EDF5EF",
      text: "#35504A",
    },
    typography: { fontFamily: "Georgia" },
    radius: 4,
    footer: "Grove & Co.   •   Customer care",
  },
  {
    version: 1,
    id: "ink",
    name: "Ink",
    brand: { companyName: "Forma" },
    colors: {
      primary: "#5226B5",
      secondary: "#231831",
      background: "#F4F1FB",
      text: "#483F56",
    },
    typography: { fontFamily: "Verdana" },
    radius: 18,
    footer: "Forma   /   Workspace team",
  },
  ...palettes,
];
