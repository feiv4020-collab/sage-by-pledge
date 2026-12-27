import assert from "node:assert/strict";
import { extractName as n } from "./extractName";
const cases: [string, string][] = [
  ["I'm Eminence.", "Eminence"], ["Eminence", "Eminence"], ["my name is Ada Obi", "Ada Obi"],
  ["Hi, I am Tunde!", "Tunde"], ["call me chidi", "Chidi"], ["It's Fatima", "Fatima"],
  ["I’m Zainab", "Zainab"], ["They call me Kola", "Kola"], ["hello my name is Ngozi Eze please", "Ngozi Eze"],
  ["i'm", "friend"], ["   ", "friend"], ["", "friend"], ["123", "friend"], ["Mary-Jane", "Mary-Jane"], ["I am O'Neil", "O'Neil"],
];
for (const [i, o] of cases) assert.equal(n(i), o, `"${i}" -> "${n(i)}" (expected "${o}")`);
console.log("extractName: ALL", cases.length, "CASES PASSED");
