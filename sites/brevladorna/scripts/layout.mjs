// Sajtens HTML-skal: <head> med SEO, sidhuvud, innehåll och sidfot. Används av scripts/bygg.mjs för alla sidor.
const SITE = "https://brevladorna.se";
const MAN = ["januari", "februari", "mars", "april", "maj", "juni", "juli", "augusti", "september", "oktober", "november", "december"];
const datumSv = (iso) => { const [a, m, d] = iso.split("-").map(Number); return `${d} ${MAN[m - 1]} ${a}`; };
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Fångar tryck på knappar i öar innan React har monterat dem (spelas upp av src/klient.tsx).
const TIDIGA_TRYCK = `(function(){var w=window;if(w.__blTidig)return;w.__blTidig=1;
function a(){w.__paAktiv=1}["scroll","pointerdown","keydown","touchstart"].forEach(function(h){addEventListener(h,a,{passive:true,capture:true})});
document.addEventListener("click",function(e){var t=e.target,b=t&&t.closest&&t.closest("[data-o] button");if(!b)return;var o=b.closest("[data-o]");
if(!o||o.hasAttribute("data-monterad"))return;o.setAttribute("data-vantar",String([].indexOf.call(o.querySelectorAll("button"),b)));},true);})();`;

// Logga: en brevlådelucka i en kartnål. Egen symbol, inte PostNords.
export const LOGGA = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2c-6.1 0-11 4.8-11 10.8C5 20.6 16 30 16 30s11-9.4 11-17.2C27 6.8 22.1 2 16 2z" fill="#f2c230"/><rect x="9.5" y="8" width="13" height="10" rx="2" fill="#1f3b4d"/><rect x="11.5" y="11" width="9" height="2" rx="1" fill="#f2c230"/></svg>`;

const MENY = [
  ["/", "Brevlådor"],
  ["/#hitta", "Nära mig"],
  ["/tomningstider", "Tömningstider"],
  ["/postombud", "Postombud"],
  ["/#guider", "Guider"],
  ["/om", "Om sajten"],
];

export function sida({ path, title, description, ld = [], html, css, js, lastmod }) {
  const canonical = SITE + path;
  const ldTaggar = ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n    ");
  return `<!doctype html>
<html lang="sv">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}">
    <link rel="canonical" href="${canonical}">
    <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large">
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="Brevlådorna">
    <meta property="og:locale" content="sv_SE">
    <meta property="og:title" content="${esc(title)}">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:url" content="${canonical}">
    <meta name="twitter:card" content="summary">
    <meta name="theme-color" content="#1f3b4d">
    <link rel="icon" href="/favicon.svg" type="image/svg+xml">
    ${css.map((c) => `<link rel="stylesheet" href="${c}">`).join("")}
    <script>${TIDIGA_TRYCK}</script>
    ${ldTaggar}
  </head>
  <body>
    <a class="bl-hoppa" href="#innehall">Till innehållet</a>
    <header class="bl-topp">
      <div class="bl-datumrad"><div class="bl-ram flex flex-wrap justify-between gap-x-4 py-1"><span>Brevlådor, tömningstider och postombud i hela Sverige</span>${lastmod ? `<span>Dataläge ${datumSv(lastmod)}</span>` : ""}</div></div>
      <div class="bl-ram flex flex-wrap items-center justify-between gap-x-6 gap-y-1 py-3">
        <a class="bl-logga" href="/">${LOGGA}<span>Brevlådorna<small>Christofer från brevladorna.se</small></span></a>
        <nav class="bl-meny" aria-label="Huvudmeny">${MENY.map(([h, n]) => `<a href="${h}"${h === path ? ' aria-current="page"' : ""}>${n}</a>`).join("")}</nav>
      </div>
      <div class="bl-band" aria-hidden="true"></div>
    </header>
    <main id="innehall" class="bl-ram pt-6 pb-4">
${html}
    </main>
    <footer class="bl-fot">
      <div class="bl-ram bl-smal grid gap-3 py-8">
        <p><strong class="text-foreground">Brevlådorna</strong> är en fristående karta över brevlådor och postombud i Sverige. Vi är inte PostNord, något annat postbolag eller en myndighet.</p>
        <p>Brevlådor och tömningstider enligt PostNords brevlådelista. Postombud och bakgrundskarta © <a href="https://www.openstreetmap.org/copyright" rel="noopener">OpenStreetMap-bidragsgivare</a> (ODbL), kartbild från <a href="https://openfreemap.org" rel="noopener">OpenFreeMap</a>.${lastmod ? ` Senast byggd med data från <time datetime="${lastmod}">${lastmod}</time>.` : ""}</p>
        <p><a href="/om">Om sajten, källor och rättelser</a></p>
      </div>
    </footer>
    ${js.map((j) => `<script type="module" src="${j}"></script>`).join("")}
  </body>
</html>
`;
}
