#!/usr/bin/env python3
"""Baut die statische Website aus den Dateien in daten/ und inhalt/ nach dist/.

Keine Zusatzpakete nötig, nur Python 3. Aufruf: python3 build.py
Nur Beiträge mit "status: veröffentlicht" landen auf der Website.
"""
import hashlib
import html
import json
import re
import shutil
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
e = html.escape

MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
          "August", "September", "Oktober", "November", "Dezember"]


def lade_beitraege():
    beitraege = []
    for datei in sorted((ROOT / "inhalt" / "aktuelles").glob("*.md")):
        text = datei.read_text(encoding="utf-8")
        m = re.match(r"^---\n(.*?)\n---\n(.*)$", text, re.S)
        if not m:
            raise SystemExit(f"Kopfbereich fehlt in {datei.name}")
        kopf = dict(z.split(":", 1) for z in m.group(1).splitlines() if ":" in z)
        kopf = {k.strip(): v.strip() for k, v in kopf.items()}
        for feld in ("titel", "datum", "status"):
            if feld not in kopf:
                raise SystemExit(f"Feld '{feld}' fehlt in {datei.name}")
        absaetze = [a.strip() for a in m.group(2).strip().split("\n\n") if a.strip()]
        beitraege.append({**kopf, "absaetze": absaetze, "datei": datei.name})
    return sorted(beitraege, key=lambda b: b["datum"], reverse=True)


def datum_lesbar(iso):
    d = date.fromisoformat(iso)
    return f"{d.day}. {MONATE[d.month - 1]} {d.year}"


def seite(titel, kita, inhalt, aktiv):
    nav = [("index.html#aktuelles", "Aktuelles"), ("index.html#konzept", "Konzept"),
           ("index.html#einblicke", "Einblicke"), ("index.html#termine", "Termine"), ("unterstuetzen.html", "Unterstützen"),
           ("index.html#kontakt", "Kontakt")]
    nav_html = "".join(
        f'<a href="{h}"{" aria-current=\"page\"" if aktiv == t else ""}>{t}</a>' for h, t in nav)
    return f"""<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>{e(titel)} – {e(kita['kurzname'])} (Entwurf)</title>
<link rel="stylesheet" href="style.css">
</head>
<body>
<div class="entwurf-banner" role="note">Entwurf – nicht die offizielle Website der Schwabacher Kinderstube e. V.</div>
<header class="kopf"><div class="wrap">
<a class="marke" href="index.html">
<img src="logo.png" alt="" width="72" height="72">
<span>Schwabacher<br>Kinderstube</span></a>
<nav aria-label="Hauptmenü">{nav_html}</nav>
</div></header>
<main>
{inhalt}
</main>
<footer class="fuss"><div class="wrap">
<span>{e(kita['name'])} · {e(kita['adresse'])}<br>{e(kita['vereinsregister'])} · gemeinnützig</span>
<span><a href="unterstuetzen.html">Unterstützen</a> · Impressum [folgt] · Datenschutz [folgt] · <a href="bearbeiten/">Bearbeiten</a></span>
</div></footer>
</body>
</html>
"""


