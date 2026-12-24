---
topic: reseaux-informatiques
title: 'Réseaux : couches, adresses et protocoles'
minutes: 25
resources:
- citation: 'J. Kurose, K. Ross, Computer Networking: A Top-Down Approach (non consulté)'
  scope: OTHER
  kind: FURTHER_READING
---

## [OBJECTIVES] Objectifs
- Expliquer le découpage d'un réseau en couches.
- Distinguer adresse, routage et transport.
- Choisir entre un transport fiable et un transport rapide.

## [INTRODUCTION] Introduction
La voix, les pistes radar et les plans de vol peuvent circuler sur des réseaux de même technologie. Pourtant leurs besoins diffèrent : une voix en retard gêne, un plan de vol incomplet est inutilisable.

## [EXPLANATION] Les couches
Chaque couche rend un service à la couche supérieure, sans que celle-ci connaisse les détails.

| Couche (modèle Internet) | Rôle | Exemple |
| --- | --- | --- |
| Application | Donner un sens aux données | HTTP, messagerie |
| Transport | Relier deux programmes | TCP, UDP |
| Internet | Acheminer entre réseaux | IP |
| Accès au réseau | Transmettre sur un support | Ethernet, Wi-Fi |

## [EXPLANATION] Adresser et acheminer
Une adresse **IP** désigne une machine sur le réseau. Un **routeur** lit l'adresse de destination et envoie le paquet vers le réseau suivant. S'il existe plusieurs chemins, le trafic peut contourner une panne.

Le **DNS** traduit un nom en adresse.

## [EXPLANATION] TCP ou UDP ?
| Critère | TCP | UDP |
| --- | --- | --- |
| Livraison | Vérifiée, renvoyée si perdue | Non vérifiée |
| Ordre | Garanti | Non garanti |
| Délai | Variable | Faible |
| Usage type | Fichier, page, message | Voix, flux en direct |

## [EXPLANATION] Protéger un réseau
Séparer les réseaux selon leur rôle, filtrer les échanges avec un **pare-feu**, chiffrer les liaisons, tenir les équipements à jour et surveiller les journaux. Aucune mesure ne suffit seule.

## [TERMINOLOGY] Vocabulaire
- **Paquet** : bloc de données avec adresses de départ et d'arrivée.
- **Latence** : délai entre émission et réception.
- **Débit** : quantité de données transmise par seconde.

## [EXAMPLE] Exemple résolu
Transmettre un fichier de 6 Mo sur une liaison à 2 Mbit/s : 6 × 8 = 48 Mbit, soit 48 / 2 = **24 s**, sans compter les en-têtes. La confusion entre octet et bit donnerait 3 s, une erreur d'un facteur 8.

## [SUMMARY] À retenir
- Chaque couche a un rôle limité.
- TCP garantit, UDP accélère.
- 1 octet = 8 bits.

## [REVISION_QUESTIONS] Pour réviser
1. Quel équipement achemine un paquet d'un réseau à un autre ?
2. Pourquoi une voix en direct tolère-t-elle mieux une perte qu'un retard ?
3. Combien de temps pour 1 Mo à 1 Mbit/s ?
