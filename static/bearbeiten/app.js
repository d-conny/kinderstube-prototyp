// Oberfläche der Bearbeitungsseite. Logik und GitHub-Zugriff stehen in kern.js.
import {
  GitHub, REPO, PFAD_BEITRAEGE, PFAD_TERMINE, beitragLesen, beitragSchreiben, slug,
  datumKurz, datumLang, istDatum, termineLesen, termineSchreiben, termineVergleichen, einreicherAus,
} from "./kern.js";

const $ = (id) => document.getElementById(id);
const SPEICHER = { token: "kinderstube.token", name: "kinderstube.name" };
let gh = null;
let name = "";
let beitraege = [];
let termineStand = { liste: [], sha: "" };
let termineArbeit = [];
let bearbeiteterBeitrag = null;

// ---------- Hilfen ----------

function el(tag, attrs = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) e.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kinder.flat()) if (k != null) e.append(k);
  return e;
}

function melden(text, art = "") {
  const m = $("meldung");
  m.textContent = text;
  m.className = "meldung " + art;
  m.hidden = !text;
  if (text) m.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function fehlerText(f) {
  if (f.status === 401) return "Der Zugangsschlüssel ist ungültig oder abgelaufen. Bitte abmelden und neu anmelden.";
  if (f.status === 403 || f.status === 404) return "Mit diesem Zugangsschlüssel fehlen Rechte für das Website-Repository (Contents und Pull requests: Read and write).";
  if (f instanceof TypeError) return "Keine Verbindung zu GitHub. Bitte Internetverbindung prüfen.";
  return f.message || String(f);
}

async function beschaeftigt(knopf, arbeit) {
  const alt = knopf && knopf.textContent;
  if (knopf) { knopf.disabled = true; knopf.textContent = "Einen Moment …"; }
  try { return await arbeit(); }
  catch (f) { melden(fehlerText(f), "fehler"); return undefined; }
  finally { if (knopf) { knopf.disabled = false; knopf.textContent = alt; } }
}

function karte(b) {
  return el("article", { class: "karte" },
    el("span", { class: "datum" }, b.datum && istDatum(b.datum) ? datumLang(b.datum) : "Datum fehlt"),
    el("h3", {}, b.titel || "Überschrift"),
    ...String(b.text || "").split(/\n\s*\n/).filter((a) => a.trim()).map((a) => el("p", {}, a.trim())));
}

function heute() { return new Date().toISOString().slice(0, 10); }

// ---------- Anmelden ----------

function tokenLink() {
  const p = new URLSearchParams({
    name: "Kinderstube Website bearbeiten",
    description: "Bearbeitungsseite der Kinderstube-Website: nur Inhalte und Freigaben",
    target_name: REPO.owner, expires_in: "366", contents: "write", pull_requests: "write",
  });
  $("token-link").href = "https://github.com/settings/personal-access-tokens/new?" + p;
}

async function anmelden(token, n, knopf) {
  const versuch = GitHub.mitToken(token);
  const ok = await beschaeftigt(knopf, async () => {
    const rechte = await versuch.pruefeZugriff();
    if (!rechte.push) throw Object.assign(new Error(), { status: 403 });
    return true;
  });
  if (!ok) return false;
  gh = versuch; name = n;
  localStorage.setItem(SPEICHER.token, token);
  localStorage.setItem(SPEICHER.name, n);
  $("anmelden").hidden = true; $("arbeit").hidden = false; $("wer").hidden = false;
  $("wer-name").textContent = `Angemeldet als ${n}`;
  melden("");
  await Promise.all([ladeBeitraege(), ladeTermine(), ladeFreigaben()]);
  return true;
}

function abmelden() {
  localStorage.removeItem(SPEICHER.token);
  gh = null;
  $("arbeit").hidden = true; $("wer").hidden = true; $("anmelden").hidden = false;
  $("f-token").value = "";
  melden("Abgemeldet. Der Zugangsschlüssel ist aus diesem Browser gelöscht.", "ok");
}

// ---------- Reiter ----------

function zeigeReiter(id) {
  for (const t of ["beitraege", "termine", "freigaben"]) {
    $("tab-" + t).setAttribute("aria-selected", String(t === id));
    $("p-" + t).hidden = t !== id;
  }
  if (id === "freigaben") ladeFreigaben();
}

// ---------- Neuigkeiten ----------

async function ladeBeitraege() {
  await beschaeftigt(null, async () => {
    beitraege = await gh.beitraege();
    const liste = $("beitrag-liste");
    liste.replaceChildren(...beitraege.map((b) => el("div", { class: "eintrag" },
      el("div", { class: "info" },
        el("b", {}, b.titel),
        b.status !== "veröffentlicht" ? el("span", { class: "marke-status" }, "nicht sichtbar") : null,
        el("p", {}, `${istDatum(b.datum) ? datumLang(b.datum) : b.datum} · ${b.text.slice(0, 110)}${b.text.length > 110 ? " …" : ""}`)),
      el("div", { class: "aktionen" },
        el("button", { type: "button", class: "knopf-klein", onclick: () => beitragOeffnen(b) }, "Bearbeiten"),
        el("button", { type: "button", class: "knopf-klein gefahr", onclick: (e) => beitragLoeschen(b, e.currentTarget) }, "Löschen")))));
    if (!beitraege.length) liste.append(el("p", {}, "Noch keine Neuigkeiten."));
  });
}

function beitragOeffnen(b) {
  bearbeiteterBeitrag = b || null;
  $("beitrag-form-titel").textContent = b ? "Neuigkeit bearbeiten" : "Neue Neuigkeit";
  $("b-titel").value = b ? b.titel : "";
  $("b-datum").value = b ? b.datum : heute();
  $("b-text").value = b ? b.text : "";
  $("b-sichtbar").checked = b ? b.status === "veröffentlicht" : true;
  $("beitrag-form").hidden = false;
  beitragVorschau();
  $("b-titel").focus();
}

function beitragVorschau() {
  const neu = karte({ titel: $("b-titel").value, datum: $("b-datum").value, text: $("b-text").value });
  neu.id = "b-vorschau";
  $("b-vorschau").replaceWith(neu);
}

async function beitragEinreichen(ev) {
  ev.preventDefault();
  const b = {
    titel: $("b-titel").value.trim(), datum: $("b-datum").value, text: $("b-text").value.trim(),
    status: $("b-sichtbar").checked ? "veröffentlicht" : "entwurf",
  };
  if (!istDatum(b.datum)) return melden("Bitte ein gültiges Datum wählen.", "fehler");
  const pfad = bearbeiteterBeitrag ? bearbeiteterBeitrag.pfad : `${PFAD_BEITRAEGE}/${b.datum}-${slug(b.titel)}.md`;
  if (!bearbeiteterBeitrag && beitraege.some((x) => x.pfad === pfad)) {
    return melden("Am selben Tag gibt es schon eine Neuigkeit mit dieser Überschrift.", "fehler");
  }
  const knopf = ev.submitter || ev.target.querySelector("[type=submit]");
  const pr = await beschaeftigt(knopf, () => gh.einreichen({
    titel: `${bearbeiteterBeitrag ? "Neuigkeit ändern" : "Neue Neuigkeit"}: ${b.titel}`,
    beschreibung: `${b.datum}: ${b.titel}`,
    name, aenderungen: [{ pfad, inhalt: beitragSchreiben(b) }],
  }));
  if (!pr) return;
  $("beitrag-form").hidden = true;
  melden("Eingereicht. Die Neuigkeit geht online, sobald jemand sie unter „Freigaben“ freigibt.", "ok");
  ladeFreigaben();
}

async function beitragLoeschen(b, knopf) {
  if (knopf.dataset.sicher !== "ja") {
    knopf.dataset.sicher = "ja"; knopf.textContent = "Wirklich löschen?";
    setTimeout(() => { knopf.dataset.sicher = ""; knopf.textContent = "Löschen"; }, 5000);
    return;
  }
  const pr = await beschaeftigt(knopf, () => gh.einreichen({
    titel: `Neuigkeit löschen: ${b.titel}`, beschreibung: `Löschen: ${b.titel} (${b.datum})`,
    name, aenderungen: [{ pfad: b.pfad, loeschen: true }],
  }));
  if (pr) { melden("Löschung eingereicht. Sie wird wirksam, sobald jemand sie freigibt.", "ok"); ladeFreigaben(); }
}

// ---------- Termine ----------

async function ladeTermine() {
  await beschaeftigt(null, async () => {
    termineStand = await gh.termine();
    termineArbeit = termineStand.liste.map((t) => ({ ...t }));
    zeigeTermine();
  });
}

function termineGeaendert() {
  const vergleich = termineVergleichen(termineStand.liste,
    termineLesen(termineSchreiben(termineArbeit.filter((t) => istDatum(t.datum) && t.titel.trim()))));
  return vergleich;
}

function zeigeTermine() {
  const altSchluessel = new Map(termineStand.liste.map((t) => [`${t.datum}|${t.titel}`, t]));
  $("termin-liste").replaceChildren(...termineArbeit.map((t, i) => {
    const alt = altSchluessel.get(`${t.datum}|${t.titel}`);
    const zustand = !alt ? "neu" : (alt.anzeige !== t.anzeige || alt.info !== t.info) ? "geaendert" : "";
    const feld = (beschriftung, schluessel, attrs = {}) => el("label", {}, beschriftung,
      el("input", { value: t[schluessel], ...attrs, oninput: (e) => {
        t[schluessel] = e.target.value;
        if (schluessel === "datum") {
          const anzeige = e.target.closest(".termin-zeile").querySelectorAll("input")[1];
          anzeige.placeholder = istDatum(t.datum) ? datumKurz(t.datum) : "";
        }
        termineStatus();
      } }));
    return el("div", { class: "termin-zeile " + zustand },
      feld("Datum", "datum", { type: "date", required: true }),
      feld("Anzeige (optional)", "anzeige", { placeholder: istDatum(t.datum) ? datumKurz(t.datum) : "" }),
      feld("Was", "titel", { required: true }),
      feld("Info", "info"),
      el("button", { type: "button", class: "knopf-klein gefahr", "aria-label": `Termin ${t.titel} entfernen`,
        onclick: () => { termineArbeit.splice(i, 1); zeigeTermine(); } }, "Entfernen"));
  }));
  termineStatus();
}

function termineStatus() {
  const v = termineGeaendert();
  const anzahl = v.neu.length + v.entfernt.length + v.geaendert.length;
  const unvollstaendig = termineArbeit.some((t) => !istDatum(t.datum) || !t.titel.trim());
  $("termine-einreichen").disabled = anzahl === 0 || unvollstaendig;
  $("termine-zuruecksetzen").disabled = anzahl === 0 && termineArbeit.length === termineStand.liste.length;
  const box = $("termin-aenderungen");
  box.hidden = anzahl === 0 && !unvollstaendig;
  box.replaceChildren(
    el("b", {}, unvollstaendig ? "Bitte bei jedem Termin Datum und „Was“ ausfüllen." : `${anzahl} Änderung${anzahl === 1 ? "" : "en"}:`),
    aenderungsListe(v));
}

function aenderungsListe(v) {
  const t = (x) => `${x.anzeige || datumKurz(x.datum)} ${x.titel}`;
  return el("ul", {},
    ...v.neu.map((x) => el("li", { class: "plus" }, "Neu: " + t(x))),
    ...v.geaendert.map((x) => el("li", {}, `Geändert: ${t(x.neu)}` + (x.alt.info !== x.neu.info ? ` (Info: „${x.neu.info}“)` : ""))),
    ...v.entfernt.map((x) => el("li", { class: "minus" }, "Entfernt: " + t(x))));
}

async function termineEinreichen(ev) {
  const v = termineGeaendert();
  const teile = [...v.neu.map((x) => "neu: " + x.titel), ...v.geaendert.map((x) => "geändert: " + x.neu.titel),
    ...v.entfernt.map((x) => "entfernt: " + x.titel)];
  const pr = await beschaeftigt(ev.currentTarget, () => gh.einreichen({
    titel: `Termine: ${teile.join(", ").slice(0, 80)}`, beschreibung: teile.map((x) => "- " + x).join("\n"),
    name, aenderungen: [{ pfad: PFAD_TERMINE, inhalt: termineSchreiben(termineArbeit) }],
  }));
  if (!pr) return;
  melden("Termine eingereicht. Sie gehen online, sobald jemand sie unter „Freigaben“ freigibt.", "ok");
  termineArbeit = termineStand.liste.map((t) => ({ ...t }));
  zeigeTermine();
  ladeFreigaben();
}

// ---------- Freigaben ----------

async function ladeFreigaben() {
  if (!gh) return;
  await beschaeftigt(null, async () => {
    const offen = await gh.offeneFreigaben();
    const z = $("anzahl-freigaben");
    z.textContent = offen.length; z.hidden = offen.length === 0;
    const liste = $("freigabe-liste");
    liste.replaceChildren(...offen.map(freigabeKarte));
    if (!offen.length) liste.append(el("p", {}, "Gerade wartet nichts auf Freigabe."));
  });
}

function freigabeKarte(pr) {
  const von = einreicherAus(pr.body) || pr.user.login;
  const details = el("div", { class: "details" }, el("p", { class: "hinweis" }, "Lade Änderungen …"));
  const knopfOk = el("button", { type: "button", class: "knopf primaer" }, "Freigeben und veröffentlichen");
  const knopfNein = el("button", { type: "button", class: "knopf rahmen" }, "Ablehnen");
  const karteEl = el("div", { class: "freigabe" },
    el("div", { class: "kopfzeile" },
      el("b", {}, pr.title),
      el("span", { class: "hinweis" }, `von ${von} · ${new Date(pr.created_at).toLocaleString("de-DE", { dateStyle: "medium", timeStyle: "short" })}`)),
    von.toLowerCase() === name.toLowerCase()
      ? el("p", { class: "warnung" }, "Das hast du selbst eingereicht. Am besten gibt jemand anderes frei.") : null,
    details,
    el("div", { class: "knoepfe-reihe" }, knopfOk, knopfNein));
  knopfOk.addEventListener("click", async () => {
    const ok = await beschaeftigt(knopfOk, () => gh.freigeben(pr, name).then(() => true));
    if (ok) { melden(`Freigegeben: „${pr.title}“. Die Website ist in etwa einer Minute aktuell.`, "ok"); nachFreigabe(); }
  });
  knopfNein.addEventListener("click", async () => {
    if (knopfNein.dataset.sicher !== "ja") {
      knopfNein.dataset.sicher = "ja"; knopfNein.textContent = "Wirklich ablehnen?";
      setTimeout(() => { knopfNein.dataset.sicher = ""; knopfNein.textContent = "Ablehnen"; }, 5000);
      return;
    }
    const ok = await beschaeftigt(knopfNein, () => gh.ablehnen(pr, name).then(() => true));
    if (ok) { melden(`Abgelehnt: „${pr.title}“. Auf der Website ändert sich nichts.`, "ok"); ladeFreigaben(); }
  });
  gh.freigabeDetails(pr).then((dateien) => details.replaceChildren(...dateien.map(dateiAnsicht)))
    .catch((f) => details.replaceChildren(el("p", { class: "warnung" }, fehlerText(f))));
  return karteEl;
}

function dateiAnsicht(d) {
  if (d.pfad === PFAD_TERMINE) {
    try {
      return aenderungsListe(termineVergleichen(termineLesen(d.alt || "[]"), termineLesen(d.neu || "[]")));
    } catch { return el("p", { class: "warnung" }, "Die Termin-Datei ist fehlerhaft. Bitte ablehnen."); }
  }
  if (d.pfad.startsWith(PFAD_BEITRAEGE + "/")) {
    const spalte = (etikett, text) => {
      if (!text) return el("div", {}, el("p", { class: "etikett" }, etikett), el("p", { class: "hinweis" }, "–"));
      try {
        const b = beitragLesen(text, d.pfad);
        return el("div", {}, el("p", { class: "etikett" },
          etikett + (b.status !== "veröffentlicht" ? " (nicht sichtbar)" : "")), karte(b));
      } catch { return el("p", { class: "warnung" }, "Beitrag ist fehlerhaft. Bitte ablehnen."); }
    };
    if (!d.neu) return el("div", { class: "vergleich" }, spalte("Wird gelöscht", d.alt));
    return el("div", { class: "vergleich" }, d.alt ? spalte("Bisher", d.alt) : null, spalte(d.alt ? "Neu" : "Neue Neuigkeit", d.neu));
  }
  return el("p", { class: "warnung" }, `Ändert die Datei ${d.pfad}. Das ist keine Inhaltsänderung, bitte nur nach Rücksprache freigeben.`);
}

async function nachFreigabe() {
  await Promise.all([ladeFreigaben(), ladeBeitraege(), ladeTermine()]);
}

// ---------- Start ----------

function start() {
  tokenLink();
  $("anmelde-form").addEventListener("submit", (e) => {
    e.preventDefault();
    anmelden($("f-token").value.trim(), $("f-name").value.trim(), e.submitter);
  });
  $("abmelden").addEventListener("click", abmelden);
  for (const t of ["beitraege", "termine", "freigaben"]) $("tab-" + t).addEventListener("click", () => zeigeReiter(t));
  $("neu-beitrag").addEventListener("click", () => beitragOeffnen(null));
  $("b-abbrechen").addEventListener("click", () => { $("beitrag-form").hidden = true; });
  $("beitrag-form").addEventListener("submit", beitragEinreichen);
  for (const id of ["b-titel", "b-datum", "b-text"]) $(id).addEventListener("input", beitragVorschau);
  $("neu-termin").addEventListener("click", () => {
    termineArbeit.push({ datum: heute(), anzeige: "", titel: "", info: "" });
    zeigeTermine();
    const felder = $("termin-liste").querySelectorAll("input[required]:not([type=date])");
    felder[felder.length - 1].focus();
  });
  $("termine-einreichen").addEventListener("click", termineEinreichen);
  $("termine-zuruecksetzen").addEventListener("click", () => { termineArbeit = termineStand.liste.map((t) => ({ ...t })); zeigeTermine(); });
  $("freigaben-neu-laden").addEventListener("click", ladeFreigaben);

  const token = localStorage.getItem(SPEICHER.token);
  $("f-name").value = localStorage.getItem(SPEICHER.name) || "";
  if (token) anmelden(token, $("f-name").value || "unbekannt", null).then((ok) => { if (!ok) $("anmelden").hidden = false; });
  else $("anmelden").hidden = false;
}

start();