def startseite(kita, beitraege, termine):
    eckdaten = "".join(f"<div><b>{e(x['zahl'])}</b>{e(x['text'])}</div>" for x in kita["eckdaten"])
    karten = "".join(
        f'<article class="karte"><span class="datum">{datum_lesbar(b["datum"])}</span>'
        f'<h3>{e(b["titel"])}</h3>' + "".join(f"<p>{e(a)}</p>" for a in b["absaetze"]) + "</article>"
        for b in beitraege if b["status"] == "veröffentlicht")
    werte = "".join(f"<li>{e(w)}</li>" for w in kita["werte"])
    heute = date.today().isoformat()
    kommende = [t for t in termine if t["datum"] >= heute] or termine
    termin_html = "".join(
        f'<div class="termin"><div class="wann">{e(t["anzeige"])}</div>'
        f'<div class="was"><b>{e(t["titel"])}</b><br><span>{e(t["info"])}</span></div></div>'
        for t in kommende)
    zeiten = "<br>".join(e(z) for z in kita["oeffnungszeiten"])
    inhalt = f"""
<section class="held">
<div class="kreis k-tuerkis" style="width:220px;height:220px;left:-150px;top:-130px" aria-hidden="true"></div>
<div class="kreis k-pink" style="width:150px;height:150px;right:-50px;top:-40px" aria-hidden="true"></div>
<div class="wrap">
<div class="text">
<p class="unterzeile">{e(kita['unterzeile'])}</p>
<h1>{e(kita['motto'])}</h1>
<p class="einleitung">{e(kita['einleitung'])}</p>
<div class="knoepfe">
<a class="knopf primaer" href="#kontakt">Kinderstube kennenlernen</a>
<a class="knopf rahmen" href="unterstuetzen.html">Kinderstube unterstützen</a>
</div>
</div>
<div class="bild"><figure class="rundbild">
<img src="bilder/tor-elefanten.jpg" alt="Bunt bemalte Elefanten am Gartentor der Kinderstube" width="682" height="682">
<span class="kreis k-tuerkis" style="width:90px;height:90px;left:-10px;bottom:6%" aria-hidden="true"></span>
<span class="kreis k-pink" style="width:46px;height:46px;right:4%;top:2%" aria-hidden="true"></span>
</figure></div>
</div></section>

<section class="eckdaten"><div class="wrap">{eckdaten}</div></section>

<section id="aktuelles"><div class="wrap">
<h2>Aktuelles</h2>
<div class="karten">{karten}</div>
</div></section>

<section id="konzept" class="orange-hell"><div class="wrap">
<h2>Unser Konzept</h2>
<p style="max-width:46em">Wir arbeiten nach dem Situationsansatz: Was die Kinder gerade beschäftigt, wird zum Thema. Feste Abläufe und Rituale geben Sicherheit, kleine Gruppen ermöglichen Projekte und individuelle Förderung.</p>
<ul class="chips">{werte}</ul>
<p class="hinweis" style="margin-top:20px">Hier kommen später die Texte zu Konzept, Tagesablauf, Werkeltag und Kunterbuntem Nachmittag von der jetzigen Website hin.</p>
</div></section>

<section id="einblicke"><div class="wrap">
<h2>Einblicke</h2>
<p style="max-width:46em;margin-top:0">Ein Altbau mitten in der Stadt, ein großer Garten hinterm Haus und Räume, die die Kinder mitgestalten.</p>
<div class="galerie">
<figure class="gross"><img src="bilder/garten.jpg" alt="Garten mit Klettergerüst, Sandfläche und Wimpelkette" loading="lazy" width="1024" height="682"><figcaption>Unser Garten</figcaption></figure>
<figure><img src="bilder/gruppenraum.jpg" alt="Gruppenraum mit Holzgalerie, Bücherregal und Kinderküche" loading="lazy" width="684" height="576"><figcaption>Gruppenraum mit Galerie</figcaption></figure>
<figure><img src="bilder/kunstwerke.jpg" alt="Selbst gemalte Herbstbilder der Kinder am Fenster" loading="lazy" width="1024" height="640"><figcaption>Kunstwerke der Kinder</figcaption></figure>
<figure><img src="bilder/haus-klettergeruest.jpg" alt="Klettergerüst vor dem gelben Haus der Kinderstube" loading="lazy" width="690" height="900"><figcaption>Klettern direkt am Haus</figcaption></figure>
<figure class="breit"><img src="bilder/eingang.jpg" alt="Eingang der Kinderstube mit Schild und bemalter Säule" loading="lazy" width="1024" height="682"><figcaption>Unser Eingang in der Alexanderstraße</figcaption></figure>
</div>
<p class="hinweis" style="margin-top:14px">Fotos von der jetzigen Website, bewusst ohne Kinder.</p>
</div></section>

<section id="eltern"><div class="wrap">
<h2>Eine Elterninitiative</h2>
<p style="max-width:46em">Die Kinderstube gehört den Familien. Jede Familie übernimmt eine Elternaufgabe, dazu kommen gemeinsame Arbeitssamstage und die Mitgliederversammlung, in der alle zusammen entscheiden.</p>
</div></section>

<section id="termine" class="pink-hell"><div class="wrap">
<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 24px">
<h2>Termine</h2>
<a href="termine.ics">Termine im eigenen Kalender abonnieren</a>
</div>
{termin_html}
</div></section>

<section id="kontakt"><div class="wrap zwei">
<div>
<h2>Kennenlernen &amp; Kontakt</h2>
<p>Betreuungsanfragen laufen über das Kita-Portal der Stadt Schwabach. Für Fragen vorab und einen Besuch melden Sie sich gern per Mail.</p>
<p><b>Besichtigung und Platzanfragen:</b> <a href="mailto:{e(kita['mail_platzanfragen'])}">{e(kita['mail_platzanfragen'])}</a><br>
<b>Allgemein:</b> <a href="mailto:{e(kita['mail_allgemein'])}">{e(kita['mail_allgemein'])}</a></p>
<p class="hinweis">Idee: Hier könnten Eltern später direkt einen Besichtigungstermin buchen (z. B. über die Nextcloud der Kita).</p>
</div>
<div class="kasten">
<h3>Öffnungszeiten</h3>
<p>{zeiten}</p>
<p><b>Adresse:</b> {e(kita['adresse'])}</p>
</div>
</div></section>
"""
    return seite("Startseite", kita, inhalt, "")


