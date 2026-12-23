# Konfigurationsreferenz

[README](README.de.md) · [English](configuration.md) · [Beispiel](examples/mixed-cards.yaml)

Der Kartentyp lautet `type: custom:ha-card-dock`. Jeder Eintrag in `cards`
enthält unter `card` eine reguläre Lovelace-Konfiguration. Native und separat
installierte Custom Cards können im selben Dock kombiniert werden.

## Einbindung in eine Sections-Ansicht

HA Card Dock ist eine **Card**, kein Section-Typ. Es gehört in die `cards`-Liste
einer Grid-Section, vorzugsweise zusammen mit vorhandenem Dashboard-Inhalt.
Das Dock nicht direkt unter `sections` eintragen: Home Assistant würde Angaben
wie `background` sonst als Section-Konfiguration interpretieren und könnte
einen zusätzlichen Abschnittshintergrund erzeugen.

```yaml
type: sections
sections:
  - type: grid
    cards:
      - type: heading
        heading: Home
      - type: custom:ha-card-dock
        background: "#1c2230"
        cards:
          - card:
              type: button
              name: Wohnzimmer
              icon: mdi:sofa-outline
              tap_action:
                action: navigate
                navigation_path: "#living-room-popup"
```

Das Dock blendet seinen ursprünglichen Kartenplatz über Home Assistants
Card-Sichtbarkeitsprotokoll aus, bleibt mit der fixierten Leiste aber verbunden.
Im Editor beziehungsweise in der Vorschau ist der Kartenplatz wieder sichtbar.
Native Section-Container und Nachbar-Cards werden weder entfernt noch umgestaltet.
Die optionale Platzreservierung am Seitenende ist davon unabhängig.

## Optionen des Docks

Abmessungen sind Zahlen in Pixeln, Zeitangaben in Millisekunden. Abmessungen
und Zeitangaben dürfen nicht negativ sein; Card-Breiten betragen mindestens `48`.

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `cards` | Erforderlich | Nichtleere Liste von Einträgen. |
| `auto_order` | `false` | Nach der letzten Zustandsänderung des PIR-Sensors sortieren. |
| `active_indicator` | `border` | Anzeige aktiver Einträge: goldene Unterkante (`border`) oder `--ha-card-dock-active-icon-color` für die eingebettete Card bereitstellen (`icon`). |
| `highlight_current` | `true` | Einträge hervorheben, deren Navigationsziel zur aktuellen URL passt. |
| `card_width` | `220` | Standardbreite eines Eintrags; mindestens `48`. |
| `scale` | `1` | Positiver Skalierungsfaktor für das gesamte Dock samt Inhalt; `0.75` entspricht 75 %. |
| `alignment` | `center` | Horizontale Ausrichtung bei freiem Platz: `left`, `center` oder `right`. |
| `background_mode` | `floating` | Hintergrundlayout: `floating` oder `edge-to-edge`. Die Card-Positionierung bleibt unverändert. |
| `background_height` | `140` | Mindesthöhe des randlosen Hintergrunds in Viewport-Pixeln; wächst bei höheren Inhalten mit. Im Floating-Modus ohne Wirkung. |
| `background` | Theme-Hintergrund | CSS-Hintergrundfarbe oder CSS-Hintergrund, auch `transparent`, `rgba(...)` oder ein Verlauf. |
| `background_opacity` | `1` | Deckkraft von Dock-Untergrund, Rahmen und Schatten von `0` bis `1`; blendet Kind-Cards nicht aus. |
| `border_radius` | `auto` | Radius des Statusrahmens: Card-Fläche erkennen oder nichtnegative Pixelzahl angeben. |
| `gap` | `10` | Abstand zwischen Einträgen. |
| `margin` | `12` | Horizontaler Abstand zum Viewport-Rand. |
| `bottom` | `8` | Unterer Abstand zusätzlich zur Safe Area des Geräts. |
| `bottom_mobile` | `bottom` | Unterer Abstand bei Viewport-Breiten bis einschließlich `767` Pixel. |
| `safe_area_bottom` | `true` | Unteren Safe-Area-Abstand des Geräts zum gewählten Abstand addieren. |
| `left_offset` | `0` | Zusätzlicher linker Abstand, etwa für eine ausgeklappte Sidebar. |
| `reserve_space` | `true` | Nachlaufenden Abstandshalter in unterstützten Dashboard-Views ergänzen. |
| `sort_delay` | `800` | Mindestverzögerung vor einer anstehenden Sortierung. |
| `interaction_pause` | `3000` | Sortierung nach Bedienung oder Scrollen pausieren. |

