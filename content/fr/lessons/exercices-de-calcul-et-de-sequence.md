---
topic: exercices-gestion-trafic
title: 'Exercices : temps, conflits et séquences'
minutes: 35
resources:
- citation: OACI, Doc 4444, PANS-ATM — Gestion du trafic aérien, § 5.3.2, 5.8 et 8.7.3
  scope: ICAO
  kind: REFERENCE
  edition: 16e édition (2016), version française consolidée (pages jusqu’à l’amendement 12)
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: 'AIP Tunisie et réglementation nationale : dispositions applicables à ajouter et à vérifier
    (non consultées)'
  scope: NATIONAL
  kind: REFERENCE
---

## [OBJECTIVES] Objectifs
- Calculer mentalement des temps et des distances.
- Détecter un conflit à partir de données simples.
- Justifier une séquence.

## [INTRODUCTION] Introduction
Prenez une feuille et cachez les solutions. Tous les trafics sont **fictifs**. Les minimums utilisés sont ceux indiqués dans l'énoncé ; en exploitation, seuls comptent ceux de l'organisme.

## [EXPLANATION] Trois outils de calcul mental
1. **NM par minute** = vitesse sol / 60. 480 kt → 8 ; 300 kt → 5 ; 240 kt → 4 ; 180 kt → 3.
2. **Rapprochement** : face à face, on additionne les vitesses. Même route, on les soustrait.
3. **Changement de niveau** : durée = différence d'altitude / taux.

## [EXPLANATION 3d=radar-approach] Méthode pour un exercice
- Dessiner la situation.
- Écrire les heures aux points importants.
- Comparer avec le minimum de l'énoncé.
- Proposer **une** action, puis vérifier qu'elle ne crée pas un autre conflit.

## [TERMINOLOGY] Vocabulaire
- **Vitesse de rapprochement** : variation de la distance entre deux mobiles.
- **Temps au croisement** : écart entre les passages au même point.
- **Marge** : valeur obtenue moins minimum exigé.

## [EXAMPLE] Exercice 1 : le rattrapage
Deux avions sont sur la même route au FL 90. B, à 300 kt, est 12 NM derrière A, à 240 kt. Minimum de l'exercice : 5 NM.

**Solution.** B gagne 5 − 4 = 1 NM/min. Il peut perdre 12 − 5 = 7 NM : le minimum est atteint dans **7 min**. Il faut agir avant. Exemple : ramener B à 240 kt assez tôt.

## [EXAMPLE] Exercice 2 : la descente croisée
A est au FL 130 et doit descendre au FL 90 à 2 000 ft/min. C arrive en face au FL 110. Ils sont à 50 NM ; chacun vole à 300 kt.

**Solution.** Rapprochement : 5 + 5 = 10 NM/min, croisement dans 5 min. A descend de 4 000 ft en 2 min. Il est donc établi au FL 90, à 2 000 ft sous C, alors qu'il reste 50 − 20 = **30 NM**. La descente est possible si elle commence **tout de suite**.

Et si elle commence 3 min plus tard ? Il reste 20 NM au début. Après 2 min, les deux avions se croisent au moment où A atteint le FL 90 : la traversée du FL 110 se fait à 10 NM, et 1 000 ft au-dessous de C sont acquis à 5 NM. **Aucune marge** : solution à rejeter.

## [EXAMPLE] Exercice 3 : la finale
Finale unique, trois avions à 180 kt. Ordre naturel : GROS-PORTEUR, MOYEN, FAIBLE. Minimums de sillage de l'exercice : 5 NM derrière un GROS-PORTEUR pour un MOYEN, 6 NM pour un FAIBLE ; 5 NM entre MOYEN et FAIBLE ; 3 NM dans les autres cas.

| Ordre | Espacements | Total |
| --- | --- | --- |
| GROS-PORTEUR, MOYEN, FAIBLE | 5 + 5 | 10 NM |
| FAIBLE, MOYEN, GROS-PORTEUR | 3 + 3 | 6 NM |

**Solution.** Le second ordre gagne 4 NM, soit 4 / 3 min ≈ 1 min 20 s. Mais en pratique un avion léger est souvent plus lent : le gain disparaît s'il faut attendre derrière lui. On compare donc les deux effets.

## [SUMMARY] À retenir
- Vitesse sol / 60 = NM par minute.
- Une bonne solution lancée trop tard devient une mauvaise solution.
- L'ordre dans la séquence change la distance totale.

## [REVISION_QUESTIONS] Pour réviser
1. Deux avions face à face à 420 et 480 kt, à 90 NM : dans combien de temps se croisent-ils ?
2. Exercice 1 : que devient le délai si B vole à 270 kt ?
3. Exercice 2 : quel taux de descente donnerait plus de marge, et que faut-il demander au pilote ?
