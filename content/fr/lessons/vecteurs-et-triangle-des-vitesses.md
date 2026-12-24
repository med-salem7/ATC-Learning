---
topic: algebre
title: Vecteurs et triangle des vitesses
minutes: 25
resources:
- citation: OpenStax, University Physics (manuel libre, en anglais ; non vérifié ligne à ligne)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Additionner deux vecteurs par leurs composantes.
- Relier vitesse air, vent et vitesse sol.
- Estimer une dérive et une vitesse sol sans calculatrice.

## [INTRODUCTION] Introduction
Un avion garde son nez au 090 mais avance vers le 095 : le vent l'a déporté. L'addition de vecteurs explique cet écart. Un contrôleur s'en sert sans le dire chaque fois qu'il prévoit où sera un aéronef dans deux minutes.

## [EXPLANATION] Composantes d'un vecteur
Un vecteur a une norme et une direction. En aéronautique, l'angle θ se compte depuis le nord, dans le sens horaire. Avec x vers l'est et y vers le nord :

- x = V · sin θ
- y = V · cos θ

Attention : le cours de mathématiques mesure habituellement l'angle depuis l'axe x, dans le sens inverse. Les rôles du sinus et du cosinus sont donc échangés ici.

Deux vecteurs s'additionnent composante par composante. La norme du résultat vaut √(x² + y²).

## [EXPLANATION] Le triangle des vitesses
Vitesse sol = vitesse air + vent (somme de vecteurs, pas de nombres).

Le vent est annoncé par la direction **d'où il vient**. Un vent du 360 pousse vers le sud. On décompose le vent par rapport à la route, avec α l'angle entre la route et la direction d'où vient le vent :

- vent de face = W · cos α (négatif : vent arrière) ;
- vent traversier = W · sin α.

Pour une petite dérive : dérive en degrés ≈ 60 × vent traversier / vitesse air. C'est une approximation, fondée sur le fait que 1 radian vaut environ 57°, arrondi à 60.

## [TERMINOLOGY] Vocabulaire
| Terme | Sens |
| --- | --- |
| Cap | Direction du nez de l'avion |
| Route | Direction suivie au sol |
| Dérive | Angle entre le cap et la route |
| TAS | Vitesse vraie par rapport à l'air |
| GS | Vitesse par rapport au sol |

## [EXAMPLE] Exemple résolu
Un avion vole cap 090, TAS 240 kt. Vent du 360 pour 20 kt.

1. Le vent vient de la gauche, à 90° du cap : vent traversier 20 kt, vent de face nul.
2. Dérive ≈ 60 × 20 / 240 = 5°, vers la droite. La route est donc environ 095.
3. Vitesse sol = √(240² + 20²) ≈ 241 kt.

Pour suivre la route 090, le pilote prendrait un cap proche de 085.

## [SUMMARY] À retenir
- On additionne des composantes, jamais directement des normes.
- Le vent est nommé par son origine.
- Dérive ≈ 60 × vent traversier / TAS, pour les petits angles.

## [REVISION_QUESTIONS] Pour réviser
1. Un vent du 270 pousse-t-il vers l'est ou vers l'ouest ?
2. TAS 120 kt, vent traversier 10 kt : quelle dérive approximative ?
3. Pourquoi la vitesse sol dépend-elle peu d'un faible vent plein travers ?
