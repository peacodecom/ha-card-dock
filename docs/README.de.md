# HA Card Dock

<img src="../logo.png" alt="HA Card Dock Logo" width="128">

[English](../README.md) · [Vollständige Konfiguration](configuration.de.md) · [Releases](https://github.com/peacodecom/ha-card-dock/releases) · [Problem melden](https://github.com/peacodecom/ha-card-dock/issues)

Eine Dashboard-Card für Home Assistant, die andere Lovelace-Cards in einer
fixierten, horizontal verschiebbaren Leiste am unteren Bildschirmrand anzeigt.

**Version:** `0.1.0`. Installation aus den Dateien des passenden GitHub-Releases.
Siehe [Prüfumfang](validation.md) und Einschränkungen unten.

- **Autor und Maintainer:** [Norman Bauer](https://github.com/norman-bauer)
- **Publisher:** [peacode](https://peacode.com), eine eingetragene Marke
- **Lizenz:** [MIT](../LICENSE)

## Screenshots

### Desktop

![HA Card Dock mit sechs Raum-Cards, zentriert am unteren Rand eines Desktop-Dashboards](../screenshot.png)

### Mobil

<img src="../mobilescreenshot.jpg" alt="HA Card Dock auf dem Smartphone mit einer horizontal verschiebbaren Reihe von Raum-Cards" width="320">

_Die Screenshots verwenden Beispieldaten. Hintergrund, Raum-Cards und
Informationskacheln stammen von separaten Cards; HA Card Dock stellt den
Dock-Container bereit._

## Funktionen

- Native und benutzerdefinierte Lovelace-Cards ohne feste Begrenzung der Anzahl.
- Horizontales Scrollen bei Platzmangel, einschließlich Touch-Bedienung auf
  Mobilgeräten. Cards werden weder umgebrochen noch passend verkleinert.
- Gemeinsame Standardbreite oder unterschiedliche Breiten je Eintrag.
- Gesamtes Dock samt Inhalt skalieren und den Untergrund bis zur vollständigen
  Transparenz anpassen, ohne die eingebetteten Cards auszublenden.
- Optionale Sortierung nach der zuletzt beobachteten Bewegungsmelder-Aktivität.
- Hervorhebung von Einträgen, deren zugeordnete Entität den Zustand `on` hat,
  mit automatisch erkannten oder konfigurierbaren Eckenradien.
- Navigation, Popup-Verknüpfungen und Bedienelemente bleiben Teil der
  eingebetteten Cards.
- Berücksichtigung mobiler Safe Areas und optionaler Abstand am Ende des
  Dashboard-Inhalts.

HA Card Dock übernimmt Layout, Scrollen, Sortierung und Statusrahmen. Die
eingebetteten Cards behalten ihre eigenen Inhalte und Aktionen. Bubble Card
ist ein optionaler Inhalt, keine Abhängigkeit. Die Implementierung ist
eigenständig und keine angepasste Kopie von Bubble Card.

## Installation

### Marketplace / HACS Custom Repository

1. `https://github.com/peacodecom/ha-card-dock` als Custom Repository vom Typ
  **Dashboard** hinzufügen. Je nach Installation **Add from link** im
  Marketplace oder **Custom repositories** in HACS verwenden.
2. Ein veröffentlichtes Release installieren. Für Beta-Versionen gegebenenfalls
  die Anzeige von Vorabversionen aktivieren. Eine Aufnahme in den Standardkatalog
  ist damit nicht verbunden.
3. Die Ressource wird normalerweise automatisch registriert. Bei
  YAML-Ressourcenverwaltung die im Installationsdialog angezeigte URL als
  **JavaScript-Modul** eintragen. Üblich sind
  `/local/community/ha-card-dock/ha-card-dock.js` oder bei klassischem HACS
  `/hacsfiles/ha-card-dock/ha-card-dock.js`.
4. Das Frontend vollständig neu laden und eine manuelle Card ergänzen.

### Manuelle Installation

1. `ha-card-dock.js` aus einem
  [GitHub-Release](https://github.com/peacodecom/ha-card-dock/releases)
  herunterladen, nicht aus dem Quellcodeverzeichnis. Lizenz und
  SHA-256-Prüfsummen liegen ebenfalls im Release.
2. Die Datei im Home-Assistant-Verzeichnis `config/www/` ablegen.
3. `/local/ha-card-dock.js?v=0.1.0` als Dashboard-Ressource vom Typ
  **JavaScript-Modul** registrieren. Nach Updates die Versionsabfrage ändern.
4. Das Frontend vollständig neu laden.

Vorhandene Installationen vorher sichern. Manuelle und vom Manager installierte
Kopien nicht gleichzeitig laden. Node.js wird nur für die Entwicklung benötigt.

## Konfiguration

Der Kartentyp lautet `custom:ha-card-dock`. Jeder Eintrag in `cards` enthält
unter `card` eine reguläre Lovelace-Konfiguration.

```yaml
type: custom:ha-card-dock
auto_order: true
card_width: 220
cards:
  - id: living-room
    entity: light.living_room
    pir_sensor: binary_sensor.living_room_motion
    card:
      type: button
      name: Wohnzimmer
      entity: light.living_room
      tap_action:
        action: navigate
        navigation_path: /lovelace/living-room
  - id: weather
    width: 260
    card:
      type: custom:bubble-card
      card_type: button
      button_type: name
      card_layout: large-2-rows
      name: Wetter
      icon: mdi:weather-partly-cloudy
      button_action:
        tap_action:
          action: navigate
          navigation_path: "#weather-popup"
```

Die Beispiel-Entitäten und Navigationsziele durch eigene ersetzen. Popup-Ziele
müssen durch eine kompatible Popup-Card bereitgestellt werden; das Dock selbst
erstellt keine Popups. Als Inhalt verwendete Custom Cards müssen separat
installiert sein.

Die [Konfigurationsreferenz](configuration.de.md) beschreibt alle Dock- und
Eintragsoptionen, die Sortierung sowie Anpassungen der Darstellung. Ein
eigenständiges [YAML-Beispiel](examples/mixed-cards.yaml) steht ebenfalls bereit.

## Aktuelle Einschränkungen

- Keine automatische Sidebar-Erkennung. Bei Bedarf `left_offset` verwenden.
- Beim Start liefern nur aktuell aktive PIR-Sensoren einen anfänglichen
  Aktivitätszeitpunkt. Frühere Aktivitäten inaktiver Sensoren werden nicht
  aus der Historie geladen.
- Die visuelle Sortierung erfolgt per CSS, um eingebettete Card-Instanzen zu
  erhalten. Die Tab-Reihenfolge bleibt in Konfigurationsreihenfolge;
  bei Bedarf `auto_order: false` verwenden.
- Die Platzreservierung hängt vom Aufbau der Dashboard-View ab. Prüfen, ob
  letzte Inhalte erreichbar bleiben; bei Layout-Konflikten mit
  `reserve_space: false` deaktivieren.
- Die Inline-Darstellung im Dashboard-Editor setzt voraus, dass Home Assistant
  den Bearbeitungs- oder Vorschaukontext bereitstellt.
- Drittanbieter-Kompatibilität, Popup-Ebenen und mobile Safe Areas sind noch
  nicht umfassend verifiziert.
- Die Konfiguration erfolgt ausschließlich per YAML; ein visueller Editor
  ist noch nicht vorhanden.

## KI-Unterstützung

Bei Entwurf, Implementierung, Tests und Dokumentation kamen teilweise
generative KI-Werkzeuge zum Einsatz. Der Maintainer bleibt für Prüfung, Tests
und Veröffentlichungen verantwortlich.