def unterstuetzen(kita):
    p = kita["projekt"]
    inhalt = f"""
<section class="held flaeche">
<div class="kreis k-orange" style="width:200px;height:200px;right:-70px;bottom:-90px" aria-hidden="true"></div>
<div class="kreis k-pink" style="width:110px;height:110px;left:-40px;top:-50px" aria-hidden="true"></div>
<div class="wrap">
<div class="text">
<p class="unterzeile">Unterstützen</p>
<h1>Jeder Euro kommt hier direkt bei den Kindern an</h1>
<p class="einleitung">Die Kinderstube hat keinen großen Träger im Rücken. Eltern führen den Verein selbst, mit eigenen Händen, an Arbeitssamstagen und in ihrer Freizeit. Ihre Unterstützung macht möglich, was über den Alltag hinausgeht.</p>
</div>
<div class="bild" style="flex-direction:column;gap:20px;align-items:stretch">
<figure class="foto"><img src="bilder/kunstwerke.jpg" alt="Selbst gemalte Bilder der Kinder am Fenster" width="1024" height="640"></figure>
<div class="kasten" style="background:#fff">
<h3>Gut zu wissen</h3>
<p>Der Verein ist als gemeinnützig anerkannt (Förderung der Erziehung). Für Spenden stellen wir eine Zuwendungsbestätigung aus.</p>
</div></div>
</div></section>

<section id="projekt"><div class="wrap zwei">
<div>
<p style="color:var(--pink-text);font-weight:700;margin:0 0 8px">Aktuelles Projekt</p>
<h2>{e(p['titel'])}</h2>
<p>{e(p['text'])}</p>
</div>
<div>
<div class="fortschritt">
<div style="display:flex;justify-content:space-between;gap:12px;font-weight:700"><span>Bedarf: {e(p['ziel'])}</span><span>bisher: {e(p['stand'] or 'folgt')}</span></div>
<div class="balken"><div style="width:{int(p.get('prozent', 0))}%"></div></div>
<p class="hinweis" style="margin:10px 0 0">Wird bei jeder Zusage aktualisiert.</p>
</div>
<figure class="foto" style="margin-top:20px"><img src="bilder/garten.jpg" alt="Garten der Kinderstube, das Forschungsgelände der kleinen Umweltforscher" loading="lazy" width="1024" height="682"></figure>
</div>
</div></section>

<section class="orange-hell"><div class="wrap">
<h2>So können Sie helfen</h2>
<div class="karten">
<div class="karte"><span class="datum">Spende</span><h3>Einmal oder regelmäßig</h3><p>Jeder Betrag hilft. Sie erhalten eine Zuwendungsbestätigung.</p></div>
<div class="karte"><span class="datum">Sponsoring</span><h3>Für Unternehmen aus Schwabach</h3><p>Fördern Sie ein konkretes Projekt. Wir nennen Sie als Partner, etwa hier auf der Website.</p></div>
<div class="karte"><span class="datum">Fördermitglied</span><h3>Dabei sein, auch ohne Kind</h3><p>Großeltern, Ehemalige, Freunde: Als passives Mitglied unterstützen Sie den Verein für 13 € im Jahr.</p></div>
</div>
</div></section>

<section id="kontakt" class="pink-hell"><div class="wrap zwei">
<div>
<h2>Sprechen Sie uns an</h2>
<p>Ob Spende, Sponsoring oder eine Idee: Unser Team „PR &amp; Projekte“ meldet sich schnell zurück.</p>
<p><b>E-Mail:</b> <a href="mailto:{e(kita['mail_foerderung'])}">{e(kita['mail_foerderung'])}</a></p>
</div>
<div class="kasten" style="background:#fff">
<h3>Spendenkonto</h3>
<p>{e(kita['name'])}<br>IBAN: [folgt]<br>Verwendungszweck: Spende {e(p['titel'])}</p>
<p class="hinweis">Bitte Ihre Adresse angeben, damit wir die Zuwendungsbestätigung schicken können.</p>
</div>
</div></section>
"""
    return seite("Unterstützen", kita, inhalt, "Unterstützen")


