---
topic: algorithmique
title: Recherche, tri et complexité
minutes: 25
resources:
- citation: T. Cormen, C. Leiserson, R. Rivest, C. Stein, Introduction to Algorithms, MIT Press (non consulté)
  scope: OTHER
  kind: FURTHER_READING
---

## [OBJECTIVES] Objectifs
- Lire et écrire un algorithme simple en pseudo-code.
- Comparer la recherche linéaire et la recherche dichotomique.
- Estimer le coût d'un algorithme selon la taille des données.

## [INTRODUCTION] Introduction
Un système de contrôle retrouve un plan de vol parmi des milliers en une fraction de seconde. Le matériel aide, mais c'est surtout le choix de l'algorithme qui compte.

## [EXPLANATION] Deux façons de chercher
**Recherche linéaire** : on examine les éléments un par un. Elle marche sur toute liste, triée ou non. Dans le pire cas, n comparaisons.

**Recherche dichotomique** : sur une liste **triée**, on compare avec l'élément du milieu, puis on garde la moitié utile.

```
gauche = 0 ; droite = n - 1
tant que gauche <= droite :
    milieu = (gauche + droite) // 2
    si liste[milieu] == cible : renvoyer milieu
    si liste[milieu] < cible : gauche = milieu + 1
    sinon : droite = milieu - 1
renvoyer "absent"
```

La taille est divisée par deux à chaque tour : environ log₂(n) tours.

## [EXPLANATION] La complexité
La notation O(…) décrit la croissance du coût quand n augmente, sans les constantes.

| Algorithme | Coût (pire cas) |
| --- | --- |
| Recherche dichotomique | O(log n) |
| Recherche linéaire | O(n) |
| Tri fusion | O(n log n) |
| Comparaison de toutes les paires | O(n²) |

## [TERMINOLOGY] Vocabulaire
- **Algorithme** : suite finie d'étapes non ambiguës qui résout un problème.
- **Complexité** : évolution du temps ou de la mémoire nécessaire selon la taille des données.
- **Pire cas** : données qui demandent le plus de travail.

## [EXAMPLE] Exemple : comparer des paires d'aéronefs
Un outil pédagogique vérifie l'écart entre chaque paire d'aéronefs. Pour n aéronefs, il y a n(n − 1)/2 paires.

- 10 aéronefs : 45 paires.
- 100 aéronefs : 4 950 paires.

Multiplier le trafic par 10 multiplie le travail par environ 110. On réduit ce coût en ne comparant que des aéronefs proches.

## [SUMMARY] À retenir
- La dichotomie exige une liste triée.
- O(n²) devient vite coûteux.
- On choisit l'algorithme selon la taille et l'état des données.

## [REVISION_QUESTIONS] Pour réviser
1. Combien de tours au plus pour une dichotomie sur 1 000 éléments ?
2. Combien de paires pour 20 aéronefs ?
3. Quand une recherche linéaire est-elle préférable ?
