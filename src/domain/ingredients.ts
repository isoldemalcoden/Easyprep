import type { Aisle, Ingredient, Unit } from './types';

export type Kind = 'plant' | 'animal' | 'meat' | 'fish';

export interface CatalogItem {
  key: string;
  name: string;
  aisle: Aisle;
  kind: Kind;
  /** je 100 g, grobe Richtwerte: [kcal, Eiweiß, Kohlenhydrate, Fett] */
  per100: [number, number, number, number];
  /** Gramm je Stück/Dose/Zehe/Scheibe/Bund/Packung */
  piece: number;
  aliases: string[];
}

// Zeilenformat: Anzeigename|Art|kcal,E,KH,F|Stückgewicht|Aliase(;)
// Art: p=pflanzlich, a=tierisch (vegetarisch), m=Fleisch, f=Fisch/Meeresfrüchte
const TABLE: Record<Aisle, string> = {
  'Obst & Gemüse': `
Schalotte|p|72,3,17,0|40|schalotten
Chilischote|p|40,2,9,0|10|chilischoten
Feldsalat|p|21,2,4,0|100|
Zwiebel|p|40,1,9,0|100|zwiebeln;rote zwiebel;rote zwiebeln
Knoblauch|p|149,6,33,0|4|knoblauchzehe;knoblauchzehen
Frühlingszwiebeln|p|32,2,7,0|20|frühlingszwiebel;lauchzwiebeln
Lauch|p|31,2,6,0|200|porree
Karotten|p|41,1,10,0|80|karotte;möhre;möhren
Sellerie|p|20,1,3,0|400|knollensellerie;staudensellerie
Kartoffeln|p|77,2,17,0|90|kartoffel;festkochende kartoffeln
Süßkartoffel|p|86,2,20,0|300|süßkartoffeln
Butternutkürbis|p|45,1,12,0|1000|butternut;kürbis
Paprika|p|31,1,6,0|150|paprikaschote;paprikaschoten;rote paprika
Zucchini|p|17,1,3,0|200|
Aubergine|p|25,1,6,0|300|
Brokkoli|p|34,3,7,0|300|
Blumenkohl|p|25,2,5,0|800|
Gurke|p|15,1,4,0|400|salatgurke;gurken
Tomaten|p|18,1,4,0|100|tomate;cherrytomaten;kirschtomaten
Spinat|p|23,3,4,0|100|babyspinat;blattspinat;tk-blattspinat
Rucola|p|25,3,4,1|100|
Salat|p|15,1,3,0|300|blattsalat;kopfsalat;eisbergsalat
Grünkohl|p|49,4,9,1|200|
Rotkohl|p|31,1,7,0|800|
Champignons|p|22,3,3,0|20|champignon;pilze;braune champignons
Kräuterseitlinge|p|35,3,6,0|50|
Avocado|p|160,2,9,15|150|avocados
Zitrone|p|29,1,9,0|100|zitronen;bio-zitrone
Limette|p|30,1,11,0|70|limetten
Apfel|p|52,0,14,0|150|äpfel
Banane|p|89,1,23,0|120|bananen
Beeren|p|50,1,12,0|100|heidelbeeren;blaubeeren;himbeeren;erdbeeren
Granatapfelkerne|p|83,2,19,1|100|
Rosinen|p|299,3,79,0|100|
Ananas|p|50,1,13,0|500|
Ingwer|p|80,2,18,1|20|
Petersilie|p|36,3,6,1|40|
Schnittlauch|p|30,3,4,1|30|
Basilikum|p|23,3,3,1|30|
Dill|p|43,3,7,1|30|
Koriander|p|23,2,4,1|30|
Minze|p|44,3,8,1|20|
Rosmarin|p|131,3,21,6|5|
Thymian|p|101,6,24,2|5|
`,
  'Fleisch & Wurst': `
Hackfleisch|m|250,18,0,20|500|gemischtes hackfleisch;hack
Rinderhackfleisch|m|220,19,0,15|500|rinderhack
Hähnchenbrust|m|110,23,0,2|180|hähnchenbrustfilet;hühnerbrust;hähnchen
Putenbrust|m|107,24,0,1|200|pute;putenschnitzel;putenfleisch;putenbruststreifen
Rindergulasch|m|150,21,0,7|500|gulaschfleisch;rindfleisch
Schinken|m|115,19,1,4|20|kochschinken;gekochter schinken;kochschinken (gewürfelt)
Speck|m|300,14,1,27|20|speckwürfel;bacon
Würstl|m|280,12,1,25|60|wiener;würstchen;weißwürste;weißwurst
Fleischwurst|m|290,11,1,27|40|lyoner;wurst;salami
`,
  Fisch: `
Lachsfilet|f|200,20,0,13|125|lachs
Räucherlachs|f|180,23,0,10|25|geräucherter lachs
Thunfisch|f|110,25,0,1|130|
Garnelen|f|90,20,1,1|15|riesengarnelen;shrimps;scampi
Flusskrebse|f|70,15,1,1|100|flusskrebsschwänze;flusskrebsfleisch;flusskrebsfleisch
Sardellen|f|130,20,0,5|4|anchovis
`,
  Kühlregal: `
Milch|a|64,3,5,4|1000|
Sahne|a|290,2,3,30|200|schlagsahne
Kochsahne|a|160,3,4,15|200|cremefine
Pflanzliche Kochcreme|p|130,1,5,12|200|hafercuisine;sojacuisine;pflanzensahne
Schmand|a|240,3,3,24|200|saure sahne
Crème fraîche|a|290,2,3,30|150|creme fraiche
Frischkäse|a|250,6,4,23|200|
Butter|a|740,1,1,82|250|
Eier|a|145,13,1,10|55|ei;eigelb
Skyr|a|65,11,4,0|450|
Joghurt|a|65,4,5,3|150|naturjoghurt
Griechischer Joghurt|a|120,6,4,9|150|
Magerquark|a|68,12,4,0|250|quark
Mozzarella|a|250,18,2,19|125|mozzarella-kugeln
Reibekäse|a|350,25,1,28|200|geriebener käse;gouda;emmentaler;fettarmer reibekäse
Parmesan|a|400,33,0,30|100|parmigiano
Feta|a|265,16,1,22|150|schafskäse;hirtenkäse
Käsescheiben|a|340,24,0,27|25|scheibenkäse;käse;toastkäse;scheiben toastkäse
Flammkuchenteig|p|290,8,48,7|260|
Pizzateig|p|260,7,45,5|400|
Tortillas|p|310,8,50,8|65|tortilla;tortilla-wraps;wraps
Gnocchi|p|160,4,33,0|500|kühlregal-gnocchi
Tortellini|a|300,12,45,8|250|kühlregal-tortellini
Pfannkuchen|a|200,7,25,8|70|flädle;frittaten
Kartoffelsalat|p|140,2,15,8|400|
`,
  Tiefkühl: `
Erbsen|p|80,5,14,0|450|tk-erbsen
Edamame|p|120,11,9,5|100|
`,
  'Brot & Backwaren': `
Brezen|p|290,9,55,3|90|breze;brezel;brezeln
Toastbrot|p|260,8,47,4|25|toast
Baguette|p|270,9,55,1|250|brot;ciabatta
Semmelbrösel|p|360,12,70,3|100|paniermehl;panko
Semmel|p|270,9,54,2|60|brötchen
`,
  Trockenwaren: `
Nudeln|p|355,12,72,2|500|pasta;penne;rigatoni;makkaroni;spiralnudeln
Spaghetti|p|355,12,72,2|500|
Fusilli|p|355,12,72,2|500|
Kritharaki|p|355,12,72,2|500|reisnudeln
Reis|p|350,7,78,1|125|basmatireis;jasminreis;langkornreis
Couscous|p|360,12,72,2|250|
Rote Linsen|p|345,24,50,2|250|
Haferflocken|p|370,13,59,7|500|
Chiasamen|p|486,17,42,31|100|
Leinsamen|p|530,18,29,42|100|
Mehl|p|345,10,72,1|1000|
Speisestärke|p|350,0,86,0|100|stärke
Zucker|p|400,0,100,0|100|
Backpulver|p|100,0,25,0|16|
Walnüsse|p|654,15,14,65|100|
Mandeln|p|580,21,22,50|100|
Sonnenblumenkerne|p|580,21,20,50|100|
Kürbiskerne|p|560,30,11,49|100|
Pinienkerne|p|670,14,13,68|50|
Maronen|p|200,3,40,2|200|esskastanien;gekochte maronen
Spekulatius|a|480,6,68,20|10|
Vanillezucker|p|400,0,98,0|8|
`,
  'Konserven & Gläser': `
Stückige Tomaten|p|25,1,4,0|400|gehackte tomaten;dosentomaten
Passierte Tomaten|p|30,1,5,0|500|passata
Kidneybohnen|p|110,8,17,1|250|
Weiße Bohnen|p|100,7,15,1|250|cannellini
Schwarze Bohnen|p|110,8,17,1|250|
Kichererbsen|p|130,7,19,3|250|
Mais|p|90,3,17,1|285|
Oliven|p|150,1,4,15|100|schwarze oliven
Getrocknete Tomaten|p|210,5,23,10|150|
Essiggurken|p|20,1,3,0|40|gewürzgurken
Sauerkraut|p|20,1,4,0|500|
Kokosmilch|p|200,2,3,21|400|
Ananas aus der Dose|p|65,0,16,0|340|
`,
  'Gewürze, Öle & Saucen': `
Salz|p|0,0,0,0|1|
Pfeffer|p|250,10,60,3|1|
Paprikapulver|p|280,14,54,13|1|
Currypulver|p|325,14,56,14|1|curry
Kreuzkümmel|p|375,18,44,22|1|cumin
Zimt|p|250,4,80,1|1|
Muskat|p|525,6,49,36|1|muskatnuss
Chiliflocken|p|280,12,57,17|1|chili;chilipulver
Oregano|p|265,9,69,4|1|
Majoran|p|270,13,61,7|1|
Italienische Kräuter|p|260,10,60,6|1|kräuter der provence
Lorbeerblatt|p|0,0,0,0|1|lorbeerblätter
Kümmel|p|333,20,50,15|1|
Olivenöl|p|884,0,0,100|100|
Öl|p|884,0,0,100|100|rapsöl;sonnenblumenöl;sesamöl
Essig|p|20,0,1,0|100|weißweinessig;apfelessig
Balsamico|p|90,0,17,0|100|balsamicoessig
Senf|p|90,6,6,5|100|mittelscharfer senf;süßer senf;dijonsenf
Tomatenmark|p|80,4,13,0|200|
Sojasauce|p|60,8,6,0|100|sojasoße
Honig|a|305,0,82,0|100|
Ahornsirup|p|260,0,67,0|100|
Gemüsebrühe|p|5,0,1,0|500|
Fleischbrühe|m|8,1,0,0|500|rinderbrühe
Hühnerbrühe|m|8,1,0,0|500|
Fischfond|f|10,2,0,0|400|
Grünes Pesto|a|450,5,6,45|190|pesto;basilikumpesto
Ketchup|p|110,1,25,0|100|
Mayonnaise|a|680,1,2,75|100|mayo
Worcestershiresauce|f|80,0,19,0|100|worcestersauce
Metaxa|p|230,0,1,0|20|
Weißwein|p|80,0,3,0|200|
Rotwein|p|85,0,3,0|200|
Hummerpaste|f|200,10,10,13|40|hummerbutter
Sriracha|p|100,2,20,1|100|
`,
  Getränke: '',
  Drogerie: '',
  Sonstiges: `
Wasser|p|0,0,0,0|100|
Pangasius|f|90,15,0,3|125|
Seelachs|f|80,18,0,1|125|seelachsfilet
Schlemmerfilet|f|170,13,8,10|380|schlemmerfilet spargel
Halloumi|a|320,22,2,25|225|
Spargel|p|20,2,2,0|500|weißer oder grüner spargel
Wirsing|p|27,3,2,0|800|
Schupfnudeln|a|170,4,34,1|400|
Spätzle|a|200,7,35,3|400|eierspätzle;frische eierspätzle
Fettuccine|p|355,12,72,2|500|linguini;frische linguini;frische paccheri;udon-nudeln;chilinudeln
Sojasoße|p|60,8,6,0|100|
Austernpilze|p|33,3,4,0|30|buchenpilze;champignon-buchenpilze
Kohlrabi|p|27,2,4,0|350|
Radieschen|p|16,1,3,0|10|
Gelatine|m|340,85,0,0|2|
Chorizo|m|450,24,2,38|100|
Sojasahne|p|180,3,2,17|250|
Zitronensaft|p|22,0,7,0|40|
Tahini|p|595,17,21,54|100|tahin
Ajvar|p|90,2,10,5|300|
Sesam|p|570,18,23,50|50|
Kürbiskernöl|p|884,0,0,100|100|
Nüsse|p|620,15,14,56|100|
Tortilla-Chips|p|490,7,62,23|125|tostadas
Ćevapčići|m|250,17,2,19|30|cevapcici
`,
};

