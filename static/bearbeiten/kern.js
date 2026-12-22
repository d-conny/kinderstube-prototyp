// Kernfunktionen der Bearbeitungsseite: Dateiformate und GitHub-Zugriff.
// Ohne Abhängigkeiten, läuft im Browser und (für Tests) in Node.

export const REPO = { owner: "d-conny", name: "kinderstube-prototyp", branch: "main" };
export const PFAD_BEITRAEGE = "inhalt/aktuelles";
export const PFAD_TERMINE = "daten/termine.json";

const MONATE = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli",
  "August", "September", "Oktober", "November", "Dezember"];

// ---------- Text und Formate ----------

export function base64Kodieren(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin);
}

export function base64Dekodieren(b64) {
  const bin = atob(b64.replace(/\s/g, ""));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

/** Liest einen Beitrag (Kopfbereich zwischen --- und Absätze), wie build.py. */
export function beitragLesen(text, datei = "") {
  const m = text.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Kopfbereich fehlt in ${datei}`);
  const kopf = {};
  for (const zeile of m[1].split("\n")) {
    const i = zeile.indexOf(":");
    if (i > 0) kopf[zeile.slice(0, i).trim()] = zeile.slice(i + 1).trim();
  }
  return {
    datei,
    titel: kopf.titel || "",
    datum: kopf.datum || "",
    status: kopf.status || "entwurf",
    text: m[2].trim(),
  };
}

export function beitragSchreiben({ titel, datum, status, text }) {
  const einzeilig = (s) => String(s).replace(/[\r\n]+/g, " ").trim();
  const absaetze = String(text).replace(/\r\n/g, "\n").split(/\n\s*\n/)
    .map((a) => a.trim()).filter(Boolean);
  return `---\ntitel: ${einzeilig(titel)}\ndatum: ${einzeilig(datum)}\nstatus: ${status}\n---\n${absaetze.join("\n\n")}\n`;
}

export function slug(text) {
  return String(text).toLowerCase()
    .replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss")
    .normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "beitrag";
}

export function datumKurz(iso) {
  const [j, m, t] = iso.split("-");
  return `${t}.${m}.${j}`;
}

export function datumLang(iso) {
  const [j, m, t] = iso.split("-").map(Number);
  return `${t}. ${MONATE[m - 1]} ${j}`;
}

export function istDatum(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const d = new Date(iso + "T12:00:00Z");
  return !isNaN(d) && d.toISOString().slice(0, 10) === iso;
}

export function termineLesen(text) {
  const liste = JSON.parse(text);
  if (!Array.isArray(liste)) throw new Error("termine.json ist keine Liste");
  return liste.map((t) => ({ datum: t.datum || "", anzeige: t.anzeige || "", titel: t.titel || "", info: t.info || "" }));
}

export function termineSchreiben(liste) {
  const sortiert = [...liste].sort((a, b) => a.datum.localeCompare(b.datum));
  const sauber = sortiert.map((t) => ({
    datum: t.datum,
    anzeige: t.anzeige.trim() || datumKurz(t.datum),
    titel: t.titel.trim(),
    info: t.info.trim(),
  }));
  return JSON.stringify(sauber, null, 2) + "\n";
}

/** Vergleicht zwei Terminlisten: neu, entfernt, geändert (Schlüssel: Datum + Titel). */
export function termineVergleichen(alt, neu) {
  const schluessel = (t) => `${t.datum}|${t.titel}`;
  const gleich = (a, b) => a.anzeige === b.anzeige && a.info === b.info;
  const altMap = new Map(alt.map((t) => [schluessel(t), t]));
  const neuMap = new Map(neu.map((t) => [schluessel(t), t]));
  const ergebnis = { neu: [], entfernt: [], geaendert: [] };
  for (const [k, t] of neuMap) {
    if (!altMap.has(k)) ergebnis.neu.push(t);
    else if (!gleich(altMap.get(k), t)) ergebnis.geaendert.push({ alt: altMap.get(k), neu: t });
  }
  for (const [k, t] of altMap) if (!neuMap.has(k)) ergebnis.entfernt.push(t);
  return ergebnis;
}

export function zeitstempel(d = new Date()) {
  const z = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`;
}

/** Name der einreichenden Person steht in der Beschreibung des Pull Requests. */
export function einreicherAus(body) {
  const m = /Eingereicht von:\s*(.+)/.exec(body || "");
  return m ? m[1].trim() : "";
}

// ---------- GitHub ----------

export class GitHubFehler extends Error {
  constructor(status, nachricht) { super(nachricht); this.status = status; }
}

/**
 * Kleiner Client für die GitHub-REST-API.
 * anfrage(methode, pfad, daten) muss { status, json } liefern; im Browser per fetch.
 */
export class GitHub {
  constructor(anfrage, repo = REPO) {
    this.anfrage = anfrage;
    this.repo = repo;
    this.basis = `/repos/${repo.owner}/${repo.name}`;
  }

  static mitToken(token, repo = REPO) {
    return new GitHub(async (methode, pfad, daten) => {
      const antwort = await fetch("https://api.github.com" + pfad, {
        method: methode,
        cache: "no-store",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2022-11-28",
          ...(daten ? { "Content-Type": "application/json" } : {}),
        },
        body: daten ? JSON.stringify(daten) : undefined,
      });
      const text = await antwort.text();
      return { status: antwort.status, json: text ? JSON.parse(text) : null };
    }, repo);
  }

  async rufe(methode, pfad, daten, erlaubt = []) {
    const { status, json } = await this.anfrage(methode, pfad, daten);
    if (status >= 400 && !erlaubt.includes(status)) {
      throw new GitHubFehler(status, (json && json.message) || `GitHub antwortet mit ${status}`);
    }
    return { status, json };
  }

  async wer() {
    const { json } = await this.rufe("GET", "/user");
    return json.login;
  }

  async pruefeZugriff() {
    const { json } = await this.rufe("GET", this.basis);
    return json.permissions || {};
  }

  async datei(pfad, ref = this.repo.branch) {
    const { status, json } = await this.rufe("GET",
      `${this.basis}/contents/${encodeURI(pfad)}?ref=${encodeURIComponent(ref)}`, null, [404]);
    if (status === 404) return null;
    return { inhalt: base64Dekodieren(json.content), sha: json.sha };
  }

  async ordner(pfad, ref = this.repo.branch) {
    const { json } = await this.rufe("GET", `${this.basis}/contents/${encodeURI(pfad)}?ref=${encodeURIComponent(ref)}`);
    return json.filter((e) => e.type === "file");
  }

  async beitraege() {
    const dateien = (await this.ordner(PFAD_BEITRAEGE)).filter((e) => e.name.endsWith(".md"));
    const liste = await Promise.all(dateien.map(async (e) => {
      const d = await this.datei(e.path);
      return { ...beitragLesen(d.inhalt, e.name), pfad: e.path, sha: d.sha };
    }));
    return liste.sort((a, b) => b.datum.localeCompare(a.datum));
  }

  async termine() {
    const d = await this.datei(PFAD_TERMINE);
    return { liste: termineLesen(d.inhalt), sha: d.sha };
  }

  /**
   * Reicht eine Änderung zur Freigabe ein: neuer Zweig, Commits, Pull Request.
   * aenderungen: [{ pfad, inhalt }] zum Schreiben oder [{ pfad, loeschen: true }].
   */
  async einreichen({ titel, beschreibung, name, aenderungen }) {
    const { json: ref } = await this.rufe("GET", `${this.basis}/git/ref/heads/${this.repo.branch}`);
    const zweig = `aenderung/${zeitstempel()}-${slug(titel)}`;
    await this.rufe("POST", `${this.basis}/git/refs`, { ref: `refs/heads/${zweig}`, sha: ref.object.sha });
    try {
      for (const a of aenderungen) {
        const vorhanden = await this.datei(a.pfad, zweig);
        const nachricht = `${titel} (von ${name})`;
        if (a.loeschen) {
          if (vorhanden) await this.rufe("DELETE", `${this.basis}/contents/${encodeURI(a.pfad)}`,
            { message: nachricht, sha: vorhanden.sha, branch: zweig });
        } else {
          await this.rufe("PUT", `${this.basis}/contents/${encodeURI(a.pfad)}`, {
            message: nachricht, content: base64Kodieren(a.inhalt), branch: zweig,
            ...(vorhanden ? { sha: vorhanden.sha } : {}),
          });
        }
      }
      const { json: pr } = await this.rufe("POST", `${this.basis}/pulls`, {
        title: titel, head: zweig, base: this.repo.branch,
        body: `${beschreibung}\n\nEingereicht von: ${name}\n\n_Über die Bearbeitungsseite eingereicht. Geht erst online, wenn jemand freigibt._`,
      });
      return pr;
    } catch (fehler) {
      await this.zweigLoeschen(zweig);
      throw fehler;
    }
  }

  async offeneFreigaben() {
    const { json } = await this.rufe("GET", `${this.basis}/pulls?state=open&base=${this.repo.branch}&per_page=50`);
    return json;
  }

  async freigabeDetails(pr) {
    const { json: dateien } = await this.rufe("GET", `${this.basis}/pulls/${pr.number}/files?per_page=100`);
    return Promise.all(dateien.map(async (f) => {
      const neu = f.status === "removed" ? null : await this.datei(f.filename, pr.head.sha);
      const alt = f.status === "added" ? null : await this.datei(f.filename, this.repo.branch);
      return { pfad: f.filename, status: f.status, alt: alt && alt.inhalt, neu: neu && neu.inhalt };
    }));
  }

  async freigeben(pr, name) {
    const { status, json } = await this.rufe("PUT", `${this.basis}/pulls/${pr.number}/merge`, {
      merge_method: "squash", commit_title: `${pr.title} (freigegeben von ${name})`,
    }, [405, 409]);
    if (status === 405 || status === 409) {
      throw new GitHubFehler(status, "Diese Änderung passt nicht mehr zum aktuellen Stand der Website, " +
        "vermutlich wurde inzwischen etwas anderes freigegeben. Bitte ablehnen und neu eintragen.");
    }
    await this.zweigLoeschen(pr.head.ref);
    return json;
  }

  async ablehnen(pr, name, grund = "") {
    await this.rufe("POST", `${this.basis}/issues/${pr.number}/comments`,
      { body: `Abgelehnt von ${name}${grund ? `: ${grund}` : "."}` });
    await this.rufe("PATCH", `${this.basis}/pulls/${pr.number}`, { state: "closed" });
    await this.zweigLoeschen(pr.head.ref);
  }

  async zweigLoeschen(zweig) {
    if (!zweig.startsWith("aenderung/")) return;
    await this.rufe("DELETE", `${this.basis}/git/refs/heads/${encodeURI(zweig)}`, null, [404, 422]);
  }
}