### Aktiv-Anzeige

`border` ist der Standard und zeigt die goldene Unterkante. Mit `icon` stellt
das Dock der eingebetteten Card die aktive Farbe als
`--ha-card-dock-active-icon-color` bereit. Die Kind-Card muss diese Variable
verwenden; das Dock kann Icons in beliebigen Card-Shadow-Roots nicht selbst
umfärben. Eine `custom:button-card` kann sie zum Beispiel so nutzen:

```yaml
type: custom:ha-card-dock
active_indicator: icon
cards:
  - entity: light.wohnzimmer
    card:
      type: custom:button-card
      entity: light.wohnzimmer
      icon: mdi:lightbulb
      styles:
        icon:
          - color: var(--ha-card-dock-active-icon-color, var(--primary-text-color))
```

Mit `active_indicator: border` wechselst du zurück zur goldenen Unterkante.

## Optionen eines Eintrags

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `card` | Erforderlich | Konfiguration einer nativen oder benutzerdefinierten Lovelace-Card. |
| `id` | Eintragsindex | Eindeutiger, nichtleerer String zur Identifikation. |
| `width` | `card_width` | Breite des Eintrags; mindestens `48`. |
| `border_radius` | Dock-Einstellung | Radius des Statusrahmens je Eintrag überschreiben (`auto` oder nichtnegative Pixelzahl). |
| `entity` | Keine | Entität, deren Zustand `on` die gewählte Aktiv-Anzeige aktiviert. |
| `pir_sensor` | Keiner | Bewegungsmelder für die automatische Sortierung. |
| `navigation_path` | Aus Card erkannt | Navigationsziel nur für die Markierung der aktuellen Position; hilfreich bei Wrapper-Cards. |

Die `entity` des Eintrags steuert nur dessen untere Rahmenlinie. Klickaktionen werden an
der eingebetteten `card` konfiguriert. Diese verarbeitet Navigationspfade und
Popup-Ziele; das Dock erstellt keine Popups und überschreibt keine Aktionen
der Kind-Card.

## Aktuelles Navigationsziel

Bei aktiviertem `highlight_current` erhält der Eintrag eines geöffneten Popups
oder des aktuellen Pfads eine einzelne blaue obere Rahmenlinie (standardmäßig
in der primären Theme-Farbe). Der eingeschaltete Lichtstatus erscheint immer
als goldene untere Rahmenlinie, unabhängig davon, ob der Eintrag ausgewählt
ist. Die Oberkante gehört ausschließlich der Aktivmarkierung; seitliche
Rahmen und überlappende Statuslinien entfallen. Die Markierungen fangen keine
Klicks oder Bedienaktionen ab.

Das Dock erkennt `navigation_path` in `button_action.tap_action` oder
`tap_action` der Card, wenn die Aktion `navigate` lautet. Bei Wrappern wie
Decluttering Card das Ziel mit `navigation_path: "#room-popup"` am
**Dock-Eintrag**, neben `card`, explizit angeben. Dadurch wird keine Klickaktion
ergänzt oder verändert. `highlight_current: false` deaktiviert die Funktion
für das gesamte Dock.

Hash-Ziele passen nur bei identischem aktuellem Hash. Vollständige Pfade
müssen Ursprung und Route entsprechen; konfigurierte Query-Parameter oder
Hashes müssen ebenfalls passen. Ein Pfad ohne Hash bleibt ausgewählt, wenn
auf dieser Route ein Popup geöffnet wird. Externe Seiten gelten nie als
aktuelle Route. Änderungen werden über Hash-Wechsel, Browsernavigation und
Home Assistants `location-changed`-Ereignis erfasst, auch beim Schließen von
Popups. Custom Cards, die den Browserverlauf still ändern, müssen für eine
sofortige Aktualisierung zusätzlich ein Navigationsereignis auslösen.

## Automatische Sortierung

