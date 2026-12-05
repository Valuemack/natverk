// ads.txt (IAB): anger vem som får sälja annonsplats på sajten. Skapas från SITE.adsense.
import { SITE } from "../site.js";

export function GET() {
  const rad = SITE.adsense
    ? `google.com, ${SITE.adsense.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`
    : "# Inga annonser ännu.\n";
  return new Response(rad, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
