---
topic: airac-cycle
title: Le cycle AIRAC
minutes: 25
resources:
  - { document: oaci-annexe-15, detail: '§ 6.2 et § 6.3' }
  - { document: oaci-doc-10066, detail: '§ 5.2.1.3 et § 6.1.4.7' }
  - { document: site-sia-oaca, detail: 'annonce de l’AMDT AIRAC 7/22' }
  - { document: aip-tunisie-gen }
---

## [OBJECTIVES] Objectifs
- Expliquer pourquoi les changements importants ont des dates communes.
- Placer les délais de 28, 42 et 56 jours.
- Relier une date AIRAC à un amendement et à son NOTAM déclencheur.

## [INTRODUCTION] Introduction
Une route change de tracé. Si le contrôleur a la nouvelle carte et l'équipage l'ancienne, chacun croit que l'autre se trompe. Le système **AIRAC** évite cette situation : tout le monde change le même jour.

## [EXPLANATION] Le principe
AIRAC signifie *Aeronautical Information Regulation and Control*, en français régularisation et contrôle de la diffusion des renseignements aéronautiques.

Les dates d'entrée en vigueur sont fixées dans le monde entier, tous les **28 jours**. Le 8 novembre 2018 est l'une d'elles : toutes les autres s'en déduisent.

Un changement important et prévu, qui demande de modifier des cartes ou des bases de données de navigation, ne peut pas entrer en vigueur à une autre date.

## [EXPLANATION tool=airac] Le calendrier d'un changement
| Moment | Ce qui se passe |
| --- | --- |
| 56 jours avant | Information reçue pour un changement majeur (recommandation) |
| 42 jours avant | L'AIS distribue l'information |
| 28 jours avant | Les destinataires doivent l'avoir reçue |
| Date AIRAC | Le changement entre en vigueur, à 0000 UTC sauf mention contraire |
| 28 jours après | L'information ne change pas avant ce délai, sauf cas temporaire |

Choisissez une date pour voir son calendrier.

## [EXPLANATION] Ce qui passe par AIRAC
- Limites et règles des FIR, régions et zones de contrôle, routes ATS.
- Zones interdites, réglementées et dangereuses permanentes.
- Position, fréquence et identification des aides de radionavigation et des moyens de communication.
- Procédures d'attente, d'approche, d'arrivée et de départ.
- Pistes, voies de circulation, aires de trafic, feux d'approche et de piste.
- Niveaux et altitudes de transition.

## [EXPLANATION] AIRAC, AIP et NOTAM déclencheur
Un amendement ou un supplément publié selon ce système porte la mention **AIRAC** et sa date d'entrée en vigueur. Un **NOTAM déclencheur** (*Trigger NOTAM*) rappelle ensuite le changement. Il donne un résumé, la date et le numéro de l'amendement. Il prend effet le jour du changement et reste 14 jours dans le bulletin prévol.

S'il n'y a rien à publier pour une date, une notification **NIL** est diffusée au plus tard un cycle avant.

## [EXPLANATION verify] Tunisie : ce qu'il faut encore vérifier
Exemple réel, mais **ancien** : le site du SIA annonce l'amendement AIRAC 7/22, daté du 30 mai 2022 et en vigueur le 11 août 2022. Le 11 août 2022 est bien une date AIRAC, et 73 jours séparent les deux dates.

| Information | Rubrique | Statut |
| --- | --- | --- |
| Tableau des dates AIRAC publiées | GEN 3.1.4 | NON VÉRIFIÉ |
| Intervalle normal des amendements | GEN 3.1.3 | NON VÉRIFIÉ |
| Dernier amendement en vigueur | GEN 0.2 | NON VÉRIFIÉ |

## [TERMINOLOGY] Vocabulaire
| Français | English | العربية |
| --- | --- | --- |
| Date d'entrée en vigueur | Effective date | تاريخ السريان |
| Date de publication | Publication date | تاريخ النشر |
| NOTAM déclencheur | Trigger NOTAM | إعلان التنبيه للطيارين |
| Cycle de 28 jours | 28-day cycle | دورة من 28 يوماً |

نظام أيراك يحدد تواريخ مشتركة كل 28 يوماً، حتى يستعمل الجميع المعلومات الجديدة نفسها في اليوم نفسه.

La traduction arabe reste à relire par un spécialiste.

## [EXAMPLE] Exemple d'application
Une fréquence change à la date AIRAC du **21 janvier 2027** (changement **simulé**).

- 10 décembre 2026 : distribution par l'AIS, 42 jours avant.
- 24 décembre 2026 : les destinataires l'ont reçue, 28 jours avant.
- 21 janvier 2027 : nouvelle fréquence, NOTAM déclencheur en vigueur.
- 4 février 2027 : fin des 14 jours du NOTAM déclencheur.

## [SUMMARY] À retenir
- Une date commune tous les 28 jours, dans le monde entier.
- Distribution à 42 jours, réception à 28, et 56 conseillés pour un changement majeur.
- La même information, le même jour, pour les équipages, les contrôleurs et les systèmes.

## [REVISION_QUESTIONS] Pour réviser
1. Combien de jours séparent la distribution et la réception au plus tard ?
2. Une panne d'ILS ce soir passe-t-elle par AIRAC ?
3. À quoi sert un NOTAM déclencheur si l'amendement est déjà publié ?
