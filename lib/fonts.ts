import { Frank_Ruhl_Libre } from "next/font/google";

/** Hebrew biblical serif used for scripture text and Hebrew marks. */
export const frankRuhlLibre = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-frank-ruhl-libre",
});
