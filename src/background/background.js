"use strict";

/* Gestion des raccourcis clavier (browser.commands). */
browser.commands.onCommand.addListener(async (command, commandTab) => {
  const domains = await DS.load();
  if (!domains.length) {
    browser.runtime.openOptionsPage();
    return;
  }

  let target;
  const slot = /^redirect-(\d+)$/.exec(command);
  if (slot) {
    target = domains[Number(slot[1]) - 1];
  } else if (command === "redirect-next" || command === "redirect-prev") {
    const tab = commandTab || (await DS.activeTab());
    const current = DS.indexOfUrl(domains, tab ? tab.url : "");
    const step = command === "redirect-next" ? 1 : -1;
    const start = current === -1 ? (step === 1 ? -1 : 0) : current;
    target = domains[(start + step + domains.length) % domains.length];
  }

  if (target) await DS.redirect(target, { tab: commandTab });
});
