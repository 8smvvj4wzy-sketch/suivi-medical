# Aphélie

Simulateur de vol spatial en monde ouvert, dans le navigateur : Système solaire à l'échelle réelle, étoiles réelles et inventées, atterrissages sans chargement, marche, extraction, colonies, terraformation, hyperespace.

Lancer en local : `python3 -m http.server` dans ce dossier, puis ouvrir http://localhost:8000 (three.js est chargé depuis jsDelivr).

| Fichier | Rôle |
|---|---|
| `donnees.js` | Astres, lieux réels, étoiles, modules de colonie |
| `planete.js` | Relief, atmosphère, mers, nuages, anneaux |
| `espace.js` | Ciel, étoiles, trous noirs, galaxie, vaisseau et modèles 3D |
| `villes.js` | Villes de la Terre, bâtiments, monuments |
| `vie.js` | Habitants, animaux, véhicules, missions, commerces, stations, ombres, nuages vus du sol |
| `jeu.js` | Pilotage, marche, colonies, cartes, sons, sauvegarde |
| `tex/` | Cartes des astres |

Touches : souris orienter, Z/W et S gaz, Q/A et D roulis, Espace et C monter/descendre, Maj boost, N navigation, T pilote auto, H hyperespace, G se poser ou s'amarrer, E sortir et agir (parler, conduire, entrer, acheter), R rover, B bâtir, V vue, L lampe, I affichage (épuré, complet, écran nu), 1 à 4 vitesse du temps.

## Réel ou imaginé
Tailles, distances, orbites et couleurs des astres du Système solaire suivent les données réelles. La Terre utilise un relief mesuré (assez grossier). Le relief fin des autres mondes est généré, avec les grands cratères et volcans connus à leur place. Titan et Titania n'ont pas de carte photographique ici. L'apparence de toutes les exoplanètes est imaginée, de même que la plupart des étoiles hors du voisinage du Soleil.

Les 130 375 villes et villages de la Terre ont leur position et leur population réelles. Leur plan, leurs rues et leurs bâtiments sont générés d'après leur taille et leur pays : ce ne sont pas les vraies rues, et l'emprise d'une ville est un disque. À Paris, la Seine suit son vrai tracé simplifié, et les grands monuments sont à leur place. Londres, New York, Tokyo, Dubaï, Rome et Gizeh ont aussi un monument à sa vraie position.

La Station spatiale internationale, Tiangong et Hubble ont leur vraie altitude, leur vraie inclinaison et leurs dimensions approchées, mais pas leur position en direct ; leur intérieur est simplifié. Les stations en anneau (« ports » et comptoirs) sont imaginaires. Les habitants, missions et prix aussi.

## Sources
- Villes : GeoNames (CC BY 4.0), via le paquet all-the-cities (MIT), fichier `tex/villes.json`.
- Mercure, Mars, Jupiter, Saturne, Uranus, Neptune : Solar System Scope (INOVE), CC BY 4.0, d'après la NASA ; images redimensionnées.
- Terre : NASA Blue Marble (R. Stöckli) ; relief, nuit, eau et nuages via three-globe (MIT).
- Vénus : NASA/USGS Magellan. Lune : NASA SVS, CGI Moon Kit.
- Lunes, Pluton, Charon, Cérès, Vesta, Phobos, Déimos : mosaïques NASA/JPL/USGS (domaine public) via `@johnmorrisdotca/wakusei-planets` ; certaines zones jamais photographiées y sont reconstituées.
- Étoiles : d3-celestial. Copyright (c) 2015, Olaf Frohn. All rights reserved. Licence BSD 3-Clause ; données redistribuées telles quelles, sans garantie : https://github.com/ofrohn/d3-celestial/blob/master/LICENSE
- three.js (MIT).
