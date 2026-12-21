// Who is who. Every character is one of the Rocketbox avatars (MIT, Microsoft): the clothes come from the
// avatar, so pick the avatar that wears what the story needs. Extras (hats, robe, cape) are added on top.
import data from "../data/avatars.json";
import type { Dims } from "./skeleton";

/** Scale of people and props together: the toon places are built for tall, friendly people. */
export const WORLD = 1.45;

type Row = { id: string; cat: string; sex: "m" | "f"; age: "a" | "c"; job: string | null; d: number[] };
const ROWS = data.avatars as Row[];
const F = data.fields;
export const avatarIds = ROWS.map((r) => r.id);
export const avatarRow = (id: string): Row => {
  const r = ROWS.find((x) => x.id === id);
  if (!r) throw new Error(`Unknown avatar "${id}". Known: ${avatarIds.join(", ")}`);
  return r;
};
const val = (r: Row, k: string) => r.d[F.indexOf(k)];

/** Body measurements of an avatar, in metres (before WORLD). */
export const dimsOf = (id: string): Dims => {
  const r = avatarRow(id);
  const neck = val(r, "neck"), pelvis = val(r, "pelvis");
  return {
    head: (val(r, "eyeY") - neck) * 0.64, neckToHead: val(r, "eyeY") - neck, torso: neck - pelvis,
    chestK: (val(r, "shoulderY") - pelvis) / (neck - pelvis), hip: pelvis,
    upper: val(r, "upper"), fore: val(r, "fore"), thigh: val(r, "thigh"), shin: val(r, "shin"),
    shoulder: val(r, "shoulderX"), hipW: val(r, "hipX"), footX: val(r, "footX"), ankle: val(r, "ankle"),
    width: val(r, "shoulderX") * 1.45, unit: (val(r, "upper") + val(r, "fore")) / 210,
  };
};
export const isChild = (id: string) => avatarRow(id).age === "c";

export type Hat = "hijab" | "peci" | "crown" | "straw" | "wizard" | "helmet" | "turban" | "cap" | "beanie" | "tophat" | "chef";
/** What a character wears on top of its avatar's own clothes. */
export type Wear = {
  avatar: string;
  hat?: Hat; hatColor?: string; trim?: string;
  robe?: string; // long garment to the ankles
  cape?: string;
  sash?: string;
  scale?: number; // 1 = the avatar's own height
  /** a resting face for this character */
  face?: string;
};

const w = (avatar: string, rest: Omit<Wear, "avatar"> = {}): Wear => ({ avatar, ...rest });

export const CAST = {
  // everyday
  adult: w("Male_Adult_01"), man: w("Male_Adult_05"), woman: w("Female_Adult_01"), girl: w("Female_Child_01"), kid: w("Male_Child_01"),
  grandma: w("Female_Adult_08", { scale: 0.96 }), grandpa: w("Male_Adult_12", { scale: 0.97 }),
  teenBoy: w("Male_Adult_08", { scale: 0.93 }), bigGuy: w("Male_Adult_03", { scale: 1.05 }),
  // work
  worker: w("Construction_Male_01"), engineer: w("Construction_Male_04"), architect: w("Business_Female_02"),
  businessman: w("Business_Male_01"), businesswoman: w("Business_Female_01"), boss: w("Business_Male_04"),
  doctor: w("Medical_Male_01"), nurse: w("Medical_Female_01"), surgeon: w("Medical_Male_05"), scientist: w("Medical_Male_03"),
  police: w("Police_Male_01"), policewoman: w("Police_Female_01"), guard: w("Security_Male_01"),
  firefighter: w("Fire_Male_01"), firefighterF: w("Fire_Female_01"),
  pilot: w("Pilot_Male_01"), pilotF: w("Pilot_Female_01"),
  soldier: w("Military_Male_01"), soldierF: w("Military_Female_01"),
  chef: w("Chef_Female_01"), delivery: w("Delivery_Male_01"), farmer: w("Gardener_Male_01", { hat: "straw", hatColor: "#e2c36e" }),
  woodcutter: w("Wood_Male_01"), athlete: w("Sports_Male_01"), athleteF: w("Sports_Female_01"), referee: w("Sports_Male_03"),
  tourist: w("Male_Adult_10", { hat: "straw", hatColor: "#e2c36e" }),
  // Indonesia
  ibuHijab: w("Female_Adult_03", { hat: "hijab", hatColor: "#2f9e77" }),
  bapakBakso: w("Male_Adult_06", { hat: "peci", hatColor: "#1d1b22" }),
  siswaSD: w("Male_Child_02", { hat: "cap", hatColor: "#c92f35" }),
  siswiSD: w("Female_Child_02"),
  // stories: avatar + costume pieces
  king: w("Male_Adult_14", { hat: "crown", robe: "#7a2a8c", cape: "#a8323c", trim: "#f2bf2f" }),
  queen: w("Female_Adult_05", { hat: "crown", robe: "#2f8c6a", cape: "#8c2030", trim: "#f2bf2f" }),
  wizard: w("Male_Adult_12", { hat: "wizard", hatColor: "#3c2a70", robe: "#53368c" }),
  senator: w("Male_Adult_21", { robe: "#f4efe2", sash: "#6b2f8c" }),
  legionary: w("Military_Male_03", { hat: "helmet", hatColor: "#c3ccd6", cape: "#a8323c", trim: "#c4303a" }),
  sultan: w("Male_Adult_19", { sash: "#c4303a" }),
} satisfies Record<string, Wear>;
export type CastName = keyof typeof CAST;
export const resolveWear = (who: CastName | Wear): Wear => (typeof who === "string" ? CAST[who] : who);