const KIND: Record<string, Kind> = { p: 'plant', a: 'animal', m: 'meat', f: 'fish' };

export const slug = (s: string) =>
  s.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const CATALOG: CatalogItem[] = Object.entries(TABLE).flatMap(([aisle, block]) =>
  block.trim().split('\n').filter(Boolean).map((line) => {
    const [name, kind, nums, piece, aliases] = line.split('|');
    return {
      key: slug(name), name, aisle: aisle as Aisle, kind: KIND[kind],
      per100: nums.split(',').map(Number) as CatalogItem['per100'],
      piece: Number(piece), aliases: aliases ? aliases.split(';') : [],
    };
  }),
);

const BY_ALIAS = new Map<string, CatalogItem>();
for (const item of CATALOG) for (const a of [item.name, item.key, ...item.aliases]) BY_ALIAS.set(slug(a), item);

const FILLER = /\b(frische[rsn]?|frisch|große[rsn]?|kleine[rsn]?|mittelgroße[rsn]?|reife[rsn]?|gehackte[rsn]? (?=petersilie|kräuter)|bio)\b/gi;

/**
 * Bewusst nur exakte Treffer (nach Entfernen von Füllwörtern). Unscharfes Matching würde
 * z. B. „Hafermilch“ als Milch oder „Hähnchenfond“ als pflanzlich einstufen.
 */