def ics(text):
    return text.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")


def kalender(termine):
    zeilen = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Schwabacher Kinderstube//Termine//DE",
              "X-WR-CALNAME:Kinderstube Termine (Entwurf)"]
    for t in termine:
        d = t["datum"].replace("-", "")
        zeilen += ["BEGIN:VEVENT", f"UID:{d}-{hashlib.sha1(t['titel'].encode()).hexdigest()[:10]}@schwabacher-kinderstube.de",
                   f"DTSTAMP:{date.today().strftime('%Y%m%d')}T000000Z",
                   f"DTSTART;VALUE=DATE:{d}", f"SUMMARY:{ics(t['titel'])}", f"DESCRIPTION:{ics(t['info'])}",
                   "END:VEVENT"]
    zeilen.append("END:VCALENDAR")
    return "\r\n".join(zeilen) + "\r\n"


def main():
    kita = json.loads((ROOT / "daten" / "kita.json").read_text(encoding="utf-8"))
    termine = sorted(json.loads((ROOT / "daten" / "termine.json").read_text(encoding="utf-8")),
                     key=lambda t: t["datum"])
    beitraege = lade_beitraege()
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir()
    (DIST / "index.html").write_text(startseite(kita, beitraege, termine), encoding="utf-8")
    (DIST / "unterstuetzen.html").write_text(unterstuetzen(kita), encoding="utf-8")
    (DIST / "termine.ics").write_text(kalender(termine), encoding="utf-8")
    (DIST / "robots.txt").write_text("User-agent: *\nDisallow: /\n", encoding="utf-8")
    shutil.copytree(ROOT / "static", DIST, dirs_exist_ok=True)
    entwuerfe = [b["datei"] for b in beitraege if b["status"] != "veröffentlicht"]
    print(f"Fertig: {len(beitraege) - len(entwuerfe)} Beiträge veröffentlicht, "
          f"{len(entwuerfe)} Entwürfe ({', '.join(entwuerfe) or '-'}), {len(termine)} Termine.")


if __name__ == "__main__":
    main()
