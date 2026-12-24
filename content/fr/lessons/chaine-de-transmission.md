---
topic: bases-telecommunications
title: La chaîne de transmission et les liaisons du contrôle
minutes: 25
resources:
- citation: OACI, Annexe 10, volume II — Procédures de télécommunication, chapitre 5 et définitions
  scope: ICAO
  kind: REFERENCE
  edition: 7e édition (2016), texte anglais
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
---

## [OBJECTIVES] Objectifs
- Nommer les étapes d'une chaîne de transmission.
- Distinguer simplex et duplex.
- Expliquer pourquoi deux émissions simultanées posent problème en VHF.

## [INTRODUCTION] Introduction
Sur une fréquence de contrôle, un seul message passe à la fois. Un bouton resté enfoncé peut priver de parole tout un secteur. Cette contrainte vient de la technique, pas de la phraséologie.

## [EXPLANATION] De la source au destinataire
1. **Source** : le message.
2. **Émetteur** : codage et modulation.
3. **Canal** : air, câble ou fibre, avec affaiblissement et bruit.
4. **Récepteur** : sélection, démodulation.
5. **Destinataire**.

## [EXPLANATION] Simplex et duplex
| Mode | Fonctionnement | Exemple |
| --- | --- | --- |
| Simplex | Chacun parle à son tour | Radiotéléphonie VHF |
| Duplex | Les deux sens en même temps | Téléphone |

Dans une liaison en simplex, qui émet n'entend pas. En modulation d'amplitude, deux émissions simultanées se mélangent en un sifflement. Chacun des pilotes peut croire que son message est passé.

## [EXPLANATION] Partager un canal
- **En fréquence** : chaque liaison a la sienne.
- **Dans le temps** : chacune émet dans son créneau.
- **Par code** : elles partagent la bande et se distinguent par leur code.

Le débit maximal d'un canal dépend de sa bande passante et du bruit : C = B log₂(1 + S/N).

## [EXPLANATION] Voix et liaison de données
| Critère | Voix | Liaison de données |
| --- | --- | --- |
| Rapidité | Immédiate | Délai variable |
| Trace écrite | Non, sauf enregistrement | Oui |
| Écoute par les autres équipages | Oui | Non |
| Situation urgente | Adaptée | Moins adaptée |

## [TERMINOLOGY] Vocabulaire
- **Service mobile** : liaisons entre stations au sol et aéronefs, ou entre aéronefs.
- **Service fixe** : liaisons entre points au sol, par exemple entre deux centres.
- **CPDLC** : échange de messages écrits entre contrôleur et pilote.

## [EXAMPLE] Exemple résolu
Un canal a une bande de 3 000 Hz et un rapport signal sur bruit de 30 dB, soit S/N = 1 000. Débit maximal théorique : 3 000 × log₂(1 001) ≈ **29 900 bit/s**. Aucun codage ne peut dépasser durablement cette limite sans erreurs.

## [SUMMARY] À retenir
- VHF vocale : un seul locuteur à la fois.
- Écouter avant d'émettre.
- La liaison de données complète la voix ; elle ne la remplace pas en urgence.

## [REVISION_QUESTIONS] Pour réviser
1. Pourquoi un micro bloqué gêne-t-il toute la fréquence ?
2. Quel mode utilise un téléphone ?
3. Quel avantage de la voix disparaît avec une liaison de données ?
