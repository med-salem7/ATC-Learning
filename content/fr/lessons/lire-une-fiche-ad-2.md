---
topic: ad-fiche-aerodrome
title: 'AD 2 : lire la fiche d’un aérodrome'
minutes: 30
resources:
  - { document: oaci-doc-10066, detail: 'appendice 2, AD 1 et AD 2' }
  - { document: site-sia-oaca, detail: 'page « Contacts »' }
  - { document: aip-tunisie-ad }
---

## [OBJECTIVES] Objectifs
- Trouver une piste, une fréquence ou un balisage dans une fiche AD 2.
- Comprendre les quatre distances déclarées.
- Savoir pourquoi une fiche d'aérodrome doit toujours être datée.

## [INTRODUCTION] Introduction
Quelle est la longueur utilisable à l'atterrissage ? Sur quelle fréquence appeler la tour ? Y a-t-il des feux d'axe ? La fiche **AD 2** de l'aérodrome répond, toujours dans le même ordre.

## [EXPLANATION] Avant la fiche : AD 1
- **AD 1.1** : conditions d'utilisation des aérodromes.
- **AD 1.2** : sauvetage et lutte contre l'incendie, plan neige.
- **AD 1.3** : index des aérodromes. C'est la liste de départ.
- **AD 1.5** : état de certification des aérodromes.

Chaque aérodrome a un **indicateur d'emplacement OACI** de quatre lettres. Il précède le numéro des rubriques : pour un aérodrome fictif XXAA, on lit « XXAA AD 2.12 ».

## [EXPLANATION] Les rubriques utiles au contrôleur
| Rubrique | Contenu |
| --- | --- |
| AD 2.2 | Point de référence, altitude, température de référence, déclinaison magnétique, trafic admis |
| AD 2.3 | Heures de fonctionnement |
| AD 2.6 | Catégorie de lutte contre l'incendie |
| AD 2.8 | Aires de trafic et voies de circulation : largeur, surface, résistance |
| AD 2.9 | Guidage au sol, marques, barres d'arrêt |
| AD 2.10 | Obstacles |
| AD 2.12 | Pistes : désignation, orientation vraie, dimensions, résistance (PCR), seuils |
| AD 2.13 | Distances déclarées |
| AD 2.14 | Balisage lumineux d'approche et de piste |
| AD 2.17 | Espace aérien : limites, classe, indicatif d'appel, altitude de transition |
| AD 2.18 | Fréquences des services ATS |
| AD 2.19 | Aides de radionavigation et d'atterrissage |
| AD 2.22 | Procédures de vol |
| AD 2.24 | Cartes |

Attention : l'orientation de piste donnée en AD 2.12 est **vraie**, au centième de degré. Le numéro de piste, lui, vient de l'orientation magnétique.

## [EXPLANATION] Les distances déclarées
| Sigle | Distance utilisable pour | Se compose de |
| --- | --- | --- |
| TORA | le roulement au décollage | la piste |
| TODA | le décollage | TORA + prolongement dégagé |
| ASDA | l'accélération-arrêt | TORA + prolongement d'arrêt |
| LDA | l'atterrissage | la piste, à partir du seuil |

Un seuil décalé réduit la LDA sans réduire la TORA. Les valeurs sont données pour chaque sens d'utilisation.

## [EXPLANATION verify] Tunisie : ce qu'il faut encore vérifier
Le SIA cite ces aérodromes, où il a un bureau d'information aéronautique (site consulté le 24 décembre 2026) :

| Aérodrome | Indicateur OACI |
| --- | --- |
| Djerba-Zarzis | DTTJ |
| Gabès-Matmata | DTTG |
| Gafsa-Ksar | DTTF |
| Monastir Habib Bourguiba | DTMB |
| Sfax-Thyna | DTTX |
| Tabarka-Aïn Draham | DTKA |
| Tozeur-Nefta | DTTZ |
| Tunis-Carthage | DTTA |
| Borj El Amri | DTTI |

Ce n'est pas la liste complète des aérodromes : celle-ci se trouve en AD 1.3. Les fiches seront ajoutées une par une, après lecture du texte en vigueur. Aucune piste, fréquence ou coordonnée n'est donnée de mémoire.

| Information | Rubrique | Statut |
| --- | --- | --- |
| Liste complète des aérodromes civils | AD 1.3 | NON VÉRIFIÉ |
| Pistes et distances déclarées | AD 2.12, AD 2.13 | NON VÉRIFIÉ |
| Voies de circulation et aires de trafic | AD 2.8 | NON VÉRIFIÉ |
| Balisage lumineux | AD 2.14, AD 2.15 | NON VÉRIFIÉ |
| Fréquences | AD 2.18 | NON VÉRIFIÉ |

## [TERMINOLOGY] Vocabulaire
| Français | English | العربية |
| --- | --- | --- |
| Piste | Runway (RWY) | مدرج |
| Voie de circulation | Taxiway (TWY) | ممر |
| Aire de trafic | Apron | ساحة وقوف الطائرات |
| Indicateur d'emplacement | Location indicator | دليل الموقع |

لكل مطار صفحة خاصة في الجزء AD من دليل الطيران: المدارج والممرات والأضواء والترددات. يجب دائماً التحقق من تاريخ الصفحة قبل استعمالها.

La traduction arabe reste à relire par un spécialiste.

## [EXAMPLE] Exemple d'application
Aérodrome **simulé** XXAA, piste 09 : piste de 3 000 m, seuil décalé de 200 m, prolongement d'arrêt de 60 m, prolongement dégagé de 150 m.

- TORA = 3 000 m
- TODA = 3 000 + 150 = **3 150 m**
- ASDA = 3 000 + 60 = **3 060 m**
- LDA = 3 000 − 200 = **2 800 m**

## [SUMMARY] À retenir
- AD 1.3 : la liste. AD 2 : une fiche par aérodrome.
- Piste 2.12, distances 2.13, feux 2.14, espace 2.17, fréquences 2.18, aides 2.19, cartes 2.24.
- TODA ajoute le prolongement dégagé, ASDA le prolongement d'arrêt.

## [REVISION_QUESTIONS] Pour réviser
1. Où trouver l'altitude de transition d'un aérodrome ?
2. Pourquoi l'orientation d'une piste en AD 2.12 ne donne-t-elle pas directement son numéro ?
3. Le seuil est décalé de 300 m. Quelle distance change ?
