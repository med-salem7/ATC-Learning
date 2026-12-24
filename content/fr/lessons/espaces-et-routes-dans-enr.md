---
topic: enr-espaces-routes
title: 'ENR : FIR, espaces aériens et routes ATS'
minutes: 30
resources:
  - { document: oaci-doc-10066, detail: 'appendice 2, ENR 1 à ENR 4' }
  - { document: aip-tunisie-enr }
---

## [OBJECTIVES] Objectifs
- Situer FIR, UIR, CTA, TMA et CTR.
- Trouver la classe d'un espace et l'organisme qui y assure le service.
- Lire la description d'une route ATS.

## [INTRODUCTION] Introduction
Un contrôleur en route doit connaître les limites de son espace, les routes qui le traversent et les moyens de navigation disponibles. La partie **ENR** de l'AIP donne ces informations, avec leurs coordonnées.

## [EXPLANATION] Le plan de la partie ENR
| Section | Sujet |
| --- | --- |
| ENR 1 | Règles et procédures : VFR, IFR, classes d'espace (1.4), attente, approche et départ (1.5), surveillance (1.6), calage altimétrique (1.7), plan de vol (1.10), interception (1.12) |
| ENR 2 | Espace aérien : FIR, UIR, TMA et CTA (2.1), autre espace réglementé (2.2) |
| ENR 3 | Routes ATS : navigation conventionnelle (3.1), navigation de surface (3.2), attente en route (3.6) |
| ENR 4 | Aides de radionavigation (4.1), GNSS (4.3), points significatifs (4.4) |
| ENR 5 | Avertissements : zones interdites, réglementées ou dangereuses (5.1), autres dangers |
| ENR 6 | Cartes en route |

## [EXPLANATION] Les volumes d'espace
- **FIR** : région d'information de vol. Les services d'information de vol et d'alerte y sont assurés.
- **UIR** : région supérieure d'information de vol, au-dessus d'une ou de plusieurs FIR, lorsque l'État en a créé une.
- **CTA** : région de contrôle, au-dessus d'une limite inférieure donnée. Une **TMA** est une CTA établie près d'aérodromes importants.
- **CTR** : zone de contrôle, depuis la surface. Elle est décrite avec l'aérodrome, en AD 2.17.

ENR 2.1 donne pour chacun : nom, limites latérales et verticales, classe, organisme, indicatif d'appel, langues et fréquences.

ENR 1.4 décrit les classes d'espace et indique celles que l'État **n'utilise pas**.

## [EXPLANATION] Lire une route ATS
La description d'une route donne dans l'ordre :

1. son **indicatif** et les points significatifs, avec leurs coordonnées ;
2. la route ou la radiale VOR, au degré près, et la distance entre les points ;
3. les limites supérieure et inférieure, et la classe d'espace ;
4. les limites latérales et l'altitude minimale de franchissement d'obstacles ;
5. le sens des niveaux de croisière ;
6. les observations, dont l'organisme de contrôle et sa fréquence.

Les routes et les radiales sont normalement données par rapport au **nord magnétique**.

## [EXPLANATION verify] Tunisie : ce qu'il faut encore vérifier
Aucune limite, fréquence ou route tunisienne n'est donnée ici, car l'AIP Tunisie n'a pas été consultée.

| Information | Rubrique | Statut |
| --- | --- | --- |
| Limites de la FIR et existence d'une UIR | ENR 2.1 | NON VÉRIFIÉ |
| Classes d'espace utilisées et non utilisées | ENR 1.4 | NON VÉRIFIÉ |
| Régions de contrôle, organismes et fréquences | ENR 2.1 | NON VÉRIFIÉ |
| Routes ATS | ENR 3 | NON VÉRIFIÉ |
| VOR, DME et NDB de route | ENR 4.1 | NON VÉRIFIÉ |

## [TERMINOLOGY] Vocabulaire
| Français | English | العربية |
| --- | --- | --- |
| Région d'information de vol | Flight information region (FIR) | إقليم معلومات الطيران |
| Route ATS | ATS route | طريق خدمات الحركة الجوية |
| Point significatif | Significant point | نقطة هامة |
| Aide de radionavigation | Radio navigation aid | مساعد ملاحي لاسلكي |

إقليم معلومات الطيران هو مجال جوي ذو أبعاد محددة، تقدم فيه خدمة معلومات الطيران وخدمة الإنذار.

La traduction arabe reste à relire par un spécialiste.

## [EXAMPLE] Exemple d'application
Extrait **simulé**, sans rapport avec une route réelle :

| Point | Route magnétique | Distance | Limites | Classe |
| --- | --- | --- | --- | --- |
| ALPHA (VOR/DME) | — | — | — | — |
| BRAVO | 078° | 42,5 NM | FL 245 / FL 95 | D |
| CHARLI | 081° | 36,0 NM | FL 245 / FL 95 | D |

De ALPHA à CHARLI, la distance totale est de 42,5 + 36,0 = **78,5 NM**. Un vol au FL 80 est sous la limite inférieure : il n'est pas sur la route publiée.

## [SUMMARY] À retenir
- ENR 1.4 : les classes. ENR 2.1 : les espaces. ENR 3 : les routes. ENR 4 : les aides.
- FIR : information et alerte. CTA et CTR : contrôle.
- Une CTR est décrite dans la partie AD, avec son aérodrome.

## [REVISION_QUESTIONS] Pour réviser
1. Où chercher la fréquence de l'organisme qui gère une TMA ?
2. Quelle différence entre une CTA et une CTR ?
3. Par rapport à quel nord la route d'un segment est-elle donnée ?
