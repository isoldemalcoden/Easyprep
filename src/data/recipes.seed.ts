/**
 * Start-Rezepte aus der Rezeptliste (Zutaten, Zeiten, Portionen, Nährwerte, Haltbarkeit).
 * „~“ vor einer Zutat = Menge stand nicht im Original und wurde ergänzt.
 * Bei Spannen („2–3 Tage“) gilt der kleinere Wert. Pilz-Stroganoff fehlte in der Liste und ist neu geschrieben.
 */
import { parseIngredient } from '../domain/ingredients';
import type { Recipe, Season, Step } from '../domain/types';

/** Schritt: "Minuten[p]|Text" bzw. "Minuten[p]|Text|TM-Variante" (p = passiv) */
function step(s: string): Step {
  const [time, text, tm] = s.split('|');
  return { minutes: parseInt(time, 10), passive: time.endsWith('p'), text, ...(tm ? { tm } : {}) };
}

interface Extra { n?: [number, number, number, number]; s?: Season[]; l?: Recipe['labels'] }

function r(id: string, title: string, categoryId: string, servings: number, minutes: number,
  [fridgeDays, freezable, tip]: [number, boolean, string], extra: Extra, ingredients: string, steps: string[]): Recipe {
  const [kcal, protein, carbs, fat] = extra.n ?? [0, 0, 0, 0];
  return {
    id, title, categoryId, servings, minutes, storage: { fridgeDays, freezable, tip },
    ingredients: ingredients.split(';').map((line) => {
      const l = line.trim();
      return l.startsWith('~') ? { ...parseIngredient(l.slice(1)), estimated: true } : parseIngredient(l);
    }),
    steps: steps.map(step),
    seasons: extra.s ?? [],
    ...(extra.n ? { given: { kcal, protein, carbs, fat } } : {}),
    ...(extra.l ? { labels: extra.l } : {}),
    uploadedBy: 'EasyPrep', source: { type: 'seed', ref: 'Start-Rezept' }, status: 'seed',
    createdAt: '2026-12-31T00:00:00.000Z',
  };
}

