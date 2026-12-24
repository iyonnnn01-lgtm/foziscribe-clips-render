// The engine's expressions as ARKit-style face shapes (the 52 "AK_" shapes of the Rocketbox avatars).
// Names are the shapes without their prefix: JawOpen, MouthSmileLeft, ...  Weights 0 to 1.
type W = Record<string, number>;
const both = (name: string, v: number): W => ({ [`${name}Left`]: v, [`${name}Right`]: v });
const join = (...ws: W[]): W => Object.assign({}, ...ws);

export const EXPR: Record<string, W> = {
  neutral: {},
  happy: join(both("MouthSmile", 0.9), both("CheekSquint", 0.55), both("EyeSquint", 0.3), both("BrowOuterUp", 0.3), { JawOpen: 0.28 }),
  smile: join(both("MouthSmile", 0.6), both("CheekSquint", 0.25)),
  smug: join({ MouthSmileRight: 0.75, MouthSmileLeft: 0.2, BrowDownLeft: 0.45, EyeSquintLeft: 0.35, BrowOuterUpRight: 0.55 }),
  shocked: join(both("EyeWide", 0.95), { BrowInnerUp: 0.85 }, both("BrowOuterUp", 0.7), { JawOpen: 0.6, MouthFunnel: 0.25 }),
  panic: join(both("EyeWide", 0.85), { BrowInnerUp: 1, JawOpen: 0.75 }, both("MouthStretch", 0.6), both("MouthFrown", 0.2)),
  scared: join(both("EyeWide", 0.6), { BrowInnerUp: 1, JawOpen: 0.28 }, both("MouthStretch", 0.7), both("MouthFrown", 0.3)),
  confused: join({ BrowDownLeft: 0.55, BrowOuterUpRight: 0.65, MouthLeft: 0.5, MouthFrownRight: 0.35, EyeSquintLeft: 0.3, BrowInnerUp: 0.3 }),
  thinking: join({ BrowInnerUp: 0.35, BrowDownRight: 0.3, MouthPucker: 0.3, MouthRight: 0.4 }, both("EyeLookUp", 0.55)),
  dizzy: join(both("EyeSquint", 0.4), { JawOpen: 0.3, MouthDimpleLeft: 0.5, BrowInnerUp: 0.4 }, both("EyeLookUp", 0.5)),
  starstruck: join(both("EyeWide", 0.65), { BrowInnerUp: 0.6, JawOpen: 0.45 }, both("BrowOuterUp", 0.6), both("MouthSmile", 0.9)),
  sad: join({ BrowInnerUp: 0.95 }, both("MouthFrown", 0.85), both("EyeSquint", 0.2), both("MouthPress", 0.3), both("EyeLookDown", 0.3)),
  crying: join({ BrowInnerUp: 1, JawOpen: 0.22 }, both("MouthFrown", 1), both("EyeSquint", 0.65), both("CheekSquint", 0.3), both("MouthStretch", 0.25)),
  angry: join(both("BrowDown", 1), both("EyeSquint", 0.55), both("NoseSneer", 0.6), both("MouthPress", 0.5), both("MouthFrown", 0.4), { JawForward: 0.25 }),
  annoyed: join(both("BrowDown", 0.5), both("EyeSquint", 0.3), both("MouthPress", 0.4), both("MouthFrown", 0.2)),
  proud: join(both("MouthSmile", 0.5), both("BrowOuterUp", 0.35), both("EyeSquint", 0.2)),
  embarrassed: join(both("MouthSmile", 0.4), both("MouthDimple", 0.5), { BrowInnerUp: 0.5 }, both("CheekSquint", 0.5), both("EyeLookDown", 0.45)),
  sleepy: join(both("EyeBlink", 0.85), { JawOpen: 0.15 }, both("BrowDown", 0.2)),
  knockedOut: join(both("EyeBlink", 1), { JawOpen: 0.5 }, both("MouthStretch", 0.2)),
  determined: join(both("BrowDown", 0.7), both("MouthPress", 0.5), both("EyeSquint", 0.25), { JawForward: 0.1 }),
};

// Mouth shapes (Oculus visemes, "AA_VI_" shapes) that a talking character cycles through.
export const SPEECH = ["aa", "E", "O", "I", "U", "aa", "FF", "E", "O", "DD", "aa", "PP"];

export const mixWeights = (a: W, b: W, t: number): W => {
  const out: W = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out[k] = (a[k] ?? 0) * (1 - t) + (b[k] ?? 0) * t;
  return out;
};

/** The mouth shapes of one spoken word, from its letters. Vowels open the mouth, p b m close it. */
export const visemesOf = (text: string): { shape: string; weight: number }[] => {
  const t = text.toLowerCase().replace(/[^a-z]/g, "");
  const out: { shape: string; weight: number }[] = [];
  const push = (shape: string, weight: number) => { if (out[out.length - 1]?.shape !== shape) out.push({ shape, weight }); };
  for (let i = 0; i < t.length; i++) {
    const c = t[i], two = t.slice(i, i + 2);
    if (two === "th") { push("TH", 0.5); i++; }
    else if (two === "sh" || two === "ch") { push("CH", 0.6); i++; }
    else if (two === "ph") { push("FF", 0.7); i++; }
    else if ("aeiouy".includes(c)) push({ a: "aa", e: "E", i: "I", o: "O", u: "U", y: "I" }[c]!, c === "a" ? 1 : 0.85);
    else if ("pbm".includes(c)) push("PP", 0.8);
    else if ("fv".includes(c)) push("FF", 0.7);
    else if ("szc".includes(c)) push("SS", 0.4);
    else if ("tdln".includes(c)) push("DD", 0.35);
    else if ("kgqx".includes(c)) push("KK", 0.4);
    else if (c === "r") push("RR", 0.5);
    else if (c === "w") push("U", 0.7);
  }
  return out.length ? out : [{ shape: "aa", weight: 0.6 }];
};
