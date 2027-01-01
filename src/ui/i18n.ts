/**
 * Übersetzt die Oberfläche beim Rendern: Deutsche Texte sind der Schlüssel, Unbekanntes bleibt
 * unverändert. Rezeptinhalte werden hier nicht übersetzt.
 */
import { options, type VNode } from 'preact';

export type Lang = 'de' | 'en' | 'es';
export const LANGS: [Lang, string][] = [['de', 'Deutsch'], ['en', 'English'], ['es', 'Español']];

const TABLE = `
Menü Auswahl|Recipes|Recetas
Einkaufsliste|Shopping list|Lista de compra
Wochenplan|Week plan|Plan semanal
Ablaufplan|Cooking plan|Plan de cocina
Hauptnavigation|Main navigation|Navegación principal
Lädt …|Loading …|Cargando …
Farbschema wählen|Choose colour theme|Elegir tema de color
Farbschema|Colour theme|Tema de color
Pastell|Pastel|Pastel
Weihnachten|Christmas|Navidad
Herbst|Autumn|Otoño
Frühling|Spring|Primavera
Sommer|Summer|Verano
Winter|Winter|Invierno
Saison|Season|Temporada
Profil und Einstellungen|Profile and settings|Perfil y ajustes
Schließen|Close|Cerrar
Rezept suchen|Search recipes|Buscar recetas
Import|Import|Importar
Was habe ich noch zu Hause? z. B. Lachs, Spinat|What do I have at home? e.g. Lachs, Spinat|¿Qué tengo en casa? p. ej. Lachs, Spinat
Vorrat-Suche|Pantry search|Buscar en la despensa
Fisch|Fish|Pescado
10 Min.|10 min|10 min
High Protein|High protein|Alto en proteína
Vegan|Vegan|Vegano
Vegetarisch|Vegetarian|Vegetariano
Saisonal|Seasonal|De temporada
Favoriten|Favourites|Favoritos
Aus Favoriten entfernen|Remove from favourites|Quitar de favoritos
Zu Favoriten|Add to favourites|Añadir a favoritos
Hochgeladen von|Uploaded by|Subido por
Rezepte von allen|Recipes from everyone|Recetas de todos
Von|By|De
von|by|de
Pasta|Pasta|Pasta
Aus dem Ofen|From the oven|Al horno
Pfanne & Topf|Pan & pot|Sartén y olla
Klassiker|Classics|Clásicos
Suppen|Soups|Sopas
Salate & Bowls|Salads & bowls|Ensaladas y bowls
Frühstück|Breakfast|Desayuno
Süßes & Snacks|Sweets & snacks|Dulces y snacks
Ohne Kategorie|No category|Sin categoría
Kochzeit bis|Cooking time up to|Tiempo de cocción hasta
beliebig|any|sin límite
Min.|min|min
Person|person|persona
Personen|people|personas
Personen verringern|Fewer people|Menos personas
Personen erhöhen|More people|Más personas
Portionen verringern|Fewer servings|Menos raciones
Portionen erhöhen|More servings|Más raciones
Standard-Portionen verringern|Fewer servings|Menos raciones
Standard-Portionen erhöhen|More servings|Más raciones
Personen|people|personas
Rezepte|recipes|recetas
g Eiweiß|g protein|g de proteína
von 5|of 5|de 5
Es fehlt:|Missing:|Falta:
Alles da (ohne Grundzutaten)|Everything available (excluding basics)|Todo disponible (sin básicos)
Start-Rezept|Starter recipe|Receta incluida
geprüft|reviewed|revisada
Min. · hochgeladen von|min · uploaded by|min · subido por
Quelle:|Source:|Fuente:
Prüfen und bearbeiten|Review and edit|Revisar y editar
Nährwerte pro Portion (|Nutrition per serving (|Valores por ración (
laut Rezept|per recipe|según la receta
geschätzt|estimated|estimado
Eiweiß|Protein|Proteína
Kohlenhydr.|Carbs|Hidratos
Fett|Fat|Grasas
Unvollständig: nur|Incomplete: only|Incompleto: solo
% der Zutaten bekannt.|% of ingredients known.|% de ingredientes conocidos.
Zutaten|Ingredients|Ingredientes
Portionen|servings|raciones
* Menge stand nicht im Original und wurde ergänzt.|* Amount was not in the original and has been added.|* La cantidad no estaba en el original y se ha añadido.
Zur Einkaufsliste|Add to shopping list|Añadir a la lista
Zur Einkaufsliste hinzugefügt|Added to shopping list|Añadido a la lista
In den Wochenplan|Add to week plan|Añadir al plan
Mo|Mon|Lu
Di|Tue|Ma
Mi|Wed|Mi
Do|Thu|Ju
Fr|Fri|Vi
Sa|Sat|Sá
So|Sun|Do
Vorkochen: einmal am ersten Tag für alle gewählten Tage|Meal prep: cook once on the first day for all selected days|Cocinar una vez el primer día para todos los días elegidos
Einplanen|Plan it|Planificar
Im Wochenplan eingetragen|Added to week plan|Añadido al plan
Lagerung:|Storage:|Conservación:
Kühlschrank ca.|Fridge approx.|Nevera aprox.
Tage|days|días
, einfrierbar|, freezable|, se puede congelar
Bewertung|Rating|Valoración
Sterne|stars|estrellas
Kommentare|Comments|Comentarios
Kommentar schreiben|Write a comment|Escribe un comentario
Kommentar|Comment|Comentario
Senden|Send|Enviar
Rezept bearbeiten|Edit recipe|Editar receta
Rezepttext einfügen (optional)|Paste recipe text (optional)|Pegar texto de la receta (opcional)
Text auswerten|Analyse text|Analizar texto
Titel|Title|Título
Kategorie|Category|Categoría
Kochzeit (Min.)|Cooking time (min)|Tiempo (min)
Haltbarkeit im Kühlschrank (Tage)|Fridge life (days)|Duración en nevera (días)
Zutaten (eine pro Zeile)|Ingredients (one per line)|Ingredientes (uno por línea)
Schritte (einer pro Zeile)|Steps (one per line)|Pasos (uno por línea)
Uploader|Uploader|Autor
Quelle|Source|Fuente
Speichern|Save|Guardar
Rezepte importieren|Import recipes|Importar recetas
Fotos oder Screenshots auswählen oder hierher ziehen|Choose or drop photos or screenshots|Elige o arrastra fotos o capturas
Bild(er):|image(s):|imagen(es):
Rezept-Links (mehrere möglich)|Recipe links (several allowed)|Enlaces de recetas (varios)
Wird geprüft …|Checking …|Comprobando …
importieren|import|importar
Selbst hinzufügen|Add your own|Añadir por tu cuenta
z. B. Shampoo oder 6 Flaschen Wasser|e.g. shampoo or 6 bottles of water|p. ej. champú o 6 botellas de agua
Artikel|Item|Artículo
Abteilung|Section|Sección
Abteilung: automatisch|Section: automatic|Sección: automática
Hinzufügen|Add|Añadir
Noch leer. Plane Rezepte ein, füge sie im Rezept hinzu oder trage oben selbst etwas ein.|Still empty. Plan recipes, add them from a recipe or type items above.|Aún vacía. Planifica recetas, añádelas desde una receta o escribe arriba.
Aus Wochenplan (|From week plan (|Del plan semanal (
) und einzeln hinzugefügten Rezepten (|) and individually added recipes (|) y recetas añadidas (
Obst & Gemüse|Fruit & vegetables|Fruta y verdura
Brot & Backwaren|Bread & bakery|Pan y bollería
Fleisch & Wurst|Meat & sausages|Carne y embutidos
Kühlregal|Chilled|Refrigerados
Tiefkühl|Frozen|Congelados
Trockenwaren|Dry goods|Secos
Konserven & Gläser|Cans & jars|Conservas
Gewürze, Öle & Saucen|Spices, oils & sauces|Especias, aceites y salsas
Getränke|Drinks|Bebidas
Drogerie|Toiletries & household|Droguería
Sonstiges|Other|Otros
Teilen und Trello-Export|Share and Trello export|Compartir y exportar a Trello
Exportiert werden die noch nicht abgehakten Artikel.|Only unchecked items are exported.|Solo se exportan los artículos sin marcar.
Teilen|Share|Compartir
Checkliste kopieren|Copy checklist|Copiar lista
Geteilt oder kopiert|Shared or copied|Compartido o copiado
Kopiert. In Trello in eine Checkliste einfügen.|Copied. Paste into a Trello checklist.|Copiado. Pégalo en una checklist de Trello.
Markdown exportiert|Markdown exported|Markdown exportado
CSV exportiert|CSV exported|CSV exportado
Das hat nicht geklappt.|That did not work.|No ha funcionado.
Einzelne Rezepte und Häkchen zurücksetzen|Reset added recipes and ticks|Restablecer recetas y marcas
Nichts geplant|Nothing planned|Nada planificado
Pers.|ppl|pers.
Woche leeren|Clear week|Vaciar semana
Haushalt teilen|Share household|Compartir hogar
Mitglieder:|Members:|Miembros:
Prototyp ohne Server: Einladungen gelten nur auf diesem Gerät. Wochenpläne anderer Geräte werden noch nicht synchronisiert.|Prototype without a server: invitations only work on this device. Plans from other devices are not synced yet.|Prototipo sin servidor: las invitaciones solo valen en este dispositivo. Aún no se sincronizan otros dispositivos.
Einladung erstellen (7 Tage)|Create invitation (7 days)|Crear invitación (7 días)
Haushaltscode:|Household code:|Código del hogar:
Einladung teilen|Share invitation|Compartir invitación
Küchenmaschine|Kitchen machine|Robot de cocina
Ohne Thermomix / Monsieur Cuisine|Without Thermomix / Monsieur Cuisine|Sin Thermomix / Monsieur Cuisine
Mit Thermomix / Monsieur Cuisine|With Thermomix / Monsieur Cuisine|Con Thermomix / Monsieur Cuisine
Angaben für Thermomix TM6. Füllgrenze des Mixtopfs beachten, besonders bei vielen Portionen. Bei Monsieur Cuisine Stufen, Temperaturen und Füllmenge mit der Anleitung abgleichen.|Settings are for the Thermomix TM6. Mind the bowl's fill limit, especially with many servings. For Monsieur Cuisine check speeds, temperatures and capacity in the manual.|Ajustes para Thermomix TM6. Respeta el límite del vaso, sobre todo con muchas raciones. Con Monsieur Cuisine comprueba velocidades, temperaturas y capacidad en el manual.
kochen|cooking|cocinar
Oder einzelnes Rezept|Or a single recipe|O una sola receta
aus dem Wochenplan|from the week plan|del plan semanal
Wähle einen Kochtag oder ein Rezept mit Zubereitungsschritten.|Choose a cooking day or a recipe with steps.|Elige un día o una receta con pasos.
· ca.|· approx.|· aprox.
ab Min.|from min|desde el min
· läuft nebenbei|· runs alongside|· en paralelo
· vorgekocht am|· prepped on|· preparado el
Sprache|Language|Idioma
Aktives Profil|Active profile|Perfil activo
Anzeigename|Display name|Nombre
Meine Vorgaben|My preferences|Mis preferencias
Standard-Portionen|Default servings|Raciones por defecto
Ernährung (Filter-Voreinstellung)|Diet (default filter)|Dieta (filtro por defecto)
Alles|Everything|Todo
Haltbarkeitswarnungen anzeigen|Show shelf-life warnings|Mostrar avisos de caducidad
Haushalt beitreten|Join household|Unirse a un hogar
Einladungslink oder Haushaltscode|Invitation link or household code|Enlace o código del hogar
Dein Name|Your name|Tu nombre
Beitreten|Join|Unirse
Beigetreten|Joined|Te has unido
Backup|Backup|Copia de seguridad
JSON exportieren|Export JSON|Exportar JSON
JSON importieren|Import JSON|Importar JSON
Backup eingespielt|Backup restored|Copia restaurada
Admin-Bereich|Admin area|Área de administración
Admin-Passwort|Admin password|Contraseña de admin
Passwort wiederholen|Repeat password|Repite la contraseña
Passwort festlegen|Set password|Crear contraseña
Entsperren|Unlock|Desbloquear
Falsches Passwort|Wrong password|Contraseña incorrecta
Passwörter stimmen nicht überein|Passwords do not match|Las contraseñas no coinciden
Neues Admin-Passwort (mind. 8 Zeichen)|New admin password (min. 8 characters)|Nueva contraseña (mín. 8 caracteres)
Kategorien|Categories|Categorías
aus|off|oculta
Neue Kategorie|New category|Nueva categoría
Anlegen|Create|Crear
Mitglieder und Codes|Members and codes|Miembros y códigos
Entfernen|Remove|Quitar
Widerrufen|Revoke|Revocar
Code rotieren (alte widerrufen)|Rotate code (revoke old ones)|Renovar código (revocar los antiguos)
Bearbeiten|Edit|Editar
Zusammenführen in …|Merge into …|Fusionar con …
Löschen|Delete|Eliminar
nach Geschmack|to taste|al gusto
`;

const DICT = new Map(TABLE.trim().split('\n').map((l) => { const [de, en, es] = l.split('|'); return [de, { en, es }]; }));
let lang: Lang = 'de';

export function tr(text: string): string {
  if (lang === 'de') return text;
  const m = text.match(/^(\s*)([\s\S]*?)(\s*)$/)!;
  const hit = DICT.get(m[2]);
  return hit ? m[1] + hit[lang] + m[3] : text;
}

export function setLang(next: Lang) {
  lang = next;
  document.documentElement.lang = next;
}

const walk = (v: unknown): unknown => (typeof v === 'string' ? tr(v) : Array.isArray(v) ? v.map(walk) : v);
const previous = options.vnode;
options.vnode = (vnode: VNode) => {
  const props = vnode.props as Record<string, unknown>;
  if (lang !== 'de' && typeof vnode.type === 'string' && props) {
    for (const key of ['children', 'placeholder', 'aria-label']) if (key in props) props[key] = walk(props[key]);
  }
  previous?.(vnode);
};
