---
topic: metar
title: Lire un METAR
minutes: 30
resources:
- citation: OACI, Annexe 3 — Assistance météorologique, § 4.3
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
- Décoder un METAR groupe par groupe.
- Distinguer METAR et SPECI.
- Relier un message à une conséquence opérationnelle.

## [INTRODUCTION] Introduction
Un METAR décrit en une ligne le temps **observé** sur un aérodrome. Ce n'est pas une prévision. Le savoir lire vite permet d'anticiper un changement de piste ou une dégradation.

## [EXPLANATION] Quand est-il établi ?
L'Annexe 3 (§ 4.3.1) prévoit des observations régulières à intervalles d'une heure ou, par accord régional, d'une demi-heure. Un **SPECI** est établi entre deux observations régulières lorsqu'un changement significatif survient.

## [EXPLANATION verify] Les groupes, dans l'ordre
Message **fictif**, avec un indicateur d'aérodrome inventé :

```
METAR XXXX 241200Z 31015G27KT 280V350 4000 -RA BKN012 OVC030 14/12 Q1008 TEMPO 2000 SHRA
```

| Groupe | Lecture |
| --- | --- |
| XXXX | Indicateur d'emplacement |
| 241200Z | Le 24 à 12:00 UTC |
| 31015G27KT | Vent du 310° (vrai), 15 kt, rafales 27 kt |
| 280V350 | Direction variable entre 280° et 350° |
| 4000 | Visibilité dominante 4 000 m |
| -RA | Pluie faible |
| BKN012 | 5 à 7 octas, base à 1 200 ft |
| OVC030 | Ciel couvert, base à 3 000 ft |
| 14/12 | Température 14 °C, point de rosée 12 °C |
| Q1008 | QNH 1008 hPa |
| TEMPO 2000 SHRA | Par moments, 2 000 m sous averses de pluie |

Nébulosité : FEW 1 à 2 octas, SCT 3 à 4, BKN 5 à 7, OVC 8. Les hauteurs sont au-dessus de l'aérodrome.

**CAVOK** remplace visibilité, temps présent et nuages lorsque la visibilité est d'au moins 10 km, sans nuage significatif pour l'exploitation ni temps significatif. Les critères précis se trouvent dans les PANS-MET (Doc 10157), **non consultés : à vérifier**.

## [TERMINOLOGY] Vocabulaire
| Code | Sens |
| --- | --- |
| FG / BR | Brouillard / brume |
| TS | Orage |
| SH | Averse |
| GR | Grêle |
| CB | Cumulonimbus |
| NOSIG | Pas de changement significatif prévu |

## [EXAMPLE] Exemple d'interprétation
Dans le message ci-dessus, la température et le point de rosée ne diffèrent que de 2 °C : l'air est presque saturé. Le vent souffle du 310° avec des rafales. Sur une piste 09/27, on attend plutôt l'emploi de la 27, avec une composante de face et une composante traversière venant de la droite.

Le vent du METAR est donné par rapport au nord **vrai**, alors que le vent transmis par la tour l'est par rapport au nord magnétique. La différence est faible si la déclinaison l'est.

## [SUMMARY] À retenir
- METAR : observation. TAF : prévision.
- L'ordre des groupes est toujours le même.
- Un faible écart température / point de rosée doit éveiller l'attention.

## [REVISION_QUESTIONS] Pour réviser
1. Décodez : VRB03KT CAVOK 28/14 Q1016.
2. Quelle différence entre BKN et SCT ?
3. Quand établit-on un SPECI ?
