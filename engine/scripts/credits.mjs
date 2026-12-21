// Prints the credit lines for the props in public/props (paste them into the video description).
import { existsSync, readFileSync } from "node:fs";
const f = "public/props/CREDITS.json";
if (!existsSync(f)) { console.log("No props downloaded: nothing to credit."); process.exit(0); }
for (const c of JSON.parse(readFileSync(f, "utf8"))) console.log(`${c.title ?? c.name}${c.author ? ` by ${c.author}` : ""}${c.license ? `, ${c.license}` : ""}${c.link ? `, ${c.link}` : ""}${c.credit ? `, ${c.credit}` : ""}`);
console.log("Avatars: Microsoft Rocketbox Avatar Library (MIT), converted by ch-bas/rocketbox-threejs.");
