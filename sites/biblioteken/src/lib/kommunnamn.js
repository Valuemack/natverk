// Kommunens officiella benämning: "Järfälla kommun", "Bjurholms kommun", "Falu kommun", "Region Gotland",
// "Stockholms stad". Namn som slutar på vokal får inget genitiv-s, namn på s/x/z inte heller.
const SARSKILDA = { Gotland: "Region Gotland", Falun: "Falu kommun", Stockholm: "Stockholms stad", "Göteborg": "Göteborgs stad", "Malmö": "Malmö stad", Kalmar: "Kalmar kommun", Orust: "Orust kommun" };
export const kommunBenamning = (namn) =>
  SARSKILDA[namn] ?? (/[aeiouyåäö]$/i.test(namn) || /[sxz]$/i.test(namn) ? `${namn} kommun` : `${namn}s kommun`);