`auto_order` aktivieren und `pir_sensor` an den zu sortierenden Einträgen
angeben. Gültige Zustände `on` und `off` werden anhand ihres Zeitstempels
`last_changed` sortiert. Beim Start liefert jeder gültige Sensor seinen
aktuellen Zeitstempel als Ausgangswert; frühere Aktivitäten werden nicht aus
der Historie geladen. `unknown` und `unavailable` aktualisieren die Sortierung
nicht.

Solange ein Zeiger gedrückt bleibt oder ein eingebettetes Bedienelement den
Fokus hält, wird nicht umsortiert. Nach Bedienung oder Scrollen gilt die
konfigurierte Pause. Bei gleichen Aktivitätszeitpunkten gilt die
Konfigurationsreihenfolge. Einträge ohne erfasste Aktivität bleiben hinter
Einträgen mit Aktivität in ihrer ursprünglichen relativen Reihenfolge.

Die visuelle Sortierung erfolgt per CSS, um eingebettete Card-Instanzen zu
erhalten. Die Tab-Reihenfolge bleibt in Konfigurationsreihenfolge. Falls das
nicht zur gewünschten Tastaturbedienung passt, `auto_order` deaktivieren.

## Darstellung

### Unterer Abstand auf Mobilgeräten

Der effektive untere Abstand besteht aus `bottom` beziehungsweise
`bottom_mobile` bis `767` Pixel Viewport-Breite und zusätzlich
`env(safe-area-inset-bottom)`, sofern `safe_area_bottom` aktiv ist. Dieser
Zusatz kann auf Smartphones erheblich größer als am Desktop sein. Er wird
nicht mit `scale` multipliziert. Die Platzreservierung verwendet denselben
Abstand und dieselbe Safe-Area-Einstellung.

Mit einem kleineren `bottom_mobile`, beispielsweise `4`, bleibt der
Desktop-Abstand unverändert. Falls Browser oder App die Webansicht bereits
oberhalb des Gestenbereichs platzieren, verhindert `safe_area_bottom: false`
einen weiteren Zuschlag. In randlosen Layouts den Standard `true` beibehalten,
wenn er Touch-Ziele vor dem Home-Indikator schützt. Hoch- und Querformat prüfen.

### Ausrichtung

Einträge werden standardmäßig zentriert, auch bei `scale` unter `1`. Mit
`alignment: left` oder `alignment: right` lassen sie sich stattdessen links
oder rechts ausrichten. Die Option richtet die Cards innerhalb des Docks aus;
der Untergrund nutzt weiterhin die verfügbare Viewport-Breite. Bei Überbreite
wächst die Reihe mit ihrem Inhalt, sodass alle Einträge horizontal erreichbar
bleiben – auch der erste und letzte. Eine überbreite Reihe wird nicht teilweise
außerhalb des erreichbaren Bereichs zentriert. Die Scrollbreite wird aus den
konfigurierten Eintragsbreiten und Abständen berechnet, unabhängig davon,
wann die eingebetteten Cards fertig gerendert sind.

Scrollleisten sind ausgeblendet. Touch-Scrollen, horizontales Scrollen mit dem
Trackpad und Tastaturnavigation bleiben erhalten.

### Skalierung

`scale: 0.75` verkleinert das Dock inklusive Texten, Icons, Abständen,
Statusrahmen und eingebetteten Bedienelementen auf 75 %. Card-Breiten werden
vor der Skalierung angegeben. Die verfügbare Viewport-Breite bleibt nutzbar,
sodass mehr Cards nebeneinander passen. Viewport-Abstände, Safe Areas und die
Platzreservierung orientieren sich an der sichtbaren Geometrie, ohne Abstände
doppelt zu skalieren. Verkleinerte Bedienelemente haben auch kleinere
Touch-Ziele; die Skalierung passend zum Gerät wählen.

### Hintergrund und Transparenz

Es gibt zwei Hintergrundlayouts:

- `background_mode: floating` verwendet weiterhin den abgerundeten, eingerückten
  Hintergrund mit Rahmen und Schatten. Das ist der Standard; bestehende
  Konfigurationen behalten ihr Verhalten.
- `background_mode: edge-to-edge` verwendet eine separate Fläche ohne äußeren
  Abstand, Rahmen, Rundung oder Schatten. Sie reicht ab `left_offset` bis zum
  rechten und unteren Viewport-Rand. Ohne explizites `background` oder eine
  Theme-Überschreibung verläuft sie von dunkel unten zu vollständig transparent
  oben.

