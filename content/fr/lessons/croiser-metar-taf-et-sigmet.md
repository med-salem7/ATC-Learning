---
topic: interpretation-meteo
title: Croiser METAR, TAF et SIGMET pour anticiper
minutes: 25
resources:
- citation: OACI, Annexe 3 — Assistance météorologique, chapitres 4, 6 et 7
  scope: ICAO
  kind: REFERENCE
  edition: 21e édition (août 2025), texte français
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: 'AIP Tunisie et réglementation nationale : dispositions applicables à ajouter et à vérifier
    (non consultées)'
  scope: NATIONAL
  kind: REFERENCE
---

## [OBJECTIVES] Objectifs
- Combiner plusieurs messages en une seule image.
- Calculer les composantes du vent.
- Traduire le temps prévu en conséquences pour le trafic.

## [INTRODUCTION] Introduction
Décoder un message n'est qu'un début. La vraie question du contrôleur est : **qu'est-ce que cela va changer dans l'heure qui vient ?**

## [EXPLANATION] Observation ou prévision ?
| Message | Nature | Question à laquelle il répond |
| --- | --- | --- |
| METAR, SPECI | Observation | Quel temps fait-il à l'aérodrome ? |
| TAF | Prévision d'aérodrome | Quel temps fera-t-il à l'arrivée ? |
| SIGMET | Avertissement en route | Quel danger sur ma région ? |
| Compte rendu de pilote | Observation en vol | Que rencontre-t-on réellement ? |

Comparez toujours les heures. Une observation récente qui contredit une prévision ancienne mérite plus d'attention.

## [EXPLANATION] Les composantes du vent
Pour un angle α entre le vent et l'axe de la piste :
- vent de face = V cos α ;
- vent de travers = V sin α.

| α | Face | Travers |
| --- | --- | --- |
| 0° | 100 % | 0 % |
| 30° | 87 % | 50 % |
| 45° | 71 % | 71 % |
| 60° | 50 % | 87 % |
| 90° | 0 % | 100 % |

Le vent du METAR est donné par rapport au nord **vrai**, l'axe de piste par rapport au nord **magnétique** : tenez compte de la déclinaison si elle est notable.

## [EXPLANATION] Une méthode
1. **Heure** : de quand date le message, et jusqu'à quand vaut-il ?
2. **Tendance** : le temps s'améliore-t-il ?
3. **Seuils** : la piste, la visibilité ou le plafond changent-ils les opérations ?
4. **Trafic** : attentes, déroutements, demandes de cap ?
5. **Action** : qui prévenir, et quand réévaluer ?

## [TERMINOLOGY] Vocabulaire
- **SPECI** : observation spéciale, publiée lors d'un changement important.
- **Plafond** : hauteur de la plus basse couche couvrant plus de la moitié du ciel, sous 6 000 m (20 000 ft).
- **TEMPO** : fluctuations temporaires.

## [EXAMPLE] Exemple simulé
Messages inventés, aérodrome fictif, piste 09, déclinaison négligée :

```
METAR XXXX 061500Z 12022G34KT 4000 TSRA BKN030CB 24/19 Q1009
TAF XXXX 061100Z 0612/0712 09010KT 9999 SCT040
    TEMPO 0614/0618 13020G35KT 3000 TSRA BKN025CB
```

- Vent à 30° de l'axe. Travers : 22 × 0,5 = **11 kt**, et 34 × 0,5 = **17 kt** en rafale.
- L'orage observé à 15 h entre dans la période TEMPO, prévue jusqu'à 18 h.

Conclusion : l'orage était prévu et peut revenir pendant trois heures. Il faut prévoir des évitements, des attentes et des remises de gaz. À 18 h, on vérifie si l'amélioration prévue est réelle.

## [SUMMARY] À retenir
- Observation, prévision et compte rendu se complètent.
- Travers = V sin α.
- Terminer par une action et une heure de réévaluation.

## [REVISION_QUESTIONS] Pour réviser
1. Vent 060/20 et piste 09 : quelle composante traversière ?
2. Quel message décrit un givrage fort en route ?
3. Que faites-vous si le METAR est moins bon que le TAF ?
