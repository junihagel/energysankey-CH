/* =========================================================
   LANGUAGES
   To add a language (e.g. French): add it to LANGUAGES, add its
   terms to TEXTS, and create the pages in its folder (e.g. fr/).
   The language of a page is set by <html lang="...">.
   ========================================================= */
const LANGUAGES = [
  { code: "de", folder: "de/", name: "Deutsch", locale: "de-CH" },
  { code: "en", folder: "",    name: "English", locale: "en-GB" }
];

/* Terms by their English name in data.js / code.js.
   A missing term is shown in English. German terms follow the
   statistics of the Swiss Federal Office of Energy (BFE). */
const TEXTS = {
  de: {
    // Sankey nodes (also used for the line plots)
    "Oil": "Heizöl",
    "Natural Gas": "Erdgas",
    "Wood": "Holz",
    "Waste": "Abfälle",
    "Ambient": "Umweltwärme",
    "Solar Thermal": "Solarthermie",
    "Uranium": "Uran",
    "Hydro River": "Laufkraftwerke",
    "Hydro Dams": "Speicherkraftwerke",
    "Photovoltaic": "Photovoltaik",
    "Wind": "Wind",
    "Electr. Import": "Stromimport",
    "Gasoline": "Benzin",
    "Diesel": "Diesel",
    "Jet fuel": "Flugtreibstoffe",
    "Boilers": "Heizkessel",
    "KVA": "KVA",
    "CHP": "WKK",
    "Nuclear Plant": "Kernkraftwerke",
    "Electricity": "Elektrizität",
    "Heat Pumps": "Wärmepumpen",
    "Mobility": "Mobilität",
    "District Heat": "Fernwärme",
    "Heat": "Wärme",
    "Loss": "Verluste",
    "Space Heat": "Raumwärme",
    "Hot Water": "Warmwasser",
    "Ind Heat": "Prozesswärme",
    "Electr. Export": "Stromexport",
    "Households": "Haushalte",
    "Services": "Dienstleistungen",
    "Industry": "Industrie",
    "Road": "Strasse",
    "Rail": "Schiene",
    "Aviation": "Flugverkehr",

    // Groups of the line plots
    "Fuels → Boilers": "Brennstoffe → Heizkessel",
    "Ambient / Solar Thermal": "Umweltwärme / Solarthermie",
    "KVA & District Heat": "KVA & Fernwärme",
    "Electricity Generation": "Stromerzeugung",
    "Conversions": "Umwandlung",
    "Heat Outputs": "Wärmenutzung",
    "Electricity Usage": "Stromverbrauch",

    // Charts and buttons
    "Energy Flows of Switzerland in TWh/a – Year": "Energieflüsse der Schweiz in TWh/a – Jahr",
    "Import": "Import",
    "Export": "Export",
    "Year": "Jahr",
    "TWh/year": "TWh/Jahr",
    "Total up to this line": "Total bis zu dieser Linie",
    "Play": "Abspielen",
    "Pause": "Pause"
  }
};

const language = LANGUAGES.find(l => l.code === document.documentElement.lang)
  ?? LANGUAGES.find(l => l.code === "en");

function t(text) {
  return TEXTS[language.code]?.[text] ?? text;
}

// "Oil → Boilers" is put together from the translated node names
function linkLabel(link) {
  return TEXTS[language.code]
    ? `${t(link.source)} → ${t(link.target)}`
    : link.label;
}

/* Language switch: same page in the other languages, keeps the open tab and chart settings */
document.querySelectorAll(".lang-switch").forEach(nav => {
  const page = window.location.pathname.split("/").pop() || "index.html";
  const root = language.folder ? "../" : "";

  LANGUAGES.forEach(l => {
    const link = document.createElement("a");
    const target = root + l.folder + page;
    link.href = target;
    link.lang = l.code;
    link.hreflang = l.code;
    link.title = l.name;
    link.textContent = l.code.toUpperCase();
    if (l === language) link.setAttribute("aria-current", "true");

    ["pointerdown", "click"].forEach(type =>
      link.addEventListener(type, () => {
        const settings = typeof settingsQuery === "function" ? settingsQuery() : "";
        link.href = target + settings + window.location.hash;
      }));

    nav.append(link);
  });
});
