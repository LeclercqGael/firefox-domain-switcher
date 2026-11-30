"use strict";

const $ = (id) => document.getElementById(id);
let domains = [];
let editingId = null;

function showError(msg) {
  $("error").textContent = msg || "";
  $("error").hidden = !msg;
}

function btn(text, onClick, cls = "small") {
  const b = document.createElement("button");
  b.type = "button";
  b.className = cls;
  b.textContent = text;
  b.addEventListener("click", onClick);
  return b;
}

async function persist() {
  await DS.save(domains);
  render();
}

function resetForm() {
  editingId = null;
  $("form").reset();
  $("f-color").value = "#4299e1";
  $("f-submit").textContent = "Ajouter";
  $("f-cancel").hidden = true;
}

function render() {
  const tbody = document.querySelector("#table tbody");
  tbody.replaceChildren();
  $("empty").hidden = domains.length > 0;
  $("table").hidden = domains.length === 0;

  domains.forEach((d, i) => {
    const tr = document.createElement("tr");
    const cells = [
      String(i + 1),
      null,
      d.label || "",
      DS.displayOf(d)
    ];
    cells.forEach((v, c) => {
      const td = document.createElement("td");
      if (c === 1) {
        const dot = document.createElement("span");
        dot.className = "dot";
        dot.style.background = d.color || "#a0aec0";
        td.append(dot);
      } else {
        td.textContent = v;
      }
      if (c === 3) td.className = "mono";
      tr.append(td);
    });

    const actions = document.createElement("td");
    actions.className = "actions";
    actions.append(
      btn("↑", () => move(i, -1)),
      btn("↓", () => move(i, 1)),
      btn("Modifier", () => edit(d)),
      btn("Supprimer", () => remove(d.id), "small danger")
    );
    tr.append(actions);
    tbody.append(tr);
  });
}

function move(i, delta) {
  const j = i + delta;
  if (j < 0 || j >= domains.length) return;
  [domains[i], domains[j]] = [domains[j], domains[i]];
  persist();
}

function edit(d) {
  editingId = d.id;
  $("f-origin").value = DS.displayOf(d);
  $("f-label").value = d.label || "";
  $("f-color").value = d.color || "#4299e1";
  $("f-submit").textContent = "Enregistrer";
  $("f-cancel").hidden = false;
  $("f-origin").focus();
}

function remove(id) {
  const d = domains.find((x) => x.id === id);
  if (d && confirm(`Supprimer ${d.label || DS.displayOf(d)} ?`)) {
    domains = domains.filter((x) => x.id !== id);
    if (editingId === id) resetForm();
    persist();
  }
}

$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  showError("");
  let parsed;
  try {
    parsed = DS.parseOrigin($("f-origin").value);
  } catch (err) {
    showError(err.message);
    return;
  }
  const entry = { ...parsed, label: $("f-label").value.trim(), color: $("f-color").value };
  const origin = DS.originOf(entry);
  const dup = domains.find((d) => d.id !== editingId && DS.originOf(d) === origin);
  if (dup) {
    showError(`${origin} est déjà enregistré.`);
    return;
  }
  if (editingId) {
    domains = domains.map((d) => (d.id === editingId ? { ...d, ...entry } : d));
  } else {
    domains.push({ id: DS.newId(), ...entry });
  }
  resetForm();
  persist();
});
$("f-cancel").addEventListener("click", resetForm);

$("export").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(domains, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "domain-switcher.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});

$("import").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error("Le fichier doit contenir un tableau.");
    const imported = data.map((d) => {
      const p = DS.parseOrigin(`${d.protocol || "https"}://${d.host}${d.port ? ":" + d.port : ""}`);
      return { id: DS.newId(), ...p, label: String(d.label || ""), color: d.color || "#4299e1" };
    });
    const known = new Set(domains.map(DS.originOf));
    const added = imported.filter((d) => !known.has(DS.originOf(d)) && known.add(DS.originOf(d)));
    domains = domains.concat(added);
    showError("");
    await persist();
    alert(`${added.length} domaine(s) importé(s).`);
  } catch (err) {
    showError("Import impossible : " + err.message);
  }
});

/* ---------- Raccourcis clavier ---------- */

let shortcutsRenderId = 0;

async function renderShortcuts() {
  const renderId = ++shortcutsRenderId;
  const tbody = document.querySelector("#shortcuts tbody");
  const commands = await browser.commands.getAll();
  // Un rendu plus récent a été lancé pendant l'attente : on abandonne celui-ci.
  if (renderId !== shortcutsRenderId) return;
  const rows = [];
  const order = (n) => (n === "_execute_action" ? 0 : n === "redirect-next" ? 1 : n === "redirect-prev" ? 2 : 3 + Number(n.split("-")[1]));
  commands.sort((a, b) => order(a.name) - order(b.name));

  for (const cmd of commands) {
    const tr = document.createElement("tr");
    const tdName = document.createElement("td");
    let desc = cmd.description || cmd.name;
    const m = /^redirect-(\d+)$/.exec(cmd.name);
    if (m) {
      const d = domains[Number(m[1]) - 1];
      desc += d ? ` — ${d.label || DS.displayOf(d)}` : " — (aucun)";
    }
    tdName.textContent = desc;

    const tdInput = document.createElement("td");
    const input = document.createElement("input");
    input.value = cmd.shortcut || "";
    input.placeholder = "non défini";
    input.addEventListener("keydown", (e) => captureShortcut(e, input));
    tdInput.append(input);

    const tdAct = document.createElement("td");
    tdAct.className = "actions";
    const status = document.createElement("span");
    tdAct.append(
      btn("Appliquer", async () => {
        try {
          await browser.commands.update({ name: cmd.name, shortcut: input.value.trim() });
          status.className = "ok";
          status.textContent = "✓";
        } catch (err) {
          status.className = "error";
          status.textContent = " " + err.message;
        }
      }),
      btn("Défaut", async () => {
        await browser.commands.reset(cmd.name);
        renderShortcuts();
      }),
      status
    );
    tr.append(tdName, tdInput, tdAct);
    rows.push(tr);
  }
  tbody.replaceChildren(...rows);
}

/** Convertit une combinaison de touches pressée en chaîne compatible browser.commands. */
function captureShortcut(e, input) {
  if (e.key === "Tab") return;
  e.preventDefault();
  if (e.key === "Backspace" || e.key === "Delete") {
    input.value = "";
    return;
  }
  const keyMap = {
    ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right",
    " ": "Space", ",": "Comma", ".": "Period", PageUp: "PageUp", PageDown: "PageDown",
    Home: "Home", End: "End", Insert: "Insert"
  };
  let key = keyMap[e.key];
  if (!key) {
    if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3);
    else if (/^Digit\d$/.test(e.code)) key = e.code.slice(5);
    else if (/^F\d{1,2}$/.test(e.key)) key = e.key;
  }
  if (!key) return; // touche modificatrice seule ou non supportée
  const parts = [];
  if (e.ctrlKey) parts.push("Ctrl");
  if (e.altKey) parts.push("Alt");
  if (e.shiftKey) parts.push("Shift");
  parts.push(key);
  input.value = parts.join("+");
}

/* ---------- Init ---------- */

(async () => {
  domains = await DS.load();
  render();
  renderShortcuts();
  browser.storage.onChanged.addListener(async (changes, area) => {
    if (area === "sync" && changes[DS.STORAGE_KEY]) {
      domains = await DS.load();
      render();
      renderShortcuts();
    }
  });
})();
