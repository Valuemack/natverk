// Små språkhjälpare så att meningar med siffror blir rätt åt båda hållen (upp/ned/oförändrat).
import { tal } from "./priser.js";

/** "steg 2,98 kr" / "sjönk 0,40 kr" / "var oförändrat" */
export const rorelse = (v, d = 2) => (v == null ? "saknar jämförelse" : v > 0.0049 ? `steg ${tal(v, d)} kr` : v < -0.0049 ? `sjönk ${tal(-v, d)} kr` : "var oförändrat");
/** "stigit 2,98 kr" / "sjunkit 0,40 kr" / "legat still" (perfekt, efter "har") */
export const andrats = (v, d = 2) => (v == null ? "saknar jämförelse" : v > 0.0049 ? `stigit ${tal(v, d)} kr` : v < -0.0049 ? `sjunkit ${tal(-v, d)} kr` : "legat still");
/** "dyrare" / "billigare" / "lika dyrt" */
export const dyrare = (v) => (v > 0.0049 ? "dyrare" : v < -0.0049 ? "billigare" : "lika dyrt");
/** "över" / "under" / "i nivå med" */
export const over = (v) => (v > 0.0049 ? "över" : v < -0.0049 ? "under" : "i nivå med");
/** Klass för färgmarkering av en ändring. */
export const klass = (v) => (v > 0.0049 ? "bp-upp" : v < -0.0049 ? "bp-ned" : "");
/** "båda kedjorna" / "alla tre kedjorna" */
export const kedjorna = (n) => (n === 1 ? "den enda kedjan" : n === 2 ? "båda kedjorna" : `alla ${["", "", "två", "tre", "fyra", "fem", "sex"][n] ?? n} kedjorna`);
/** Lista med "och": ["a","b","c"] -> "a, b och c" */
export const och = (a) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} och ${a.at(-1)}`);
/** Rätt preposition för ett land: "på Malta", "på Cypern", annars "i Polen". */
export const iLand = (namn) => `${/^(Malta|Cypern)$/.test(namn) ? "på" : "i"} ${namn}`;
