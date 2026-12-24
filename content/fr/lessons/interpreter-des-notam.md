---
topic: notam-interpretation
title: Interpréter des NOTAM simulés
minutes: 25
resources:
  - { document: oaci-doc-10066, detail: 'appendice 3 et § 6.1.4' }
  - { document: oaci-doc-8400 }
  - { document: oaci-doc-8126 }
---

## [OBJECTIVES] Objectifs
- Décoder un NOTAM case par case.
- Suivre une même information, de sa publication à son annulation.
- Décider si un NOTAM concerne un vol donné.

## [INTRODUCTION] Introduction
Lire un NOTAM ne suffit pas. Il faut encore décider : ce message change-t-il quelque chose pour ce vol, à cette heure ? Cette leçon entraîne à répondre, avec quatre NOTAM **simulés**.

## [EXPLANATION] Une méthode en cinq questions
1. **Quoi ?** Lire la case E.
2. **Où ?** Lire la case A, puis F et G pour l'espace aérien.
3. **Quand ?** Lire B, C, puis D, en UTC.
4. **Est-ce encore vrai ?** Chercher un NOTAMR ou un NOTAMC plus récent.
5. **Quel effet ?** Comparer avec la route, l'heure et l'équipement du vol.

## [EXPLANATION tool=notam] Décoder quatre NOTAM simulés
Les lieux, les numéros et les coordonnées sont **fictifs**. Choisissez un NOTAM, puis une case. Les codes de la ligne Q restent à comparer avec le Doc 8400, non consulté.

## [EXPLANATION] La vie d'une information
Dans la série simulée, la voie B suit trois étapes :

- **A0123/27 NOTAMN** annonce la fermeture ;
- **A0131/27 NOTAMR** la remplace, car les travaux durent plus longtemps. Le premier NOTAM n'est plus valable ;
- **A0150/27 NOTAMC** l'annule, car les travaux sont finis. Il n'a pas de case C.

Pour un NOTAMR ou un NOTAMC, la case B donne l'heure réelle d'établissement du message.

## [EXPLANATION] Des erreurs fréquentes
- Lire l'heure comme une heure locale.
- Oublier la case D et croire l'activité continue.
- Garder un NOTAM remplacé.
- Croire qu'un NOTAM absent de la liste récapitulative est annulé : ce n'est pas le cas.

## [TERMINOLOGY] Vocabulaire
| Français | English | العربية |
| --- | --- | --- |
| Remplacer | Replace | يستبدل |
| Annuler | Cancel | يلغي |
| Période de validité | Period of validity | فترة الصلاحية |
| Liste récapitulative | Checklist | قائمة مراجعة |

لقراءة إعلان الطيارين اسأل: ماذا؟ أين؟ متى؟ هل ما زال ساري المفعول؟ وما تأثيره على الرحلة؟

La traduction arabe reste à relire par un spécialiste.

## [EXAMPLE] Exemple d'application
Un vol traverse la zone fictive XX(D)-01 le 15 mars 2027 à 15:30 UTC, au FL 90. Le NOTAM simulé A0140/27 l'active ce jour-là de 08:00 à 16:00 UTC, de la surface au FL 120.

- Quoi : zone dangereuse active. Où : la zone est sur la route.
- Quand : 15:30 est avant 16:00. Hauteur : FL 90 est sous FL 120.
- Effet : le vol est concerné. Il doit l'éviter, passer au-dessus du FL 120 ou attendre 16:00 UTC.

## [SUMMARY] À retenir
- Quoi, où, quand, encore vrai, quel effet.
- Un NOTAMR met fin au NOTAM qu'il remplace.
- Un NOTAM simulé sert à apprendre, jamais à préparer un vol.

## [REVISION_QUESTIONS] Pour réviser
1. À partir de quelle heure la voie B est-elle de nouveau disponible ?
2. Quel NOTAM faut-il lire le 6 mars 2027 : A0123/27 ou A0131/27 ?
3. Pourquoi A0150/27 n'a-t-il pas de fin de validité ?
