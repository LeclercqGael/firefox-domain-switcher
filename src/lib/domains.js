/* Logique partagée : stockage des domaines et calcul des redirections. */
"use strict";

const DS = (() => {
  const STORAGE_KEY = "domains";

  /**
   * Parse une saisie du type "https://host:8443" ou "host:8080".
   * Retourne { protocol, host, port } ou lance une erreur.
   */
  function parseOrigin(input) {
    let raw = String(input || "").trim();
    if (!raw) throw new Error("Adresse vide");
    if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(raw)) raw = "https://" + raw;
    let url;
    try {
      url = new URL(raw);
    } catch {
      throw new Error("Adresse invalide : " + input);
    }
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new Error("Seuls http et https sont supportés");
    }
    return {
      protocol: url.protocol.replace(":", ""),
      host: url.hostname,
      port: url.port // "" si port par défaut
    };
  }

  /** Origine normalisée d'un domaine enregistré (ports par défaut retirés). */
  function originOf(domain) {
    const port = domain.port ? ":" + domain.port : "";
    return new URL(`${domain.protocol}://${domain.host}${port}`).origin;
  }

  function displayOf(domain) {
    return `${domain.protocol}://${domain.host}${domain.port ? ":" + domain.port : ""}`;
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  async function load() {
    const data = await browser.storage.sync.get(STORAGE_KEY);
    return Array.isArray(data[STORAGE_KEY]) ? data[STORAGE_KEY] : [];
  }

  async function save(domains) {
    await browser.storage.sync.set({ [STORAGE_KEY]: domains });
  }

  /** Index du domaine correspondant à l'URL donnée, ou -1. */
  function indexOfUrl(domains, url) {
    let origin;
    try {
      origin = new URL(url).origin;
    } catch {
      return -1;
    }
    return domains.findIndex((d) => originOf(d) === origin);
  }

  /** Construit l'URL cible : même chemin / query / hash sur une autre origine. */
  function buildTarget(currentUrl, domain) {
    const target = new URL(originOf(domain));
    try {
      const cur = new URL(currentUrl);
      if (cur.protocol === "http:" || cur.protocol === "https:") {
        target.pathname = cur.pathname;
        target.search = cur.search;
        target.hash = cur.hash;
      }
    } catch {
      /* URL courante non exploitable (about:, etc.) : on ouvre la racine. */
    }
    return target.href;
  }

  async function activeTab() {
    const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
    return tab;
  }

  /** Redirige l'onglet actif (ou en ouvre un nouveau) vers le domaine. */
  async function redirect(domain, { newTab = false, tab: givenTab } = {}) {
    // Firefox 126+ fournit l'onglet ayant reçu le raccourci : on l'utilise en priorité.
    const tab = givenTab || (await activeTab());
    const url = buildTarget(tab ? tab.url : "", domain);
    if (newTab || !tab) {
      await browser.tabs.create({ url, index: tab ? tab.index + 1 : undefined });
    } else {
      await browser.tabs.update(tab.id, { url });
    }
  }

  return { STORAGE_KEY, parseOrigin, originOf, displayOf, newId, load, save, indexOfUrl, buildTarget, activeTab, redirect };
})();

if (typeof module !== "undefined") module.exports = DS;