export function lookup(name: string): CatalogItem | undefined {
  const base = name.replace(/\(.*?\)/g, ' ').split(',')[0].trim();
  return BY_ALIAS.get(slug(base)) ?? BY_ALIAS.get(slug(base.replace(FILLER, ' ')));
}

const byKey = new Map(CATALOG.map((c) => [c.key, c]));
export const catalogItem = (key: string) => byKey.get(key);

const UNIT_ALIASES: Record<string, Unit> = {
  g: 'g', gr: 'g', gramm: 'g', kg: 'kg', ml: 'ml', l: 'l', liter: 'l',
  el: 'EL', esslöffel: 'EL', tl: 'TL', teelöffel: 'TL',
  stk: 'Stk', stück: 'Stk', x: 'Stk', dose: 'Dose', dosen: 'Dose', bund: 'Bund',
  zehe: 'Zehe', zehen: 'Zehe', prise: 'Prise', prisen: 'Prise',
  scheibe: 'Scheibe', scheiben: 'Scheibe', pck: 'Pck', päckchen: 'Pck', packung: 'Pck', becher: 'Pck',
};
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

function parseNumber(s: string): number | null {
  const range = s.split(/\s*[-–]\s*/);
  if (range.length === 2) return parseNumber(range[1]);
  const m = s.match(/^(\d+(?:[.,]\d+)?)?\s*([½¼¾⅓⅔])?$/);
  if (m && (m[1] || m[2])) return (m[1] ? Number(m[1].replace(',', '.')) : 0) + (m[2] ? FRACTIONS[m[2]] : 0);
  const f = s.match(/^(\d+)\/(\d+)$/);
  return f && Number(f[2]) ? Number(f[1]) / Number(f[2]) : null;
}

