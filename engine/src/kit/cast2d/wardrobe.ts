// Everyone the stories can cast, dressed by era. Pick the set that matches the story; for a one-off
// change pass `wear` to <Character>. Add a new era by adding entries here.
import { INK, KID, OFFICER, PARENT, RIFLEMAN, SKIN, soldier, townsfolk } from "./base";
import { OUTFITS } from "./roman";
import type { Wear } from "./person";

const TAN = "#f0c39a", BROWN = "#c99067";

export const WARDROBE = {
  // present day
  adult: { jacket: "#7b5ac9", pants: "#3b3f52", boots: "#5a3b2a", skin: TAN, hair: "#2b211c" },
  woman: { jacket: "#2f9e9e", pants: "#3b3f52", boots: "#5a3b2a", skin: SKIN, hair: "#5a3421", bun: true },
  kid: { ...KID, skin: TAN },
  grandma: { jacket: "#3f9e96", pants: "#3b3f52", dress: "#c25a7a", boots: "#4a3426", skin: TAN, hair: "#e8e4dc", bun: true, glasses: true, cane: true },
  scientist: { jacket: "#f4f1ea", pants: "#4a4d5a", boots: INK, skin: SKIN, beard: "#b9b6ae", glasses: true, buttons: "#9aa0a8" },
  bigGuy: { jacket: "#d9553f", pants: "#2f3f66", boots: INK, skin: BROWN, hair: "#1e1714", build: "stout", moustache: "#2a1d16" },
  worker: { jacket: "#d9553f", pants: "#2f3f66", boots: "#4a3426", skin: BROWN, hardhat: "#f6c21c", belt: "#7a4a2a" },
  engineer: { jacket: "#3d7fc4", pants: "#27466e", boots: "#4a3426", skin: TAN, hardhat: "#f4f1ea", belt: "#7a4a2a" },
  tourist: { jacket: "#f08a2c", pants: "#5d7a3a", boots: "#f4f1ea", skin: SKIN, hair: "#5a3b2a", strawhat: true, shorts: true },
  farmer: { jacket: "#f4f1ea", pants: "#6b7a3a", boots: "#4a3426", skin: BROWN, strawhat: true, towel: "#d9553f", shorts: true },
  parent: PARENT,
  // Indonesia
  ibuHijab: { jacket: "#2f9e77", pants: "#1f6b55", dress: "#1f6b55", boots: "#4a3426", skin: TAN, hijab: "#57c49a" },
  bapakBakso: { jacket: "#f4f1ea", pants: "#3a3f4d", boots: "#4a3426", skin: BROWN, peci: "#22202a", towel: "#d94f43", apron: "#d8c9a6", moustache: "#1e1714" },
  siswaSD: { jacket: "#ffffff", pants: "#c92f35", boots: INK, skin: TAN, hat: "cap", cap: "#c92f35", tie: "#c92f35", shorts: true, build: "kid" },
  siswiSD: { jacket: "#ffffff", pants: "#c92f35", skirt: "#c92f35", boots: INK, skin: SKIN, hair: "#2b211c", pigtails: true, tie: "#c92f35", build: "kid" },
  // 1800s
  rifleman: RIFLEMAN,
  officer: OFFICER,
  soldier: soldier(1),
  townsman: townsfolk(0),
  townswoman: townsfolk(1),
  // Roman era
  legion: { roman: OUTFITS.legion },
  oldSoldier: { roman: OUTFITS.old },
  king: { roman: OUTFITS.king },
  senator: { roman: OUTFITS.toga },
  romanMan: { roman: OUTFITS.civA },
  romanWoman: { roman: OUTFITS.civB },
  romanTrader: { roman: OUTFITS.civC },
  romanBaker: { roman: OUTFITS.workA },
  romanSmith: { roman: OUTFITS.workB },
} satisfies Record<string, Wear>;

export type CastName = keyof typeof WARDROBE;
