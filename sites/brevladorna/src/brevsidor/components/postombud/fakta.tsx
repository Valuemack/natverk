// Verifierade regler per nätverk, med källa. Används av navet, nära mig och nätverkssidorna.
// Allt här är kontrollerat mot fraktbolagens egna sidor (se kallor.ts). Det vi inte kunnat kontrollera står som "Står inte".
import type { KallNyckel } from "./kallor";
import { K, Tabell } from "./ui";

export type Regel = { natverk: string; href: string; ombud: string; box: string; forlang: string; annan: string; kallor: KallNyckel[] };

export const REGLER: Regel[] = [
  {
    natverk: "PostNord", href: "/postombud#postnord-paketbox",
    ombud: "7 dagar för de flesta paket, därefter tillbaka till avsändaren. Vissa tjänster har andra tider.",
    box: "3 dagar, gäller från 2 november 2026",
    forlang: "I paketbox: upp till 7 dagar sammanlagt, via PostNord-appen.",
    annan: "Ombud: ta med din egen och mottagarens legitimation. Paketbox: mottagaren delar nyckeln i appen.",
    kallor: ["pnRetur", "pnLiggetidBox", "pnHamta", "pnBoxDela"],
  },
  {
    natverk: "DHL", href: "/postombud#dhl",
    ombud: "7 dagar räknat från aviseringen, därefter tillbaka till avsändaren.",
    box: "Står inte. Skåptiden går inte att förlänga.",
    forlang: "Bemannat ombud: ytterligare 7 dagar från förlängningsdagen.",
    annan: "Ta med båda legitimationerna, eller använd en QR-kod som mottagaren delar.",
    kallor: ["dhlPrivat", "dhlSparning", "dhlHamta"],
  },
  {
    natverk: "DSV (Schenker)", href: "/postombud#schenker",
    ombud: "Oftast 14 dagar, därefter tillbaka till avsändaren.",
    box: "4 dagar",
    forlang: "Endast avsändaren kan be om mer tid. Paketbox: ingen förlängning.",
    annan: "Mottagaren delar en QR-kod skapad med BankID, eller du tar med båda legitimationerna.",
    kallor: ["dsvLiggOmbud", "dsvLiggBox", "dsvPrivat", "dsvLeg"],
  },
  {
    natverk: "Bring", href: "/postombud#bring",
    ombud: "Oftast 7 dagar, därefter retur som avsändaren betalar.",
    box: "4 dagar",
    forlang: "Enligt villkoren som mest 14 dagar hos ombud och 7 dagar i box.",
    annan: "Hämtaren visar din QR-kod, eller koden tillsammans med både sin och din legitimation.",
    kallor: ["bringVillkor", "bringOmbud"],
  },
  {
    natverk: "Instabox", href: "/postombud#instabox",
    ombud: "Finns inte, Instabox har enbart skåp.",
    box: "3 dagar, där helgdagar räknas som en halv dag",
    forlang: "Görs själv i appen eller via länken i sms:et.",
    annan: "Alla som har koden, utom när butiken kräver BankID.",
    kallor: ["instaboxTid", "instaboxVad", "instaboxEid"],
  },
  {
    natverk: "Budbee", href: "/postombud#budbee",
    ombud: "Finns inte, Budbee har boxar och hemleverans.",
    box: "3 dagar, där helgdagar räknas som en halv dag",
    forlang: "Ytterligare 3 dagar i appen eller via spårningslänken.",
    annan: "Ja, så länge leveransen inte kräver legitimation eller signatur.",
    kallor: ["budbeeKundtjanst"],
  },
];

export function LiggetidTabell({ rubrik = "Liggetid och uthämtning hos varje fraktbolag" }: { rubrik?: string }) {
  return (
    <Tabell rubrik={rubrik}>
      <thead><tr><th scope="col">Fraktbolag</th><th scope="col">Väntar hos ombud</th><th scope="col">Väntar i box</th><th scope="col">Mer tid</th><th scope="col">Någon annan hämtar</th><th scope="col">Källa</th></tr></thead>
      <tbody>
        {REGLER.map((r) => (
          <tr key={r.natverk}>
            <th scope="row">{r.href !== "/postombud" ? <a className="underline underline-offset-2" href={r.href}>{r.natverk}</a> : r.natverk}</th>
            <td>{r.ombud}</td><td>{r.box}</td><td>{r.forlang}</td><td>{r.annan}</td>
            <td>{r.kallor.map((k) => <span key={k} className="mr-1 inline-block"><K k={k} /></span>)}</td>
          </tr>
        ))}
      </tbody>
    </Tabell>
  );
}
