---
topic: signaux
title: 'Signaux : fréquence, bruit et numérisation'
minutes: 25
resources:
- citation: A. Oppenheim, A. Willsky, Signals and Systems (non consulté)
  scope: OTHER
  kind: FURTHER_READING
---

## [OBJECTIVES] Objectifs
- Décrire un signal dans le temps et en fréquence.
- Calculer avec des décibels.
- Choisir une fréquence d'échantillonnage.

## [INTRODUCTION] Introduction
Le micro transforme la voix en tension électrique. Pour l'enregistrer ou l'envoyer sur un réseau numérique, il faut la mesurer très régulièrement. À quel rythme, et avec quelle précision ?

## [EXPLANATION] Temps et fréquence
Un signal périodique de période T a pour fréquence f = 1 / T. Un signal complexe peut être décrit comme une somme de sinusoïdes : c'est son **spectre**. La **bande passante** est l'intervalle de fréquences utile ou transmis.

Un **filtre** garde certaines fréquences. Passe-bas : les basses. Passe-haut : les hautes. Passe-bande : un intervalle.

## [EXPLANATION] Signal, bruit et décibels
Un rapport de puissances s'exprime en décibels : G = 10 log₁₀(P₂ / P₁).

| Rapport de puissance | Décibels |
| --- | --- |
| × 2 | + 3 dB |
| × 10 | + 10 dB |
| × 100 | + 20 dB |
| ÷ 2 | − 3 dB |

Les gains successifs s'additionnent. Le **rapport signal sur bruit** compare la puissance utile à celle du bruit : amplifier les deux ensemble ne l'améliore pas.

## [EXPLANATION] Numériser
1. **Échantillonner** : mesurer à intervalles réguliers. La fréquence d'échantillonnage doit dépasser le **double** de la plus haute fréquence du signal (critère de Nyquist-Shannon).
2. **Quantifier** : arrondir chaque mesure. n bits donnent 2ⁿ niveaux.
3. **Coder** : écrire le résultat en binaire.

Si l'on échantillonne trop lentement, de fausses fréquences apparaissent : c'est le **repliement**.

## [TERMINOLOGY] Vocabulaire
- **Analogique** : qui varie de façon continue.
- **Numérique** : représenté par des nombres.
- **Atténuation** : perte de puissance pendant le trajet.

## [EXAMPLE] Exemple résolu
La téléphonie transmet la voix entre 300 et 3 400 Hz environ. On échantillonne à 8 000 Hz, plus que 2 × 3 400 = 6 800 Hz. Avec 8 bits par mesure, le débit est 8 000 × 8 = **64 kbit/s**.

## [SUMMARY] À retenir
- + 3 dB : puissance doublée. + 10 dB : puissance multipliée par 10.
- Échantillonner à plus du double de la fréquence maximale.
- Plus de bits : plus de précision, plus de débit.

## [REVISION_QUESTIONS] Pour réviser
1. Combien de décibels pour une puissance multipliée par 1 000 ?
2. Quelle fréquence minimale pour numériser un signal limité à 5 kHz ?
3. Combien de niveaux avec 10 bits ?
