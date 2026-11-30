"use strict";

(async () => {
  const list = document.getElementById("list");
  const [domains, tab, commands] = await Promise.all([
    DS.load(),
    DS.activeTab(),
    browser.commands.getAll()
  ]);
  const shortcuts = Object.fromEntries(commands.map((c) => [c.name, c.shortcut]));

  let currentOrigin = "";
  try { currentOrigin = new URL(tab.url).origin; } catch { /* ignore */ }
  document.getElementById("current").textContent = currentOrigin || (tab && tab.url) || "";

  const openOptions = (e) => { e.preventDefault(); browser.runtime.openOptionsPage(); window.close(); };
  document.getElementById("settings").addEventListener("click", openOptions);
  document.getElementById("add").addEventListener("click", openOptions);

  if (!domains.length) {
    document.getElementById("empty").hidden = false;
    return;
  }

  const go = async (domain, newTab) => {
    await DS.redirect(domain, { newTab });
    window.close();
  };

  const currentIndex = DS.indexOfUrl(domains, tab ? tab.url : "");

  domains.forEach((d, i) => {
    const li = document.createElement("li");
    li.tabIndex = 0;
    if (i === currentIndex) li.classList.add("active");

    const num = document.createElement("span");
    num.className = "num";
    num.textContent = i < 9 ? String(i + 1) : "";

    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = d.color || "#a0aec0";

    const text = document.createElement("div");
    text.className = "text";
    const label = document.createElement("div");
    label.className = "label";
    label.textContent = d.label || DS.displayOf(d);
    const origin = document.createElement("div");
    origin.className = "origin";
    origin.textContent = DS.displayOf(d);
    text.append(label);
    if (d.label) text.append(origin);

    const sc = document.createElement("span");
    sc.className = "shortcut";
    sc.textContent = (i < 9 && shortcuts[`redirect-${i + 1}`]) || "";

    li.append(num, dot, text, sc);
    li.addEventListener("click", (e) => go(d, e.ctrlKey || e.metaKey));
    li.addEventListener("auxclick", (e) => { if (e.button === 1) go(d, true); });
    li.addEventListener("keydown", (e) => { if (e.key === "Enter") go(d, e.ctrlKey || e.metaKey); });
    list.append(li);
  });

  document.addEventListener("keydown", (e) => {
    // e.code (touche physique) : fonctionne aussi en AZERTY, où "1" donne "&" sans Maj.
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code);
    if (digit && !e.altKey) {
      const d = domains[Number(digit[1]) - 1];
      if (d) go(d, e.ctrlKey || e.metaKey);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const items = [...list.children];
      const idx = items.indexOf(document.activeElement);
      const next = e.key === "ArrowDown" ? idx + 1 : idx - 1;
      items[(next + items.length) % items.length].focus();
    }
  });
})();
