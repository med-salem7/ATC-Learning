---
topic: navigation-estimee
title: Navigation à l'estime
minutes: 30
resources:
- citation: OACI, Annexe 2 — Règles de l’air, définitions
  scope: ICAO
  kind: REFERENCE
  edition: 11e édition (juillet 2024), amendement 48, texte anglais
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: FAA, Pilot’s Handbook of Aeronautical Knowledge, FAA-H-8083-25 (non consulté ; document américain)
  scope: OTHER
  kind: FURTHER_READING
---

## [OBJECTIVES] Objectifs
- Convertir entre nord vrai, nord magnétique et nord compas.
- Calculer une heure estimée d'arrivée.
- Corriger une erreur de route avec la règle du 1 pour 60.

## [INTRODUCTION] Introduction
Même avec le GPS, un contrôleur estime sans cesse : dans combien de temps cet avion sera-t-il à ce point ? La navigation à l'estime répond à partir d'un cap, d'une vitesse et d'une durée.

## [EXPLANATION] Trois nords
- **Nord vrai** : direction du pôle géographique.
- **Nord magnétique** : direction indiquée par le champ terrestre. L'écart avec le nord vrai est la **déclinaison**.
- **Nord compas** : direction indiquée par le compas de bord. L'écart avec le nord magnétique est la **déviation**.

Avec une déclinaison Est comptée positive : cap magnétique = cap vrai − déclinaison.

Exemple : cap vrai 100°, déclinaison 3° Est : cap magnétique 097°. La déclinaison varie avec le lieu et le temps ; on la lit sur une carte à jour.

## [EXPLANATION] Distance, vitesse, temps
Un mille marin (NM) vaut 1 852 m, soit environ une minute d'arc de latitude. Un nœud vaut 1 NM par heure.

temps (min) = 60 × distance (NM) / vitesse sol (kt)

Repère pratique : à 60 kt, 1 NM par minute ; à 300 kt, 5 NM ; à 480 kt, 8 NM.

## [EXPLANATION] La règle du 1 pour 60
Un écart de 1 NM après 60 NM correspond à un angle d'environ 1°.

erreur de route (°) ≈ 60 × écart latéral / distance parcourue

## [TERMINOLOGY] Vocabulaire
| Sigle | Sens |
| --- | --- |
| ETA | Heure d'arrivée estimée |
| UTC | Temps universel coordonné, utilisé par les services de la circulation aérienne |
| NM | Mille marin |
| GS | Vitesse sol |

## [EXAMPLE] Exemple résolu
Un avion passe un point à 10:12 UTC, vitesse sol 420 kt. Le point suivant est à 70 NM.

temps = 60 × 70 / 420 = 10 min. ETA : 10:22 UTC.

Après 30 NM, il est 2 NM à droite de sa route. Erreur ≈ 60 × 2 / 30 = 4°. Pour rejoindre le point situé 40 NM plus loin, il faut encore environ 60 × 2 / 40 = 3°. Correction totale : environ 7° à gauche.

## [SUMMARY] À retenir
- On calcule un temps avec la vitesse **sol**.
- 1 NM = 1 852 m.
- 1 NM d'écart à 60 NM ≈ 1°.

## [REVISION_QUESTIONS] Pour réviser
1. 45 NM à 180 kt : combien de minutes ?
2. Cap vrai 250°, déclinaison 2° Est : quel cap magnétique ?
3. Pourquoi l'heure UTC est-elle utilisée partout ?