/** „400 g Lachsfilet“, „½ TL Zimt“, „2 Eier“, „Salz“ */
export function parseIngredient(line: string): Ingredient {
  let rest = line.replace(/^[\s•*\-–·]+/, '').replace(/^(ca\.|etwa)\s+/i, '').trim();
  let amount: number | null = null;
  let unit: Unit = '';
  const num = rest.match(/^((?:\d+\/\d+)|(?:\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔]?(?:\s*[-–]\s*\d+(?:[.,]\d+)?)?)|[½¼¾⅓⅔])\s*/);
  if (num) {
    amount = parseNumber(num[1].trim());
    rest = rest.slice(num[0].length);
  }
  const u = rest.match(/^([A-Za-zÄÖÜäöüß]+)\.?(?=\s|$)/);
  if (u && UNIT_ALIASES[u[1].toLowerCase()] && rest.length > u[0].length) {
    unit = UNIT_ALIASES[u[1].toLowerCase()];
    rest = rest.slice(u[0].length).trim();
  }
  if (amount !== null && !unit) unit = 'Stk';
  if (amount === null && unit) amount = 1;
  const item = lookup(rest);
  return { key: item?.key ?? slug(rest), name: rest, amount, unit };
}

/** Gramm-Schätzung für Nährwerte */
export function grams(i: Ingredient): number {
  const item = catalogItem(i.key);
  if (i.amount === null) return 0;
  const factor: Partial<Record<Unit, number>> = { g: 1, ml: 1, kg: 1000, l: 1000, EL: 12, TL: 4, Prise: 0.4 };
  return i.amount * (factor[i.unit] ?? item?.piece ?? 0);
}
