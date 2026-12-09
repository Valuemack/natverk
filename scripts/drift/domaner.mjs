// Nätverkets domäner. Huvuddomän → Pages-projekt, och omdirigeringsdomän → mål.
import { domainToASCII } from "node:url";

export const HUVUD = [
  ["loppisar.nu", "loppisar"], ["rödadagar.nu", "rodadagar"], ["vårdcentralen.nu", "vardcentralen"], ["apoteken.nu", "apoteken"],
  ["förskolor.nu", "forskolor"], ["komvux.nu", "komvux"], ["biblioteken.nu", "biblioteken"], ["bensinstationer.nu", "bensinstationer"],
  ["parkeringar.nu", "parkeringar"], ["pollenläget.se", "pollenlaget"], ["badstränder.se", "badstrander"], ["simhallar.se", "simhallar"],
  ["lekplatserna.nu", "lekplatserna"],
  // dagensbensinpris.se slogs ihop med bensinstationer.nu 2026-11-27. Domänen och Pages-projektet finns kvar, men projektet
  // publicerar bara en _redirects-fil med en 301 per gammal URL till bästa sida på bensinstationer.nu
  // (sites/dagensbensinpris/scripts/bygg.mjs). Ta inte bort raden: www- och pages.dev-omdirigeringarna nedan behövs fortfarande.
  ["dagensbensinpris.se", "dagensbensinpris"], ["jourapotek.se", "jourapotek"],
  ["dagensgodanyheter.se", "dagensgodanyheter"], ["namnsdagaridag.se", "namnsdag"],
  // brevladorna.se (2026-11-28): brevlådor och postombud i hela landet. Köpt hos one.com, namnservrar byts där (inte via Loopia).
  ["brevladorna.se", "brevladorna"],
  // Fem nya sajter 2026-12-09 (köpta hos one.com, namnservrar redan på Cloudflare). Byggda enligt publiceringsspärren.
  ["snödjupet.se", "vinter"], ["laddstationerna.se", "laddstationer"], ["tandläkarpriser.se", "tandlakare"],
  ["vindskydden.se", "friluft"], ["närmasteskyddsrum.se", "skyddsrum"],
].map(([namn, projekt]) => ({ namn, ascii: domainToASCII(namn), projekt }));

// DNS-uppslag via Cloudflares offentliga DNS-over-HTTPS (inga nycklar).
export async function dns(namn, typ) {
  const r = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(namn)}&type=${typ}`, { headers: { accept: "application/dns-json" } });
  const j = await r.json();
  return { status: j.Status, svar: (j.Answer ?? []).filter((a) => a.type === { A: 1, NS: 2, MX: 15, TXT: 16, DS: 43, AAAA: 28 }[typ]).map((a) => a.data) };
}

// Omdirigeringsdomäner → mål (301, sökvägen behålls).
// Bara åäö-varianterna ska vara omdirigeringar på sikt; övriga byggs ut till egna sajter och flyttas då till HUVUD.
export const OMDIR = {
  "forskolor.nu": "https://xn--frskolor-n4a.nu",
  "badstrander.se": "https://xn--badstrnder-v5a.se",
  "pollenlaget.se": "https://xn--pollenlget-w5a.se",
  "apotekinfo.se": "https://apoteken.nu",
  "klämdagar.se": "https://xn--rdadagar-n4a.nu/klamdagar/",
  "folkbibliotek.se": "https://biblioteken.nu",
  "gratisparkeringar.se": "https://parkeringar.nu/gratis-parkering/",
  "lovdagar.se": "https://xn--rdadagar-n4a.nu",
  "secondhandbutiker.se": "https://loppisar.nu",
  // Namnsdagssajten hette först namnsdagsidag.se och flyttade 2026-11-27 till namnsdagaridag.se (ägarens domän).
  // dagensnamnsdagar.se tillhör någon annan och får aldrig användas.
  "namnsdagsidag.se": "https://namnsdagaridag.se",
};
