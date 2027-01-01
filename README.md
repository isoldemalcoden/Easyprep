# EasyPrep

Meal-Prep-App: Web-App (Preact, TypeScript, Vite) mit nativem Android-Wrapper (Capacitor 9).

## Lokaler Build

Voraussetzungen: Node 24+, JDK 21, Android SDK (Android Studio), `ANDROID_HOME` gesetzt. Android 8.0+ (API 26).

```bash
npm ci
npm run build && npx cap sync android && cd android && ./gradlew assembleDebug
# Ergebnis: android/app/build/outputs/apk/debug/app-debug.apk
```

Im Browser entwickeln: `npm run ocr:assets && npm run dev`. Tests: `npm test`.

## APK aus GitHub Actions laden

1. Den Inhalt dieses Ordners (inkl. `.github/`) in die Wurzel eines Repositorys pushen (Branch `main`).
2. GitHub → **Actions** → **Build APK** → neuesten Lauf öffnen → unten **Artifacts** → `EasyPrep-apk` laden und entpacken.
3. APK aufs Handy kopieren, antippen und „Installation aus unbekannten Quellen“ für die öffnende App erlauben.

Ein Tag wie `v1.0.0` legt zusätzlich ein GitHub-Release mit den APKs an.

## Versionierung und Signierung

- `versionName`: aus `package.json`, bei Tags aus dem Tag. `versionCode`: Nummer des Workflow-Laufs.
- **Debug-APK:** sofort installierbar. Jeder CI-Lauf signiert aber mit einem neuen Debug-Schlüssel. Ein Update darüber schlägt dann fehl, und Deinstallieren löscht alle Daten. **Vorher Backup exportieren.**
- **Release-APK:** ohne Keystore unsigniert und nicht installierbar. Für dauerhafte Nutzung einmal einen Keystore erzeugen:

```bash
keytool -genkeypair -v -keystore release.jks -alias easyprep -keyalg RSA -keysize 4096 -validity 10000
base64 -w0 release.jks   # macOS: base64 -i release.jks
```

Unter *Settings → Secrets and variables → Actions* als Secrets anlegen: `KEYSTORE_BASE64`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`. Den Keystore sicher aufbewahren und nie einchecken: ohne ihn sind keine Updates möglich.

## Dateizugriff auf Android

- Bilder werden über den System-Dateiwähler ausgesucht; die App braucht keine Speicherberechtigung.
- Exporte (Markdown, CSV, JSON-Backup) landen im App-Cache und werden über den Teilen-Dialog weitergegeben. Dort „In Drive speichern“, „Dateien“ o. Ä. wählen; der Cache ist kein dauerhafter Speicherort.
- Trello: „Checkliste kopieren“ und in eine Trello-Checkliste einfügen (jede Zeile wird ein Punkt).

## Offline

| Funktion | Offline |
|---|---|
| Rezepte, Einkaufsliste, Wochenplan, Ablaufplan | ja |
| Texterkennung (Deutsch) für Fotos/Screenshots | ja, Sprachdaten liegen in der APK |
| Rezept-Links importieren | nein, der Link landet mit `needs-review` in der Liste |

Blockiert eine Seite den Abruf oder liefert sie kein JSON-LD, wird der Link ebenfalls als `needs-review` gespeichert. Dann im Rezept „Prüfen und bearbeiten“ öffnen und den Text einfügen. In der Browser-Version scheitern viele Links an CORS; die Android-App ruft sie nativ ab.

OCR ist fehleranfällig, besonders bei Handschrift, schrägen Fotos und mehrspaltigen Layouts. Der Status `auto-imported` heißt nicht „geprüft“.

## Daten, Backup, Migration

- Gespeichert wird in `localStorage` über `RecordStore` (`src/data/repository.ts`). Ein SQLite- oder Cloud-Adapter (`CloudSync`) kann dort andocken.
- JSON-Backup unter Profil → Backup. Passwort, Haushalt und Einladungen sind bewusst nicht enthalten.
- Einmalige Migration aus `localStorage` beim ersten Start. Die Schlüssel des alten Prototyps sind **angenommen** (`LEGACY_KEYS` in `src/data/backup.ts`); bitte anpassen. Die Android-App kann den Browser-Speicher des Prototyps nicht lesen: dort exportieren und als JSON mit `"app": "EasyPrep"` und `"recipes": [...]` importieren.

## Sicherheit und Backend (wichtig)

Passwort und Rollen sind ohne Server nur eine **Bedienschranke**. Wer das Gerät oder die APK hat, kann sie umgehen. Das aktive Profil ist frei wählbar.

- Admin-Passwort wird beim ersten Öffnen festgelegt (PBKDF2-Hash). Alternativ vorab: `ADMIN_PASSWORD='…' node scripts/hash-password.mjs` und den Wert als `VITE_ADMIN_HASH` setzen. Ein Hash in der APK lässt sich offline angreifen, daher ein langes Passwort wählen.
- Backend: `VITE_AUTH_URL` auf eine Edge Function (Supabase/Firebase) zeigen lassen, die `POST {password}` mit `{"ok":true}` oder 401 beantwortet. Das allein schützt noch keine Daten: Dafür müssen Anmeldung, Rollen und Schreibrechte serverseitig geprüft werden (z. B. Row Level Security).
- **Haushalt teilen zwischen Geräten** funktioniert erst mit Backend. Heute gelten Code und Link nur auf dem erzeugenden Gerät. Die reinen Funktionen in `src/services/household.ts` sind dafür vorbereitet.
- Einladungslinks haben das Schema `easyprep://join?invite=CODE&token=TOKEN`. Manche Messenger machen solche Links nicht anklickbar; dann den Link unter Profil → Haushalt beitreten einfügen. Mit eigener Domain `VITE_INVITE_BASE_URL` setzen und Android App Links einrichten.

## Farbschema und Saison

Der Paletten-Button oben rechts wechselt zwischen Pastell, Weihnachten und Herbst (Zimt mit Butter Yellow). Der Filter „Saisonale Küche“ zeigt Rezepte der aktuellen Jahreszeit (nach Gerätedatum). Die Zuordnung der Start-Rezepte ist eine Einschätzung und lässt sich unter „Prüfen und bearbeiten“ (eigene Rezepte) bzw. im Admin-Bereich ändern.

## Vor dem Benutzen prüfen

- Zutaten, Zeiten, Portionen, Nährwerte und Haltbarkeit stammen aus der Rezeptliste. Bei Spannen gilt der kleinere Wert.
- Mengen mit `*` standen nicht im Original und wurden ergänzt. Pilz-Stroganoff fehlte in der Liste und ist neu geschrieben.
- Die Arbeitsschritte sind für den Ablaufplan ausformuliert. Schritte und Thermomix-Angaben sind nicht probegekocht.
- Nährwerte importierter Rezepte sind grobe Schätzungen. Ernährungs-Filter ersetzen keinen Blick auf die Verpackung.

## Struktur

```
src/domain/       Zutatenkatalog, Skalierung, Einkauf, Wochenplan, Kochablauf
src/data/         recipes.seed.ts, Persistenz, Backup/Migration
src/services/     screening/ (OCR, JSON-LD, Duplikate), auth/, household.ts
src/ui/           vier Tabs, Profil und Admin
android/          Capacitor-Android-Projekt
```
