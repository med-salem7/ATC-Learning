---
topic: mecanique-des-fluides
title: Pression, statique des fluides et relation de Bernoulli
minutes: 25
resources:
- citation: OpenStax, University Physics (manuel libre, en anglais ; non vérifié ligne à ligne)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Relier pression, masse volumique et hauteur.
- Énoncer la relation de Bernoulli avec ses conditions.
- Expliquer le principe de l'altimètre et de l'anémomètre.

## [INTRODUCTION] Introduction
L'altimètre et l'anémomètre ne mesurent ni une altitude ni une vitesse : ils mesurent des pressions. Comprendre ce lien évite bien des erreurs sur le calage altimétrique.

## [EXPLANATION] La pression dans un fluide au repos
La pression est une force par unité de surface : p = F / S, en pascals. 1 hPa = 100 Pa.

Dans un fluide au repos, la pression diminue quand on monte : Δp = −ρ · g · Δz.

L'air est compressible, donc ρ diminue aussi avec l'altitude. La formule n'est exacte que sur une petite épaisseur. Près du niveau de la mer, 1 hPa correspond à environ 8 m, soit environ 27 ft. Cette valeur augmente avec l'altitude.

## [EXPLANATION] La relation de Bernoulli
Le long d'une ligne de courant, pour un écoulement permanent, sans frottement et incompressible :

p + ½ · ρ · V² + ρ · g · z = constante

Le terme ½ρV² est la **pression dynamique**. À altitude constante, si la vitesse augmente, la pression statique diminue. La relation ne s'applique plus telle quelle aux vitesses élevées, où la compressibilité compte, ni dans la couche limite.

## [TERMINOLOGY] Vocabulaire
| Terme | Sens |
| --- | --- |
| Pression statique | Pression de l'air ambiant |
| Pression dynamique | ½ρV² |
| Pression totale | Statique + dynamique |
| Tube de Pitot | Capteur de pression totale |

## [EXAMPLE] Exemple résolu
Un altimètre est calé sur 1013 hPa alors que la pression au niveau de la mer est de 1003 hPa.

L'écart est de 10 hPa, soit environ 10 × 27 = 270 ft. La pression réelle est plus basse que le calage : l'instrument **surestime** l'altitude d'environ 270 ft. L'avion est plus bas qu'indiqué, ce qui est le cas dangereux.

## [SUMMARY] À retenir
- La pression diminue avec l'altitude, de moins en moins vite.
- Bernoulli suppose un écoulement permanent, sans frottement et incompressible.
- Vers une pression plus basse sans recalage, l'avion est plus bas qu'indiqué.

## [REVISION_QUESTIONS] Pour réviser
1. Pourquoi 1 hPa représente-t-il plus de pieds en altitude qu'au niveau de la mer ?
2. Que mesure un tube de Pitot ?
3. Si V double, par combien la pression dynamique est-elle multipliée ?