`margin`, `bottom`, `bottom_mobile`, Safe Areas, Ausrichtung und `scale` gelten
auch im randlosen Modus weiterhin für die **Cards**, nicht für den Hintergrund.
Dieser bleibt unskaliert und füllt auch den Abstand zur Unterkante und die Safe
Area. `background_height` bestimmt seine Mindesthöhe unabhängig von der
Card-Skalierung; bei höheren Cards samt unterem Abstand wächst die Fläche mit.
Im Editor bleibt der Hintergrund innerhalb der Card-Vorschau statt den ganzen
Bildschirm zu überlagern.

`background` legt einen CSS-Hintergrund unabhängig von den Hintergründen der
Cards fest. Beispielsweise erzeugt `background: "rgba(28, 28, 28, 0.5)"` eine
halbtransparente Füllung. Ein bereits konfigurierter Hintergrund hat Vorrang
vor dem Standardverlauf: Beim Wechsel die Angabe entfernen oder durch
`linear-gradient(to top, ...)` ersetzen. Verläufe funktionieren auch im
Floating-Modus, falls ein eingerückter Verlauf gewünscht ist.

```yaml
type: custom:ha-card-dock
background_mode: edge-to-edge
background_height: 140
background: "linear-gradient(to top, rgba(0, 0, 0, 0.9), transparent)"
background_opacity: 1
cards:
  - card:
      type: button
      name: Wohnzimmer
      icon: mdi:sofa-outline
```

Ein [eigenständiges Verlaufsbeispiel](examples/edge-gradient.yaml) ist ebenfalls
verfügbar. `background: transparent` entfernt die Füllung; im Floating-Modus
bleiben Rahmen und Schatten erhalten. `background_opacity: 0` macht den gesamten
Untergrund unsichtbar. Zwischenwerte verändern nur den Hintergrund, nie die
Cards oder ihre Statuslinien. Die randlose Fläche fängt keine Zeigerereignisse ab.

### Statuslinien und Eckenradius

Die obere Aktivlinie und die untere Lichtstatuslinie sind vor der Skalierung
`4px` stark, bei `scale: 0.75` also beispielsweise `3px` auf dem Bildschirm.
Mit `--ha-card-dock-status-width` lässt sich die Stärke beider Linien gemeinsam
anpassen.

Standardmäßig erkennt `border_radius: auto` passende Card-große Flächen,
einschließlich offener Shadow Roots und verschachtelter Card-Wrapper. Der
Rahmen folgt der gerundeten sichtbaren Fläche statt eines festen Radius für
alle Cards. Die Kind-Card wird weder zugeschnitten noch verändert. Bei
geschlossenen Shadow Roots, ungewöhnlichen Innenabständen oder nicht
erkennbaren Layouts `border_radius` am Dock oder Eintrag explizit setzen,
beispielsweise `border_radius: 32`.

Das Dock verwendet Home-Assistant-Theme-Variablen und unterstützt diese
Anpassungen:

| CSS-Variable | Zweck |
| --- | --- |
| `--ha-card-dock-background` | Hintergrund, wenn `background` nicht konfiguriert ist. |
| `--ha-card-dock-active-color` | Untere Rahmenlinie für den Zustand `on`; standardmäßig goldfarben. |
| `--ha-card-dock-current-color` | Obere Rahmenlinie für das aktuelle Navigationsziel; standardmäßig die primäre Theme-Farbe. |
| `--ha-card-dock-status-width` | Stärke beider Statuslinien; standardmäßig `4px` vor der Skalierung. |
| `--ha-card-dock-entry-radius` | Automatischen Radius überschreiben; explizite `border_radius`-Werte haben Vorrang. |

## Hinweise zum Layout

- Keine automatische Sidebar-Erkennung. Bei Bedarf `left_offset` anpassen.
- Die Platzreservierung hängt vom Aufbau der Dashboard-View ab. Prüfen, ob
  letzte Inhalte erreichbar bleiben, oder mit `reserve_space: false`
  deaktivieren.
- Die Inline-Darstellung im Editor setzt voraus, dass Home Assistant den
  Bearbeitungs- oder Vorschaukontext bereitstellt.
- Custom Cards müssen separat installiert werden. Kompatibilität, Popup-Ebenen
  und Touch-Bedienung mit den verwendeten Cards und Geräten prüfen.
