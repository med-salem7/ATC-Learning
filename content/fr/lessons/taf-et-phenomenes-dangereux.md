---
topic: taf
title: Lire un TAF et repérer les dangers
minutes: 25
resources:
- citation: OACI, Annexe 3 — Assistance météorologique, § 6.2.1, 6.2.2, 7.4 et 7.7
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
- Lire la période de validité et les évolutions d'un TAF.
- Reconnaître les principaux phénomènes dangereux.
- Distinguer TAF, prévision de tendance et SIGMET.

## [INTRODUCTION] Introduction
Le METAR dit ce qui se passe, le TAF ce qui est attendu. Un contrôleur qui a lu le TAF n'est pas surpris par les demandes de déroutement une heure plus tard.

## [EXPLANATION verify] Validité
- TAF régulier : l'Annexe 3 recommande une validité de 6 heures au moins et 30 heures au plus (§ 6.2.1.6).
- Prévision de tendance, jointe à une observation : 2 heures (§ 6.2.2.3).
- SIGMET : 4 heures au plus (§ 7.4.1.3), avec un régime particulier pour les cendres volcaniques et les cyclones tropicaux.

## [EXPLANATION] Les groupes d'évolution
Message **fictif** :

```
TAF XXXX 241100Z 2412/2512 30012KT 9999 SCT030 BECMG 2418/2420 BKN012 TEMPO 2420/2502 3000 TSRA BKN010CB
```

- **2412/2512** : du 24 à 12 h au 25 à 12 h UTC.
- **BECMG 2418/2420** : évolution durable, qui se produit entre 18 h et 20 h.
- **TEMPO 2420/2502** : fluctuations temporaires entre 20 h et 2 h.
- **PROB30** ou **PROB40** : probabilité de 30 % ou 40 %.
- **FM** : changement complet à partir de l'heure indiquée.

## [EXPLANATION] Phénomènes dangereux
| Phénomène | Risques pour l'aviation |
| --- | --- |
| Orage, cumulonimbus | Turbulence, grêle, foudre, givrage, rafales descendantes |
| Cisaillement du vent | Variation brusque de vitesse air près du sol |
| Givrage | Perte de portance, masse accrue, capteurs obstrués |
| Brouillard | Visibilité réduite, déroutements |
| Sable et poussière | Visibilité réduite, moteurs endommagés |

## [TERMINOLOGY] Vocabulaire
- **SIGMET** : renseignement sur des phénomènes en route pouvant affecter la sécurité.
- **Rafale descendante** : courant d'air violent sous un nuage convectif.
- **Déroutement** : atterrissage sur un autre aérodrome que celui prévu.

## [EXAMPLE] Exemple d'interprétation
Un vol doit arriver à 21 h UTC dans le TAF ci-dessus. Il se trouve dans la période TEMPO : orages et 3 000 m possibles. Le contrôleur peut s'attendre à des demandes d'évitement, à des attentes et à des déroutements. La période d'arrivée compte plus que la première ligne du message.

## [SUMMARY] À retenir
- BECMG : le changement reste. TEMPO : il est passager.
- Un orage se contourne : il ne se traverse pas.
- On lit le TAF à l'heure de l'arrivée.

## [REVISION_QUESTIONS] Pour réviser
1. Quelle est la validité du TAF 0106/0212 ?
2. Quelle différence entre TEMPO et BECMG ?
3. Citez trois dangers d'un cumulonimbus.
