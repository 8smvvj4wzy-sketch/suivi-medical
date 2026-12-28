# Les Cloches d'Orvane

Jeu d'aventure 3D en monde ouvert, dans un univers original. Indépendant du carnet de
suivi présent à la racine du dépôt.

## Lancer

```
npx http-server jeu-orvane      # ou : python3 -m http.server -d jeu-orvane
```

Ouvrir ensuite l'adresse affichée. three.js 0.147 est chargé depuis jsDelivr (connexion requise).

## Fichiers

- `index.html` : interface et styles
- `monde.js` : relief, régions, villages, végétation, ciel, modèles des personnages
- `jeu.js` : joueur, ennemis (`TYPES`), dialogues et quêtes (`PNJ`), sons, carte, sauvegarde

Les noms de lieux sont en haut de `monde.js` (`REGIONS`, `CLOCHES`, `VILLAGES`).
La sauvegarde reste dans le navigateur (`localStorage`, clé `orvane-1`).
