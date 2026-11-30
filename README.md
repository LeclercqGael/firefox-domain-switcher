# Domain Switcher — extension Firefox

Redirige l'onglet courant vers un autre domaine enregistré (`http(s)://hôte:port`)
en **conservant le chemin, la query string et le hash**.

Exemple : depuis `https://prod.example.com/clients/42?tab=1`, un clic sur
`http://localhost:8080` ouvre `http://localhost:8080/clients/42?tab=1`.

## Fonctionnalités

- Enregistrement de domaines au format `[http|https]://[hôte]:[port]`
  (le même hôte peut être enregistré plusieurs fois avec des ports différents).
- Libellé et couleur optionnels pour chaque domaine, ordre modifiable.
- Popup (icône de la barre d'outils) : clic pour rediriger, Ctrl/clic milieu pour ouvrir
  dans un nouvel onglet, touches `1`–`9` pour aller vite. Le domaine courant est mis en évidence.
- Synchronisation via Firefox Sync (`storage.sync`), import/export JSON.

## Raccourcis clavier

| Action | Raccourci par défaut |
| --- | --- |
| Ouvrir la popup | `Alt+Shift+D` |
| Domaine suivant / précédent | `Alt+Shift+N` / `Alt+Shift+P` |
| Domaine n°1 à n°4 | `Alt+Shift+J`, `K`, `L`, `M` |
| Domaine n°5 à n°9 | non définis (à configurer) |

Les raccourcis se modifient dans la page d'options de l'extension
(ou dans `about:addons` → ⚙ → *Gérer les raccourcis d'extensions*).
Les numéros correspondent à la position du domaine dans la liste.

> ⚠️ Évitez les raccourcis avec chiffres sur un clavier AZERTY : `Alt+Shift+1` y équivaut à
> `Alt+1`, raccourci natif de Firefox pour aller au 1er onglet. Évitez aussi `Ctrl+Alt+…` (= AltGr).

## Développement

```bash
npm install
npm start        # lance Firefox avec l'extension chargée (web-ext run)
npm test         # tests unitaires de la logique de redirection
npm run lint     # web-ext lint
npm run build    # génère le .zip dans dist/
```

Installation manuelle temporaire : `about:debugging#/runtime/this-firefox` →
*Charger un module complémentaire temporaire* → sélectionner `src/manifest.json`.

Pour une installation permanente, l'extension doit être signée via
[addons.mozilla.org](https://addons.mozilla.org/developers/) (distribution « non listée » possible).