export const SEED_RECIPES: Recipe[] = [
  r('nudel-lachs-auflauf', 'Nudel-Lachs-Auflauf', 'ofen', 4, 40, [2, false, 'Gut aufwärmbar, vollständig durcherhitzen.'], { n: [610, 36, 54, 26], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '360 g Nudeln; 400 g Lachsfilet; 250 ml Kochsahne; 150 g Frischkäse; 150 g geriebener Käse; 1 Zwiebel; 1 Zehe Knoblauch; 1 TL Zitronensaft; Salz; Pfeffer; Dill', [
    '10p|Ofen auf 180 °C Umluft vorheizen. {nudeln} bissfest garen.',
    '7|{lachsfilet} würfeln. {zwiebel} und {knoblauch} fein schneiden und andünsten.|{zwiebel} und {knoblauch} 3 Sek./Stufe 6 zerkleinern, 2 Min./120 °C/Stufe 1 dünsten. {lachsfilet} würfeln.',
    '3|{kochsahne}, {frischkäse}, {zitronensaft}, {dill}, Salz und Pfeffer unterrühren.|{kochsahne}, {frischkäse}, {zitronensaft}, {dill}, Salz und Pfeffer 10 Sek./Stufe 4 verrühren.',
    '4|Alles in die Auflaufform geben, mit {geriebener käse} bestreuen.',
    '23p|20–25 Min. überbacken, bis der Lachs durchgegart ist.',
  ]),
  r('spinat-kartoffel-lachs-auflauf', 'Spinat-Kartoffel-Lachs-Auflauf', 'ofen', 4, 45, [2, false, 'Vor dem Aufwärmen kurz abdecken.'], { n: [490, 34, 42, 19], s: ['Frühling', 'Herbst', 'Winter'], l: ['High Protein'] },
    '600 g Kartoffeln; 400 g Blattspinat; 400 g Lachsfilet; 200 ml Kochsahne; 100 g geriebener Käse; Muskat; Salz; Pfeffer', [
    '10|Ofen auf 180 °C vorheizen. {kartoffeln} in dünne Scheiben schneiden, {blattspinat} auftauen bzw. zusammenfallen lassen und ausdrücken.|{kartoffeln} in dünne Scheiben schneiden, optional im Varoma vorgaren. {blattspinat} ausdrücken.',
    '6|{lachsfilet} in Stücke schneiden und alles in die Form schichten.',
    '3|{kochsahne} mit {muskat}, Salz und Pfeffer würzen, darübergießen, {geriebener käse} aufstreuen.|{kochsahne}, {muskat}, Salz und Pfeffer 15 Sek./Stufe 3 verrühren, darübergießen, {geriebener käse} aufstreuen.',
    '33p|30–35 Min. backen, bis die Kartoffeln weich und der Lachs gar sind.',
  ]),
  r('nudelauflauf-schinken', 'Nudelauflauf mit Schinken', 'ofen', 4, 35, [3, false, 'Abgedeckt kühlen.'], { n: [580, 29, 62, 22], s: ['Herbst', 'Winter'] },
    '350 g Spiralnudeln; 200 g Kochschinken; 250 ml Sahne; 2 Eier; 120 g geriebener Käse; Salz; Pfeffer; Muskat', [
    '10p|Ofen auf 190 °C vorheizen. {spiralnudeln} kochen.',
    '4|{kochschinken} würfeln und mit den Nudeln in die Form geben.',
    '3|{sahne}, {eier}, {muskat}, Salz und Pfeffer verquirlen und unterheben, {geriebener käse} aufstreuen.|{sahne}, {eier}, {muskat}, Salz und Pfeffer 12 Sek./Stufe 4 mixen, unterheben, {geriebener käse} aufstreuen.',
    '20p|Goldbraun backen, bis die Eiermasse gestockt ist.',
  ]),
  r('kartoffelauflauf', 'Kartoffelauflauf', 'ofen', 4, 50, [2, false, 'Abgedeckt im Ofen aufwärmen.'], { n: [530, 18, 51, 27], s: ['Herbst', 'Winter'] },
    '800 g festkochende Kartoffeln; 200 ml Milch; 150 ml Sahne; 1 Zehe Knoblauch; 150 g geriebener Käse; ~1 EL Butter; Salz; Pfeffer; Muskat', [
    '10|Ofen auf 180 °C vorheizen. {festkochende kartoffeln} hauchdünn hobeln und in die mit {butter} gefettete Form schichten.',
    '4|{knoblauch} hacken, mit {milch}, {sahne}, {muskat}, Salz und Pfeffer verrühren.|{knoblauch} 3 Sek./Stufe 7. {milch}, {sahne}, {muskat}, Salz und Pfeffer 4 Min./90 °C/Stufe 2 erwärmen.',
    '2|Guss darübergießen, {geriebener käse} aufstreuen.',
    '40p|Backen, bis die Kartoffeln weich sind (Messerprobe).',
  ]),
  r('spaghetti-limone', 'Spaghetti al Limone', 'pasta', 3, 20, [1, false, 'Frisch am besten.'], { n: [560, 18, 68, 23], s: ['Frühling', 'Sommer'] },
    '~300 g Spaghetti; 1 Bio-Zitrone; 80 g Parmesan; 3 EL Olivenöl; 1 Zehe Knoblauch; ~1 Bund Petersilie; Pfeffer', [
    '10p|{spaghetti} al dente kochen, Nudelwasser aufheben.',
    '4|{bio-zitrone} heiß waschen, Schale abreiben, Saft auspressen. {parmesan} reiben, {petersilie} hacken.|{parmesan} 10 Sek./Stufe 10 reiben. {bio-zitrone} abreiben und auspressen, {petersilie} hacken.',
    '3|{knoblauch} in {olivenöl} kurz anschwitzen, Zitronenabrieb, Saft und etwas Nudelwasser zugeben.',
    '3|Pasta und Parmesan zugeben und cremig emulgieren, mit Petersilie und {pfeffer} servieren.',
  ]),
  r('spaghetti-garnelen', 'Spaghetti mit Garnelen', 'pasta', 3, 20, [1, false, 'Garnelen nicht übergaren.'], { n: [550, 32, 58, 20], s: ['Sommer'], l: ['High Protein'] },
    '~300 g Spaghetti; 300 g Garnelen; 3 Zehen Knoblauch; 4 EL Olivenöl; 1 Chilischote; ~1 Bund Petersilie; ~1 EL Zitronensaft; Salz', [
    '10p|{spaghetti} kochen, etwas Nudelwasser aufheben.',
    '4|{knoblauch} und {chilischote} fein schneiden, {petersilie} hacken.|{knoblauch} und {chilischote} 3 Sek./Stufe 7, mit {olivenöl} 2 Min./110 °C/Stufe 1.',
    '5|Knoblauch und Chili in {olivenöl} sanft anbraten, {garnelen} zugeben und kurz scharf braten, bis sie durchgegart sind.|{garnelen} in der Pfanne mit dem Knoblauchöl braten, bis sie durchgegart sind.',
    '2|Pasta mit Nudelwasser, Petersilie, {zitronensaft} und Salz einschwenken.',
  ]),
  r('fusilli-hummersauce', 'Fusilli mit Hummersauce und Flusskrebsen', 'pasta', 4, 30, [2, false, 'Rasch kühlen.'], { n: [640, 33, 64, 26], s: ['Winter'], l: ['High Protein'] },
    '350 g Fusilli; 200 g Flusskrebsfleisch; 200 ml Fischfond; 150 ml Sahne; 2 EL Tomatenmark; 1 Schalotte; 1 Zehe Knoblauch; ~50 ml Weißwein; ~1 Bund Dill', [
    '10p|{fusilli} kochen.',
    '5|{schalotte} und {knoblauch} glasig dünsten, {tomatenmark} kurz rösten.|{schalotte} und {knoblauch} 3 Sek./Stufe 6, 2 Min./120 °C/Stufe 1. {tomatenmark} zugeben.',
    '8|Mit {weißwein} und {fischfond} ablöschen, {sahne} zugeben und einkochen.|{weißwein}, {fischfond} und {sahne} 6 Min./100 °C/Stufe 2 einkochen.',
    '4|{flusskrebsfleisch} kurz erwärmen, mit Pasta und {dill} mischen.',
  ]),
  r('kritharaki-metaxa', 'Kritharaki-Nudeln mit Metaxa-Sauce', 'pasta', 4, 30, [3, false, 'Beim Aufwärmen etwas Wasser zugeben.'], { n: [620, 26, 66, 25], s: ['Herbst', 'Winter'] },
    '350 g Kritharaki; 300 g Hähnchenbrust; 400 g Passierte Tomaten; 150 ml Sahne; 4 EL Metaxa; 1 Zwiebel; 100 g Feta; ~300 ml Gemüsebrühe; ~1 EL Olivenöl; ~1 TL Oregano', [
    '8|{hähnchenbrust} würfeln, {zwiebel} schneiden. Zwiebel in {olivenöl} anbraten, Fleisch rundum durchbraten.|{zwiebel} 3 Sek./Stufe 6. {hähnchenbrust} separat in der Pfanne in {olivenöl} durchbraten.',
    '3|{kritharaki} kurz mitrösten, mit {metaxa} ablöschen (Pfanne dazu vom Herd nehmen).',
    '14p|{passierte tomaten}, {gemüsebrühe} und {oregano} zugeben und garen, gelegentlich rühren.|Zwiebel, {kritharaki}, {metaxa}, {passierte tomaten}, {gemüsebrühe} und {oregano} 14 Min./100 °C/Linkslauf/Stufe 1,5.',
    '3|{sahne} und Fleisch unterrühren, mit {feta} bestreuen.',
  ]),
  r('gnocchi-blech', 'Gnocchi-Blech mit Tahini-Dressing', 'ofen', 3, 30, [2, false, 'Dressing getrennt kühlen.'], { n: [570, 19, 63, 26], s: ['Sommer', 'Herbst'], l: ['High Protein'] },
    '500 g Gnocchi; 300 g Cherrytomaten; 1 Zucchini; 1 Rote Zwiebel; 2 EL Olivenöl; 2 EL Tahini; 2 EL Joghurt; ~1 EL Zitronensaft; ~2 EL Wasser; Salz', [
    '7|Ofen auf 200 °C vorheizen. {cherrytomaten}, {zucchini} und {zwiebel} mit {gnocchi} und {olivenöl} auf dem Blech mischen.',
    '23p|20–25 Min. rösten.',
    '3|{tahini}, {joghurt}, {zitronensaft}, {wasser} und Salz verrühren und darüberträufeln.|{tahini}, {joghurt}, {zitronensaft}, {wasser} und Salz 15 Sek./Stufe 4 verrühren und darüberträufeln.',
  ]),
  r('haehnchen-geschnetzeltes', 'Hähnchen-Geschnetzeltes mit Champignons', 'pfanne', 4, 30, [3, false, 'Ideal für Meal Prep.'], { n: [520, 44, 38, 20], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '500 g Hähnchenbrust; 350 g Champignons; 1 Zwiebel; 200 ml Kochsahne; 100 ml Hühnerbrühe; 1 TL Senf; ~1 Bund Petersilie; ~250 g Reis; ~1 EL Öl; Salz; Pfeffer', [
    '20p|{reis} garen.',
    '8|{hähnchenbrust} schnetzeln, in {öl} scharf und vollständig durchbraten, herausnehmen.',
    '5|{champignons} und {zwiebel} schneiden und anrösten.|{zwiebel} und {champignons} schneiden, 4 Min./120 °C/Linkslauf/Stufe 1.',
    '6|Mit {hühnerbrühe} ablöschen, {kochsahne} und {senf} einkochen, Fleisch nachziehen lassen. Mit {petersilie}, Salz und Pfeffer abschmecken.|{hühnerbrühe}, {kochsahne} und {senf} 5 Min./95 °C/Linkslauf/Stufe 1, Fleisch untermischen. Mit {petersilie}, Salz und Pfeffer abschmecken.',
  ]),
  r('chili-con-carne', 'Chili con Carne', 'pfanne', 4, 45, [3, true, 'Bis zu 3 Monate einfrierbar.'], { n: [510, 36, 40, 21], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '500 g Rinderhackfleisch; 1 Dose Kidneybohnen; 1 Dose Mais; 400 g gehackte Tomaten; 1 Zwiebel; 2 Zehen Knoblauch; ~200 ml Fleischbrühe; ~1 TL Kreuzkümmel; ~2 TL Paprikapulver; ~1 TL Chiliflocken; ~1 EL Öl', [
    '5|{zwiebel} und {knoblauch} fein schneiden.|{zwiebel} und {knoblauch} 3 Sek./Stufe 6.',
    '10|{rinderhackfleisch} in {öl} krümelig durchbraten, Zwiebel, Knoblauch, {kreuzkümmel}, {paprikapulver} und {chiliflocken} zugeben.',
    '15p|{gehackte tomaten} und {fleischbrühe} angießen und köcheln.|{gehackte tomaten}, {fleischbrühe} und Hack 10 Min./98 °C/Linkslauf/Stufe 1.',
    '10p|{kidneybohnen} und {mais} mitgaren.|{kidneybohnen} und {mais} zugeben, 10 Min./98 °C/Linkslauf/Stufe 1.',
  ]),
  r('gulasch-nudeln', 'Gulasch mit Nudeln', 'klassiker', 4, 75, [3, false, 'Schmeckt aufgewärmt oft noch besser.'], { n: [630, 40, 55, 25], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '600 g Rindergulasch; 3 Zwiebel; 2 EL Tomatenmark; 400 ml Fleischbrühe; ~2 EL Paprikapulver; ~1 TL Kümmel; 300 g Nudeln; ~2 EL Öl; Salz', [
    '5|{zwiebel} schneiden.|{zwiebel} 3 Sek./Stufe 6.',
    '10|{rindergulasch} in {öl} portionsweise scharf anbraten, Zwiebeln und {tomatenmark} mitrösten.',
    '60p|Mit {fleischbrühe}, {paprikapulver}, {kümmel} und Salz schmoren, bis das Fleisch zart ist (ggf. länger).|Mit {fleischbrühe}, {paprikapulver}, {kümmel} und Salz 45–60 Min./98 °C/Linkslauf/Stufe 1 schmoren, bis das Fleisch zart ist.',
    '10p|{nudeln} kochen und dazu servieren.',
  ]),
  r('putenstreifen-curryfrucht', 'Putenstreifen mit Curryfruchtsoße', 'pfanne', 4, 25, [3, false, 'Reis separat lagern.'], { n: [460, 39, 36, 16], s: ['Frühling', 'Sommer', 'Winter'], l: ['High Protein'] },
    '500 g Putenbruststreifen; 1 Dose Ananas aus der Dose; 1 Zwiebel; 200 ml Kokosmilch; 1,5 EL Currypulver; ~250 g Reis; ~1 EL Öl; Salz', [
    '20p|{reis} garen.',
    '8|{ananas aus der dose} abgießen, Saft auffangen. {putenbruststreifen} in {öl} vollständig durchbraten.',
    '7|{zwiebel} schneiden, mit {currypulver} mitrösten, Ananassaft und {kokosmilch} angießen, Ananas unterheben, salzen.|Pute separat braten. {zwiebel} 3 Sek./Stufe 5, mit {currypulver} 2 Min./120 °C/Stufe 1. Ananassaft, {kokosmilch} und Ananas 5 Min./95 °C/Linkslauf/Stufe 1.',
    '2|Pute in der Sauce mit dem Reis servieren.',
  ]),
  r('fleischpflanzerl-kartoffelsalat', 'Fleischpflanzerl mit Kartoffelsalat', 'klassiker', 4, 40, [2, false, 'Salat vor dem Servieren nachwürzen.'], { n: [620, 33, 48, 32], s: ['Frühling', 'Sommer'], l: ['High Protein'] },
    '500 g Hackfleisch; 1 Eier; ~1 EL Senf; ~1 Bund Petersilie; ~60 g Semmelbrösel; 800 g festkochende Kartoffeln; ~200 ml Gemüsebrühe; ~3 EL Essig; ~5 EL Öl; 1 Zwiebel; ~1 Bund Schnittlauch; Salz; Pfeffer', [
    '25p|{festkochende kartoffeln} kochen.|{festkochende kartoffeln} im Varoma garen.',
    '8|{zwiebel} würfeln, mit heißer {gemüsebrühe}, {essig}, {öl:0.5}, Salz und Pfeffer zum Dressing verrühren.|{zwiebel} 3 Sek./Stufe 5, {gemüsebrühe}, {essig}, {öl:0.5}, Salz und Pfeffer zugeben und 2 Min./90 °C/Stufe 2 erwärmen.',
    '8|Kartoffeln pellen, in Scheiben schneiden, mit Dressing und {schnittlauch} marinieren.',
    '8|{hackfleisch}, {eier}, {senf}, {petersilie}, {semmelbrösel}, Salz und Pfeffer verkneten und Pflanzerl formen.',
    '12|Im restlichen Öl goldbraun und vollständig durchbraten.',
  ]),
  r('cottage-pie', 'Cottage Pie', 'ofen', 4, 50, [3, true, 'Einfrierbar.'], { n: [590, 35, 47, 28], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '500 g Rinderhackfleisch; 1 Karotten; 1 Zwiebel; 150 g Erbsen; 2 EL Tomatenmark; 200 ml Fleischbrühe; 700 g Kartoffeln; ~30 g Butter; ~100 ml Milch; Muskat; ~1 EL Öl; Salz; Pfeffer', [
    '8|{kartoffeln} schälen und würfeln, {karotten} und {zwiebel} fein schneiden.',
    '20p|Kartoffeln weich kochen. Ofen auf 200 °C vorheizen.',
    '12|{rinderhackfleisch} in {öl} durchbraten, Karotte, Zwiebel, {tomatenmark}, {erbsen} und {fleischbrühe} zugeben, einkochen, salzen und pfeffern.|{rinderhackfleisch} in {öl} krümelig anbraten. Mit {karotten}, Zwiebel, {tomatenmark}, {erbsen} und {fleischbrühe} 12 Min./100 °C/Linkslauf/Stufe 1.',
    '5|Kartoffeln mit {butter}, {milch} und {muskat} zu Püree stampfen.|Kartoffeln mit {butter}, {milch} und {muskat} mit Rühraufsatz 20 Sek./Stufe 4.',
    '22p|Füllung in die Form geben, Püree darauf, ca. 20 Min. überbacken.',
  ]),
  r('cevapcici-reis', 'Ćevapčići mit Reis', 'klassiker', 4, 25, [3, false, 'Rasch kühlen.'], { n: [570, 34, 52, 24], s: ['Frühling', 'Sommer'], l: ['High Protein'] },
    '500 g Ćevapčići; 240 g Reis; ~150 g Ajvar; 1 Rote Zwiebel; ~200 g Joghurt; Salz', [
    '20p|{reis} garen.|{reis} im Gareinsatz bzw. Topf garen.',
    '12|{ćevapčići} rundherum braten, bis sie ganz durchgegart sind.',
    '4|{zwiebel} in Ringe schneiden, {joghurt} mit Salz zum Dip rühren.',
    '2|Mit Reis, {ajvar}, Zwiebelringen und Dip servieren.',
  ]),
  r('crunchwraps', 'Crunchwraps', 'klassiker', 4, 25, [2, false, 'Füllung vorbereiten, frisch falten.'], { n: [610, 31, 54, 29], s: ['Sommer'], l: ['High Protein'] },
    '4 Tortillas; 400 g Rinderhackfleisch; ~1 TL Paprikapulver; ~1 TL Kreuzkümmel; 4 Tostadas; ~100 g geriebener Käse; ~100 g Salat; ~2 Tomaten; ~100 g Schmand; ~1 EL Öl; Salz', [
    '10|{rinderhackfleisch} in {öl} mit {paprikapulver}, {kreuzkümmel} und Salz vollständig durchbraten.|{rinderhackfleisch}, {öl}, {paprikapulver}, {kreuzkümmel} und Salz 8 Min./100 °C/Linkslauf/Stufe 1. Prüfen, dass nichts mehr rosa ist.',
    '5|{salat} und {tomaten} klein schneiden.',
    '6|Mitte der {tortillas} mit Hack, {geriebener käse}, {tostadas}, Salat, Tomaten und {schmand} belegen und zur Mitte falten.',
    '8|In der Pfanne mit der Naht nach unten knusprig braten.',
  ]),
  r('butternutkuerbissuppe', 'Butternutkürbissuppe', 'suppen', 4, 35, [3, true, 'Einfrierbar.'], { n: [310, 7, 36, 15], s: ['Herbst', 'Winter'] },
    '800 g Butternutkürbis; 1 Zwiebel; 20 g Ingwer; 700 ml Gemüsebrühe; 100 ml Kokosmilch; 30 g Kürbiskerne; ~2 EL Kürbiskernöl; Salz; Pfeffer', [
    '10|{butternutkürbis} würfeln, {zwiebel} und {ingwer} schneiden.|{zwiebel} und {ingwer} 5 Sek./Stufe 5, {butternutkürbis} in Stücke schneiden.',
    '5|Kürbis, Zwiebel und Ingwer anrösten.',
    '18p|Mit {gemüsebrühe} weichkochen.|Alles mit {gemüsebrühe} 20 Min./100 °C/Stufe 1.',
    '3|Fein pürieren, {kokosmilch} einrühren, mit Salz und Pfeffer abschmecken, mit {kürbiskerne} und {kürbiskernöl} servieren.|{kokosmilch} zugeben, 30 Sek. schrittweise bis Stufe 8–9 pürieren (Messbecher aufgesetzt), abschmecken, mit {kürbiskerne} und {kürbiskernöl} servieren.',
  ]),
  r('maronen-rosmarin-suppe', 'Maronen-Rosmarin-Suppe', 'suppen', 4, 30, [3, false, 'Gekühlt aufbewahren.'], { n: [340, 8, 42, 15], s: ['Herbst', 'Winter'] },
    '300 g Maronen; 1 Zwiebel; ~100 g Kartoffeln; 750 ml Gemüsebrühe; ~1 TL Rosmarin; 100 ml Sahne; ~1 EL Öl; Salz; Pfeffer', [
    '6|{zwiebel} und {kartoffeln} würfeln.|{zwiebel} 3 Sek./Stufe 6, {kartoffeln} würfeln.',
    '5|Zwiebel und Kartoffel in {öl} anbraten, {maronen} und {rosmarin} kurz mitrösten.',
    '15p|Mit {gemüsebrühe} garen.|Mit {gemüsebrühe} 18 Min./100 °C/Stufe 1.',
    '4|Rosmarinzweig entfernen, pürieren, {sahne} einrühren, abschmecken.|Rosmarinzweig entfernen, schrittweise bis Stufe 8 pürieren, {sahne} einrühren, abschmecken.',
  ]),
  r('pfannkuchensuppe', 'Pfannkuchensuppe', 'suppen', 4, 25, [2, false, 'Brühe und Streifen getrennt aufbewahren.'], { n: [390, 14, 41, 18], s: ['Herbst', 'Winter'] },
    '1000 ml Gemüsebrühe; 120 g Mehl; 2 Eier; 250 ml Milch; 1 Prise Salz; ~1 EL Öl; ~1 Bund Schnittlauch', [
    '3|{mehl}, {eier}, {milch} und {salz} zu einem dünnen Teig verrühren.|{mehl}, {eier}, {milch} und {salz} 20 Sek./Stufe 5.',
    '12|In {öl} dünne Pfannkuchen backen und auskühlen lassen.',
    '7p|{gemüsebrühe} erhitzen.',
    '3|Pfannkuchen in Streifen schneiden, erst kurz vor dem Servieren in die Brühe geben, mit {schnittlauch} bestreuen.',
  ]),
  r('dense-bean-salad', 'Dense Bean Salad (nach twobirdsexploring)', 'salate', 4, 15, [4, false, 'Ideal für Meal Prep.'], { n: [430, 19, 52, 15], s: ['Frühling', 'Sommer'], l: ['High Protein'] },
    '1 Dose Kichererbsen; 1 Dose Cannellini; ~1 Gurke; ~1 Paprika; ~200 g Kirschtomaten; ~1 Bund Petersilie; ~4 EL Olivenöl; ~2 EL Essig; ~1 TL Senf; ~1 Zehe Knoblauch; Salz', [
    '4|{kichererbsen} und {cannellini} abspülen.',
    '8|{gurke}, {paprika}, {kirschtomaten} und {petersilie} fein schneiden.',
    '3|{olivenöl}, {essig}, {senf}, {knoblauch} und Salz verrühren und mit allem mischen.|{olivenöl}, {essig}, {senf}, {knoblauch} und Salz 10 Sek./Stufe 4 mixen und mit allem mischen.',
    '30p|Mindestens 30 Min. im Kühlschrank durchziehen lassen.',
  ]),
  r('linsen-couscous-salat', 'Roter Linsen-Couscous-Salat', 'salate', 4, 20, [3, false, 'Gekühlt aufbewahren.'], { n: [420, 17, 61, 11], s: ['Frühling', 'Sommer'] },
    '180 g Couscous; 120 g Rote Linsen; ~200 ml Gemüsebrühe; 1 Gurke; ~1 Bund Petersilie; ~2 EL Zitronensaft; ~3 EL Olivenöl; ~1 TL Kreuzkümmel; Salz', [
    '10p|{rote linsen} weichkochen, abgießen.|{rote linsen} im Gareinsatz bzw. Topf weich garen.',
    '8p|{couscous} mit heißer {gemüsebrühe} übergießen und quellen lassen.',
    '5|{gurke} und {petersilie} schneiden.',
    '4|Alles auflockern, mit {zitronensaft}, {olivenöl}, {kreuzkümmel} und Salz abschmecken.',
  ]),
  r('antioxidantien-salat', 'Antioxidantien-Salat', 'salate', 3, 15, [1, false, 'Avocado und Dressing frisch zugeben.'], { n: [320, 9, 28, 19], s: ['Winter'] },
    '~150 g Babyspinat; ~80 g Granatapfelkerne; ~125 g Blaubeeren; ~40 g Walnüsse; 1 Avocado; ~3 EL Olivenöl; ~1 EL Balsamico; ~1 EL Ahornsirup', [
    '8|{babyspinat} und {blaubeeren} waschen, {avocado} schneiden.',
    '3|{olivenöl}, {balsamico} und {ahornsirup} verrühren.|{olivenöl}, {balsamico} und {ahornsirup} 10 Sek./Stufe 4.',
    '4|Alles mit {granatapfelkerne} und {walnüsse} anrichten, Dressing erst vor dem Servieren unterheben.',
  ]),
  r('pesto-tortellini-salat', 'Pesto-Nudelsalat mit Tortellini', 'salate', 4, 20, [2, false, 'Vor dem Servieren temperieren.'], { n: [540, 18, 55, 27], s: ['Frühling', 'Sommer'] },
    '400 g Tortellini; 150 g Grünes Pesto; ~250 g Kirschtomaten; ~50 g Rucola; ~125 g Mozzarella-Kugeln; ~30 g Pinienkerne', [
    '8p|{tortellini} kochen und abschrecken.',
    '6|{kirschtomaten} halbieren.',
    '4|Mit {grünes pesto}, {mozzarella-kugeln}, {pinienkerne} und {rucola} vermengen.',
  ]),
  r('griechische-reispfanne', 'Griechische Reispfanne', 'pfanne', 4, 30, [2, false, 'Reis rasch abkühlen und kühl lagern.'], { n: [510, 17, 64, 20], s: ['Sommer'] },
    '240 g Reis; 1 Paprika; 1 Zucchini; ~2 EL Tomatenmark; ~2 Zehen Knoblauch; ~1 TL Oregano; ~500 ml Gemüsebrühe; 150 g Feta; ~50 g Oliven; ~1 EL Olivenöl', [
    '6|{paprika}, {zucchini} und {knoblauch} schneiden.',
    '5|Gemüse und {reis} in {olivenöl} kurz anrösten, {tomatenmark} und {oregano} zugeben.',
    '18p|Mit {gemüsebrühe} zugedeckt garziehen lassen.|Alles mit {gemüsebrühe} 18 Min./100 °C/Linkslauf/Stufe 1.',
    '3|{feta} und {oliven} unterheben.',
  ]),
  r('lachs-avocado-bowl', '10-Min.-Lachs-Avocado-Bowl', 'salate', 2, 10, [1, false, 'Frisch zubereiten.'], { n: [480, 29, 32, 26], s: ['Frühling', 'Sommer'] },
    '200 g Räucherlachs; 1 Avocado; ~120 g Reis; ~½ Gurke; ~100 g Edamame; ~2 EL Sojasauce; ~1 TL Sesam', [
    '3|Vorgegarten {reis} (Menge = Trockengewicht) und {edamame} erwärmen.',
    '5|{avocado} und {gurke} schneiden.',
    '2|Mit {räucherlachs} anrichten, mit {sojasauce} und {sesam} toppen.',
  ]),
  r('panierter-blumenkohl', 'Gerösteter panierter Blumenkohl mit Kräuterdip', 'ofen', 3, 35, [2, false, 'Im Ofen oder Airfryer wieder knusprig machen.'], { n: [410, 13, 39, 22], s: ['Frühling', 'Herbst'] },
    '1 Blumenkohl; ~50 g Mehl; 2 Eier; ~80 g Panko; ~1 TL Paprikapulver; ~3 EL Öl; ~250 g Joghurt; ~1 Bund Petersilie; ~1 EL Zitronensaft; ~1 Zehe Knoblauch; Salz; Pfeffer', [
    '7|Ofen auf 200 °C vorheizen. {blumenkohl} in Röschen teilen.',
    '8|Röschen erst in {mehl}, dann in verquirlten {eier}, dann in {panko} mit {paprikapulver} und Salz wenden.',
    '23p|Mit {öl} auf dem Blech 20–25 Min. goldbraun backen.',
    '5|{joghurt}, {petersilie}, {zitronensaft}, {knoblauch}, Salz und Pfeffer verrühren.|{joghurt}, {petersilie}, {zitronensaft}, {knoblauch}, Salz und Pfeffer 10 Sek./Stufe 4.',
  ]),
  r('ofengemuese-kraeuterquark', 'Ofengemüse mit Kräuterquark', 'ofen', 3, 35, [3, false, 'Quark getrennt kühlen.'], { n: [420, 22, 37, 20], s: ['Herbst', 'Winter'], l: ['High Protein'] },
    '~3 Karotten; ~1 Süßkartoffel; ~300 g Brokkoli; ~3 EL Olivenöl; 250 g Magerquark; ~3 EL Milch; ~1 Bund Schnittlauch; Salz; Pfeffer', [
    '8|Ofen auf 200 °C vorheizen. {karotten}, {süßkartoffel} und {brokkoli} schneiden.',
    '2|Mit {olivenöl}, Salz und Pfeffer mischen.',
    '28p|25–30 Min. backen.',
    '4|{magerquark}, {milch}, {schnittlauch}, Salz und Pfeffer verrühren.|{magerquark}, {milch}, {schnittlauch}, Salz und Pfeffer 10 Sek./Stufe 4.',
  ]),
  r('wurstsalat', 'Wurstsalat', 'salate', 3, 15, [2, false, 'Gut durchgezogen am besten.'], { n: [440, 22, 14, 33], s: ['Sommer'], l: ['10 Min.'] },
    '300 g Fleischwurst; 1 Rote Zwiebel; ~4 Essiggurken; ~3 EL Essig; ~3 EL Öl; ~1 TL Senf; ~3 EL Gemüsebrühe; ~1 Bund Schnittlauch; Pfeffer', [
    '8|{fleischwurst} und {essiggurken} in Streifen schneiden, {zwiebel} fein hobeln.',
    '3|{essig}, {öl}, {senf}, {gemüsebrühe} und {pfeffer} verrühren.|{essig}, {öl}, {senf}, {gemüsebrühe} und {pfeffer} 10 Sek./Stufe 4.',
    '2|Alles mischen, mit {schnittlauch} bestreuen und ziehen lassen.',
  ]),
  r('toast-hawaii', 'Toast Hawaii', 'klassiker', 2, 10, [1, false, 'Sofort essen.'], { n: [460, 24, 42, 21], s: ['Winter'] },
    '4 Scheiben Toastbrot; 4 Scheiben Kochschinken; 4 Scheiben Ananas aus der Dose; 4 Scheiben Toastkäse; Currypulver', [
    '3|{toastbrot} anrösten.',
    '3|Mit {kochschinken}, {ananas aus der dose} und {toastkäse} belegen, mit {currypulver} bestäuben.',
    '4p|Unter dem Grill überbacken, bis der Käse schmilzt.',
  ]),
  r('wuerstl-breze', 'Würstl mit Breze', 'klassiker', 2, 10, [1, false, 'Sofort essen.'], { n: [520, 21, 46, 28], s: ['Frühling', 'Sommer', 'Herbst', 'Winter'] },
    '4 Weißwürste; 2 Brezen; 2 EL süßer Senf; ~1 Bund Petersilie', [
    '10p|{weißwürste} in heißem, nicht kochendem Wasser 8–10 Min. ziehen lassen.|Wasser mit {weißwürste} 10 Min./80 °C/Linkslauf/Stufe 0,5 (Sanftrührstufe).',
    '5p|{brezen} kurz aufbacken.',
    '1|Mit {süßer senf} und {petersilie} servieren.',
  ]),
  r('flammkuchen', 'Flammkuchen', 'ofen', 2, 25, [1, false, 'Reste im Ofen aufbacken.'], { n: [530, 16, 52, 28], s: ['Herbst'] },
    '1 Pck Flammkuchenteig; 150 g Schmand; 1 Zwiebel; ~150 g Champignons; Pfeffer; Salz', [
    '6|Ofen auf 230 °C Ober-/Unterhitze vorheizen. {zwiebel} und {champignons} fein schneiden.',
    '5|{flammkuchenteig} ausrollen, mit {schmand} bestreichen, belegen und pfeffern (statt Pilzen geht auch Speck).',
    '11p|10–12 Min. knusprig backen.',
  ]),
  r('skyr-pizza-zungen', 'Skyr-Pizza-Zungen', 'ofen', 4, 20, [2, false, 'Aufbackbar.'], { n: [360, 26, 35, 12], s: ['Frühling', 'Sommer'], l: ['High Protein'] },
    '250 g Skyr; 200 g Mehl; 1 TL Backpulver; Salz; ~150 g Passierte Tomaten; ~1 TL Oregano; ~100 g fettarmer Reibekäse', [
    '3|Ofen auf 200 °C vorheizen. {skyr}, {mehl}, {backpulver} und Salz verkneten.|{skyr}, {mehl}, {backpulver} und Salz 1 Min./Teigstufe.',
    '5|Zungen formen, mit {passierte tomaten}, {oregano}, {fettarmer reibekäse} und Wunschbelag belegen.',
    '15p|Backen, bis der Teig durch ist.',
  ]),
  r('bircher-muesli', 'Bircher Müsli', 'fruehstueck', 3, 10, [3, false, 'Über Nacht quellen lassen.'], { n: [390, 14, 48, 15], s: ['Frühling', 'Sommer', 'Herbst'] },
    '160 g Haferflocken; 200 ml Milch; 150 g Joghurt; 1 Apfel; ~1 EL Zitronensaft; ~30 g Nüsse; ~½ TL Zimt', [
    '4|{apfel} reiben, mit {zitronensaft} mischen.|{apfel} mit {zitronensaft} 3 Sek./Stufe 5.',
    '4|{haferflocken}, {milch}, {joghurt}, {nüsse} und {zimt} unterheben.',
    '480p|Über Nacht im Kühlschrank quellen lassen.',
  ]),
  r('spekulatius-cheesecake-oats', 'Spekulatius-Cheesecake-Oats', 'fruehstueck', 2, 10, [3, false, 'Im Glas verschlossen kühlen.'], { n: [450, 22, 46, 19], s: ['Winter'] },
    '100 g Haferflocken; 150 g Skyr; 150 ml Milch; 1 TL Zimt; 3 Spekulatius', [
    '3|{haferflocken}, {milch} und {zimt} mischen.',
    '2|{skyr} darauf streichen.',
    '480p|Über Nacht im Kühlschrank ziehen lassen.',
    '1|Vor dem Essen mit {spekulatius} toppen.',
  ]),
  r('pilz-stroganoff', 'Pilz-Stroganoff', 'pfanne', 3, 30, [2, false, 'Zügig kühlen, gründlich erhitzen.'], { s: ['Herbst', 'Winter'] },
    '500 g Champignons; 300 g Nudeln; 1 Zwiebel; 150 g Schmand; 200 ml Gemüsebrühe; 1 EL Senf; 1 EL Tomatenmark; 2 TL Paprikapulver; 2 EL Öl; 1 Bund Petersilie; Salz; Pfeffer', [
    '10|{champignons} in Scheiben, {zwiebel} in Würfel schneiden.|{zwiebel} 5 Sek./Stufe 5, {champignons} von Hand schneiden.',
    '10p|{nudeln} in Salzwasser kochen.',
    '8|Pilze in {öl} kräftig anbraten, Zwiebel, {tomatenmark} und {paprikapulver} mitrösten.|{öl} zur Zwiebel, 3 Min./120 °C/Stufe 1. {champignons}, {tomatenmark} und {paprikapulver} zugeben, 6 Min./120 °C/Linkslauf/Stufe 1.',
    '7|{gemüsebrühe}, {senf} und {schmand} einrühren, kurz köcheln, mit {petersilie}, Salz und Pfeffer abschmecken.|{gemüsebrühe}, {senf} und {schmand} zugeben, 5 Min./95 °C/Linkslauf/Stufe 1.',
  ]),
];
