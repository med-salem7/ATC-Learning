---
topic: analyse-mathematique
title: 'Dérivées et intégrales : décrire une évolution'
minutes: 30
resources:
- citation: OpenStax, Calculus, volume 1 (manuel libre, en anglais ; non consulté)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Interpréter une dérivée comme une vitesse d'évolution.
- Relier taux de montée, altitude et durée par une intégrale.
- Trouver un minimum en annulant une dérivée.

## [INTRODUCTION] Introduction
Le radar donne des positions. Ce qui intéresse le contrôleur, c'est leur évolution : à quelle vitesse, et jusqu'où ? L'analyse répond à ces deux questions.

## [EXPLANATION] La dérivée : à quelle vitesse ?
Si x(t) est la position, la dérivée x′(t) est la vitesse, et x″(t) l'accélération.

| Fonction | Dérivée |
| --- | --- |
| a (constante) | 0 |
| tⁿ | n tⁿ⁻¹ |
| sin t | cos t |
| eᵗ | eᵗ |
| u·v | u′v + uv′ |

- Dérivée positive : la grandeur augmente. Dérivée négative : elle diminue.
- Dérivée nulle avec changement de signe : maximum ou minimum.

## [EXPLANATION] L'intégrale : combien au total ?
L'intégrale additionne une évolution. Si le taux de montée v(t) est connu, l'altitude gagnée entre t₁ et t₂ est l'aire sous la courbe de v.

Avec un taux constant, l'aire est un rectangle : 1 500 ft/min pendant 4 min donnent 6 000 ft. Si le taux baisse régulièrement de 2 000 à 1 000 ft/min en 6 min, l'aire est un trapèze : (2 000 + 1 000) / 2 × 6 = 9 000 ft.

## [TERMINOLOGY] Vocabulaire
- **Dérivée** : limite du taux de variation quand l'intervalle tend vers zéro.
- **Primitive** : fonction dont la dérivée est la fonction donnée.
- **Extremum** : maximum ou minimum.

## [EXAMPLE] Exemple résolu : distance minimale entre deux avions
Deux avions au même niveau suivent des routes perpendiculaires vers un même point. A en est à 30 NM et vole à 8 NM/min. B en est à 40 NM et vole à 6 NM/min.

Le carré de leur distance est D²(t) = (30 − 8t)² + (40 − 6t)².

Sa dérivée est −16(30 − 8t) − 12(40 − 6t) = 200t − 960. Elle s'annule à **t = 4,8 min**.

Alors 30 − 8t = −8,4 et 40 − 6t = 11,2. Donc D = √(70,56 + 125,44) = √196 = **14 NM**.

Dériver D² plutôt que D évite la racine et donne le même instant.

## [SUMMARY] À retenir
- Dériver donne une vitesse d'évolution ; intégrer donne un total.
- Un minimum se cherche là où la dérivée s'annule.
- Vérifiez toujours les unités : NM/min et min donnent des NM.

## [REVISION_QUESTIONS] Pour réviser
1. Quelle est la dérivée de 3t² + 2t ?
2. Un avion descend à 1 800 ft/min pendant 5 min : quelle altitude perd-il ?
3. Pourquoi peut-on minimiser D² au lieu de D ?
