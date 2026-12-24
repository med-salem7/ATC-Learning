---
topic: notam-structure
title: Rôle et structure d’un NOTAM
minutes: 30
resources:
  - { document: oaci-doc-10066, detail: '§ 5.2.5, § 6.1.4 et appendice 3' }
  - { document: oaci-annexe-15, detail: '§ 6.3.2 et définitions' }
  - { document: oaci-doc-8400 }
  - { document: site-sia-oaca, detail: 'page « Contacts »' }
  - { document: aip-tunisie-gen }
---

## [OBJECTIVES] Objectifs
- Dire quand un NOTAM est publié, et quand il ne l'est pas.
- Nommer chaque case, de Q à G.
- Lire une période de validité sans erreur.

## [INTRODUCTION] Introduction
Une voie de circulation ferme demain matin. L'AIP est trop lente pour l'annoncer. Un message court, transmis par télécommunication, prévient tous les usagers : le **NOTAM**.

## [EXPLANATION] Définition et usage
Un NOTAM est un avis sur l'établissement, l'état ou la modification d'une installation, d'un service ou d'une procédure, ou sur un danger, que le personnel des opérations doit connaître **à temps**.

| Publié par NOTAM | Pas par NOTAM |
| --- | --- |
| Fermeture d'une piste | Entretien courant d'une voie, sans effet sur la sécurité |
| Panne d'une aide de radionavigation | Panne d'un équipement de secours sans effet opérationnel |
| Activation d'une zone dangereuse | Rappel général d'une information déjà publiée |
| Changement important annoncé tardivement | Texte long ou graphiques : supplément d'AIP |

## [EXPLANATION] L'identification
Exemple : **A0123/27 NOTAMN**

- **A** : la série. GEN 3.1 dit ce que chaque série contient. Les lettres S et T ne sont pas utilisées.
- **0123/27** : numéro et année. La numérotation recommence à 0001 chaque 1er janvier.
- **NOTAMN** : nouveau. **NOTAMR** : remplace un NOTAM antérieur. **NOTAMC** : annule un NOTAM antérieur.

Un NOTAM ne remplace ou n'annule qu'**un seul** autre NOTAM, de même série, de même lieu et de même sujet. Il ne traite que d'un sujet.

## [EXPLANATION] Les cases
| Case | Contenu |
| --- | --- |
| Q | Qualificateurs, pour le tri automatique |
| A | Lieu : indicateur de l'aérodrome ou de la FIR |
| B | Début de validité |
| C | Fin de validité, ou PERM |
| D | Horaire, si l'activité n'est pas continue |
| E | Texte, avec abréviations OACI |
| F et G | Limites inférieure et supérieure, surtout pour l'espace aérien |

Une case sans contenu n'est pas transmise.

## [EXPLANATION] La ligne Q
Elle a huit champs séparés par des barres :

1. **FIR**
2. **Code NOTAM** : Q, deux lettres pour le sujet, deux lettres pour la condition
3. **Trafic** : I pour IFR, V pour VFR
4. **Objet** : N attention immédiate, B pour le bulletin prévol, O concerne les vols, M divers
5. **Portée** : A aérodrome, E en route, W avertissement de navigation
6. **Limite inférieure**, en niveau de vol
7. **Limite supérieure**, en niveau de vol
8. **Coordonnées et rayon** en milles marins

000 et 999 signifient que le sujet ne concerne pas une hauteur particulière.

## [EXPLANATION] La validité
Les dates s'écrivent en dix chiffres : année, mois, jour, heure, minutes, en **UTC**. Ainsi 2703051800 est le 5 mars 2027 à 18:00 UTC.

- Un jour commence à 0000 et finit à 2359. 2400 n'existe pas.
- **EST** : fin estimée. Le NOTAM doit être remplacé ou annulé avant cette heure.
- **PERM** : information permanente. Elle passe dans l'AIP dans les trois mois.

## [EXPLANATION verify] Tunisie : ce qu'il faut encore vérifier
Le bureau NOTAM international (**NOF**) se trouve au siège du service d'information aéronautique de l'OACA, à Tunis (site du SIA, consulté le 24 décembre 2026).

| Information | Rubrique | Statut |
| --- | --- | --- |
| Séries utilisées et leur contenu | GEN 3.1.3 | NON VÉRIFIÉ |
| Publication en français en plus de l'anglais | GEN 3.1.3 | NON VÉRIFIÉ |

Règle OACI : tout NOTAM est publié en anglais. Une version dans une langue nationale peut s'y ajouter.

## [TERMINOLOGY] Vocabulaire
| Abréviation | Sens | العربية |
| --- | --- | --- |
| NOTAM | Avis aux navigants | إعلان للطيارين |
| WIP | Travaux en cours (*work in progress*) | أشغال جارية |
| CLSD | Fermé (*closed*) | مغلق |
| U/S | Hors service (*unserviceable*) | معطل |
| OPS | En service (*operational*) | قيد التشغيل |
| EST | Estimé | تقديري |
| PERM | Permanent | دائم |

إعلان الطيارين رسالة قصيرة تخبر العاملين في مجال الطيران، في الوقت المناسب، بتغيير أو خطر يؤثر على الرحلات.

Les abréviations se vérifient dans le Doc 8400, non consulté. La traduction arabe reste à relire.

## [EXAMPLE] Exemple d'application
NOTAM **simulé** :

```
A0123/27 NOTAMN
Q) XXXX/QMXLC/IV/M/A/000/999/0000N00000E005
A) XXAA  B) 2703010600  C) 2703051800
D) DAILY 0600-1800
E) TWY B CLSD DUE WIP
```

À l'aérodrome fictif XXAA, la voie de circulation B est fermée pour travaux du 1er au 5 mars 2027, chaque jour de 06:00 à 18:00 UTC. Le 3 mars à 20:00 UTC, elle est donc **ouverte**.

## [SUMMARY] À retenir
- N nouveau, R remplace, C annule.
- A où, B début, C fin, D horaire, E quoi, F et G hauteurs.
- Toujours en UTC. EST exige une suite, PERM va dans l'AIP.

## [REVISION_QUESTIONS] Pour réviser
1. Que signifie 2712312359 en case C ?
2. Un NOTAMR peut-il remplacer deux NOTAM ?
3. Pourquoi lire la case D autant que les cases B et C ?
