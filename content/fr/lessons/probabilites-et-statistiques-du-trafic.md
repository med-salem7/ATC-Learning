---
topic: probabilites-statistiques
title: Probabilités et statistiques appliquées au trafic
minutes: 30
resources:
- citation: OpenStax, Introductory Statistics (manuel libre, en anglais ; non consulté)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Calculer et interpréter moyenne, médiane et écart type.
- Combiner des probabilités indépendantes.
- Utiliser la loi de Poisson pour des arrivées aléatoires.

## [INTRODUCTION] Introduction
Une moyenne de 30 arrivées par heure ne dit pas qu'un avion arrive toutes les deux minutes. Certaines périodes sont vides, d'autres chargées. La statistique décrit cette dispersion.

## [EXPLANATION] Résumer des données
Retards de cinq vols, en minutes : 2, 3, 4, 5, 36.

- **Moyenne** : 50 / 5 = 10 min.
- **Médiane** : 4 min, valeur centrale de la série triée.

Un seul vol très en retard tire la moyenne. La médiane décrit mieux le vol « habituel ». L'**écart type** mesure la dispersion autour de la moyenne.

## [EXPLANATION] Combiner des probabilités
- Événements **indépendants** : P(A et B) = P(A) × P(B).
- Au moins un des deux : P(A ou B) = P(A) + P(B) − P(A et B).
- Probabilité conditionnelle : P(A sachant B) = P(A et B) / P(B).

Deux protections indépendantes qui échouent chacune 1 fois sur 1 000 échouent ensemble 1 fois sur un million. Si elles partagent une même alimentation électrique, elles ne sont **plus indépendantes** et ce calcul devient faux.

## [EXPLANATION] La loi de Poisson
Pour des événements indépendants, de fréquence moyenne λ sur un intervalle :

P(k événements) = e^(−λ) × λᵏ / k!

C'est un premier modèle. Un trafic régulé par le contrôle est moins aléatoire que ce que cette loi prévoit.

## [TERMINOLOGY] Vocabulaire
- **Écart type** : racine carrée de la moyenne des carrés des écarts.
- **Échantillon** : partie observée d'une population.
- **Corrélation** : variation liée de deux grandeurs. Elle ne prouve pas une cause.

## [EXAMPLE] Exemple résolu
Il arrive en moyenne 30 avions par heure, soit λ = 3 en 6 minutes. Avec la loi de Poisson :

- aucun avion : e⁻³ ≈ **5 %** ;
- plus de cinq avions : 1 − P(0 à 5) ≈ **8 %**.

Le secteur connaît donc, avec la même moyenne, des périodes vides et des périodes deux fois plus chargées.

## [SUMMARY] À retenir
- La moyenne seule cache la dispersion.
- On ne multiplie des probabilités que si les événements sont indépendants.
- Corrélation n'est pas causalité.

## [REVISION_QUESTIONS] Pour réviser
1. Quelle est la médiane de 1, 2, 2, 9, 11 ?
2. Deux systèmes indépendants tombent en panne avec une probabilité de 0,01 : quelle probabilité que les deux soient en panne ?
3. Pourquoi une alimentation commune change-t-elle le calcul ?
