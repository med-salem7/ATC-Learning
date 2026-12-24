---
topic: principes-radio
title: Ondes radio et portée en VHF
minutes: 25
resources:
- citation: OACI, Annexe 10, volume I — Aides radio à la navigation, § 3.1 et 3.3
  scope: ICAO
  kind: REFERENCE
  edition: Copie consolidée publiée par l’OFAC, texte anglais
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OpenStax, University Physics (manuel libre, en anglais ; non vérifié ligne à ligne)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Calculer une longueur d'onde à partir d'une fréquence.
- Expliquer pourquoi la portée VHF dépend de l'altitude.
- Décrire la modulation d'amplitude.

## [INTRODUCTION] Introduction
Un avion au sol n'entend pas un centre éloigné, alors qu'un avion en croisière au même endroit l'entend très bien. La radio n'est pas en panne : c'est la courbure de la Terre.

## [EXPLANATION] Fréquence et longueur d'onde
λ = c / f. En pratique : λ (m) ≈ 300 / f (MHz).

| Bande | Fréquences |
| --- | --- |
| MF | 300 kHz à 3 MHz |
| HF | 3 à 30 MHz |
| VHF | 30 à 300 MHz |
| UHF | 300 MHz à 3 GHz |

La dimension d'une antenne est liée à λ. Un quart d'onde à 120 MHz mesure environ 0,6 m.

## [EXPLANATION] Portée optique
En VHF, l'onde se propage presque en ligne droite. La réfraction de l'atmosphère la courbe un peu. Une formule usuelle de portée théorique est :

d (NM) ≈ 1,23 × (√h₁ + √h₂), avec les hauteurs d'antenne en pieds.

C'est un maximum théorique. Le relief, la puissance et l'installation la réduisent. La HF, elle, peut être renvoyée par l'ionosphère et porter bien plus loin, avec une qualité variable.

## [EXPLANATION] Moduler pour transmettre la voix
En modulation d'amplitude (AM), l'amplitude de la porteuse suit la voix. La radiotéléphonie aéronautique VHF utilise l'AM. Si deux stations émettent ensemble, on entend un sifflement ou un mélange : l'interférence se remarque, alors qu'en FM la station la plus forte masquerait l'autre.

## [TERMINOLOGY] Vocabulaire
- **Porteuse** : onde de haute fréquence qui transporte l'information.
- **Bande passante** : intervalle de fréquences occupé par le signal.
- **Portée optique** : distance limitée par l'horizon radioélectrique.

## [EXAMPLE] Exemple résolu
Station au sol négligée (h₁ ≈ 0), avion à 10 000 ft : d ≈ 1,23 × 100 = 123 NM. À 2 500 ft : 1,23 × 50 ≈ 62 NM.

Diviser l'altitude par quatre divise la portée par deux.

## [SUMMARY] À retenir
- λ (m) ≈ 300 / f (MHz).
- La portée VHF varie comme la racine de la hauteur.
- Deux émissions simultanées en AM se brouillent : on écoute avant d'émettre.

## [REVISION_QUESTIONS] Pour réviser
1. Quelle est la longueur d'onde à 150 MHz ?
2. Quelle portée théorique à 40 000 ft, station au sol négligée ?
3. Pourquoi utilise-t-on encore la HF au-dessus des océans ?
