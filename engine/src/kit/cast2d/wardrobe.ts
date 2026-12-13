// Everyone the stories can cast, dressed by era. Pick the set that matches the story; for a one-off
// change pass `wear` to <Character>. Add a new role or era by adding entries here.
import type { Wear } from "./person";

export const WARDROBE = {
  // present day
  adult: { body: "#7b5ac9", hair: "short" },
  woman: { body: "#2f9e9e", hair: "bob", hairColor: "#6a3f28", skirt: "#3b4266" },
  kid: { size: "kid", body: "#f08a24", hat: "cap", hatColor: "#d9443a", legs: "#2e4a82" },
  grandma: { body: "#3f9e96", robe: "#c25a7a", hair: "bun", hairColor: "#e8e4ee", glasses: true, right: "cane" },
  scientist: { body: "#f4f2ee", lapels: "#dfe6ee", tie: "#3b7fd6", buttons: "#9aa4ae", hair: "curly", hairColor: "#dcdae2", moustache: "#dcdae2", glasses: true, right: "flask" },
  bigGuy: { size: "stout", body: "#d9553f", hair: "short", moustache: "#3a2a22", belt: "#4a3426" },
  worker: { body: "#f08a2c", stripes: "#ffe95c", hat: "hardhat", hatColor: "#f6c21c", belt: "#4a3426" },
  engineer: { body: "#3d7fc4", hat: "hardhat", hatColor: "#f4f2ee", belt: "#4a3426", buttons: "#dfe6ee", right: "wrench" },
  tourist: { body: "#22a98a", hat: "straw", trim: "#c4303a", shades: true },
  farmer: { body: "#4f78b8", hat: "straw", trim: "#c4303a", towel: "#d9443a", right: "pitchfork" },
  teacher: { body: "#8c3f5c", skirt: "#8c3f5c", hair: "bun", glasses: true, right: "book" },
  doctor: { body: "#f4f2ee", lapels: "#9fd4ea", buttons: "#9aa4ae", hair: "short", badge: "#e0353f" },
  nurse: { body: "#8fd0e0", robe: "#8fd0e0", hat: "nurse", hair: "bun", hairColor: "#6a3f28" },
  chef: { body: "#f4f2ee", hat: "chef", buttons: "#3a3a46", moustache: "#3a2a22", right: "ladle" },
  police: { body: "#2b3a66", hat: "police", hatColor: "#2b3a66", badge: "#e8b830", belt: "#22202a", tie: "#22202a" },
  businessman: { body: "#34384a", lapels: "#f4f2ee", tie: "#c4303a", hair: "short", shades: true },
  // Indonesia
  ibuHijab: { body: "#2f9e77", robe: "#1f7a5c", hat: "hijab", hatColor: "#4fc49a", face: { extras: ["blush"] } },
  bapakBakso: { body: "#f4f2ee", hat: "peci", hatColor: "#2a2635", apron: "#d9c49a", towel: "#d9443a", moustache: "#2a2230", right: "ladle" },
  siswaSD: { size: "kid", body: "#f8f8fb", hat: "cap", hatColor: "#d02f36", tie: "#d02f36", legs: "#b8252c" },
  siswiSD: { size: "kid", body: "#f8f8fb", skirt: "#d02f36", tie: "#d02f36", hair: "pigtails", hairColor: "#2a2230", face: { extras: ["blush"] } },
  // kingdoms, adventure, fantasy
  king: { body: "#6b2f8c", robe: "#c4303a", cape: "#8c2030", hat: "crown", beard: "#b5622c", belt: "#e8b830", right: "scepter" },
  queen: { body: "#2f8c6a", robe: "#2f8c6a", hat: "crown", hair: "long", hairColor: "#c4602c", sash: "#e8b830" },
  knight: { body: "#3264a8", armor: "#c3ccd6", hat: "knight", belt: "#4a3426", right: "sword", left: "shield", trim: "#3264a8" },
  viking: { size: "stout", body: "#7a5636", hat: "viking", beard: "#d9702c", belt: "#3a2a22", right: "sword" },
  wizard: { body: "#53368c", robe: "#53368c", hat: "wizard", hatColor: "#3c2a70", beard: "#eeecf4", right: "staff" },
  pirate: { body: "#a8323c", hat: "pirate", hatColor: "#2a2635", belt: "#2a2635", buttons: "#e8b830", beard: "#3a2a22", right: "sword" },
  ninja: { body: "#2c2a3a", hat: "ninja", hatColor: "#2c2a3a", sash: "#a8323c", right: "sword" },
  cowboy: { body: "#a8543a", hat: "cowboy", hatColor: "#c48a48", trim: "#6a3f28", belt: "#4a3426", buttons: "#e8b830", moustache: "#6a3f28" },
  sultan: { body: "#1f7a6a", robe: "#1f7a6a", hat: "turban", hatColor: "#f59a23", moustache: "#2a2230", sash: "#c4303a" },
  pharaoh: { body: "#f4eedc", robe: "#f4eedc", hat: "pharaoh", sash: "#2a62a8", belt: "#e8b830", right: "scepter" },
  victorian: { body: "#2a2635", hat: "tophat", hatColor: "#2a2635", trim: "#a8323c", lapels: "#f4f2ee", tie: "#2a2635" },
  // Roman era
  legion: { body: "#c4303a", skirt: "#c4303a", armor: "#c3ccd6", cape: "#8c2030", hat: "roman", belt: "#6a3f28", left: "shield", right: "spear" },
  oldSoldier: { body: "#7a4438", skirt: "#7a4438", armor: "#a89c8c", hat: "roman", hatColor: "#a89c8c", trim: "#8a5048", beard: "#eeecf4", right: "spear" },
  senator: { body: "#f4efe2", robe: "#f4efe2", sash: "#6b2f8c", hair: "short" },
  romanMan: { body: "#c07a3e", skirt: "#c07a3e", belt: "#6a3f28", hair: "curly", hairColor: "#4a3020" },
  romanWoman: { body: "#d9a23c", robe: "#a84a70", hair: "bun", belt: "#e8b830" },
} satisfies Record<string, Wear>;

export type CastName = keyof typeof WARDROBE;
