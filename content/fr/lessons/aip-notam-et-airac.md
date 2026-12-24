---
topic: publications-aeronautiques
title: AIP, NOTAM et cycle AIRAC
minutes: 25
resources:
- citation: OACI, Annexe 15 — Services d’information aéronautique, chapitre 6 et définitions
  scope: ICAO
  kind: REFERENCE
  edition: 16e édition (juillet 2018), texte anglais ; copie peut-être antérieure au dernier amendement
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OACI, Annexe 4 — Cartes aéronautiques
  scope: ICAO
  kind: REFERENCE
  edition: 11e édition (juillet 2009), texte anglais, table des matières
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- { document: oaci-doc-10066, detail: 'appendice 3' }
- citation: 'AIP Tunisie et réglementation nationale : dispositions applicables à ajouter et à vérifier
    (non consultées)'
  scope: NATIONAL
  kind: REFERENCE
---

## [OBJECTIVES] Objectifs
- Choisir le bon produit : AIP, amendement, supplément ou NOTAM.
- Expliquer l'intérêt du cycle AIRAC.
- Lire la structure d'un NOTAM simple.

## [INTRODUCTION] Introduction
Une nouvelle fréquence, une grue près d'une piste, une voie fermée pour deux jours : ces informations n'ont ni la même durée ni la même urgence. Le service d'information aéronautique choisit le support adapté.

## [EXPLANATION] Les produits
| Produit | Usage |
| --- | --- |
| AIP | Information durable, indispensable à la navigation aérienne |
| Amendement d'AIP | Changement permanent |
| Supplément d'AIP | Changement temporaire, sur pages spéciales |
| NOTAM | Information à connaître à temps, souvent temporaire et de courte durée |

L'AIP comprend trois parties : généralités (GEN), en route (ENR) et aérodromes (AD).

## [EXPLANATION verify] Le système AIRAC
Certains changements importants entrent en vigueur à des dates communes, espacées de **28 jours** (Annexe 15, § 6.2.1) : limites d'espaces, routes, fréquences, procédures, etc. Tous les usagers changent ainsi leurs cartes et leurs bases de données le même jour.

Un amendement ou un supplément AIRAC s'accompagne d'un NOTAM de rappel (*Trigger NOTAM*, § 6.3.2.1).

## [EXPLANATION verify] Lire un NOTAM
Exemple **fictif** :

```
A0123/26 NOTAMN
Q) XXXX/QMXLC/IV/M/A/000/999/0000N00000E005
A) XXAA  B) 2612240600  C) 2612241800
E) TWY B CLSD DUE WIP
```

Le texte est publié en anglais ; une version en langue nationale peut s'y ajouter.

- **NOTAMN** : nouveau. **NOTAMR** : remplace. **NOTAMC** : annule.
- **A)** lieu, **B)** début, **C)** fin, **E)** texte. Les heures sont en UTC.

Ici, la voie B est fermée le 24 décembre 2026 de 06:00 à 18:00 UTC. Le module « Documentation tunisienne » détaille chaque case.

## [EXPLANATION] Les cartes
L'Annexe 4 définit les cartes : en route, régionale, départ normalisé (SID), arrivée normalisée (STAR), approche aux instruments, aérodrome, mouvements au sol, altitude minimale de surveillance ATC, etc. Avant d'en utiliser une, on vérifie sa date, ses unités et sa référence de nord.

## [TERMINOLOGY] Vocabulaire
- **AIRAC** : régularisation et contrôle de la diffusion des renseignements aéronautiques.
- **SNOWTAM / ASHTAM** : formats spéciaux pour l'état des pistes et pour les cendres volcaniques.
- **PERM** : information permanente.

## [EXAMPLE] Exemple d'application
| Situation | Support |
| --- | --- |
| Nouvelle voie de circulation définitive | Amendement d'AIP |
| Travaux pendant cinq mois, avec schémas | Supplément d'AIP |
| Balisage de piste en panne ce soir | NOTAM |

## [SUMMARY] À retenir
- Durable : AIP. Temporaire long : supplément. Court ou urgent : NOTAM.
- AIRAC : des dates communes tous les 28 jours.
- Toutes les heures sont en UTC.

## [REVISION_QUESTIONS] Pour réviser
1. Quel support pour une panne d'ILS qui commence maintenant ?
2. Que signifie NOTAMR ?
3. Pourquoi des dates communes plutôt que des changements immédiats ?
