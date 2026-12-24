---
topic: principes-radar
title: Radar primaire et radar secondaire
minutes: 30
resources:
- citation: OACI, Doc 4444, PANS-ATM — Gestion du trafic aérien, chapitre 8, § 8.6.2 et 8.7.3
  scope: ICAO
  kind: REFERENCE
  edition: 16e édition (2016), version française consolidée (pages jusqu’à l’amendement 12)
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OACI, Annexe 2 — Règles de l’air, codes 7500, 7600 et 7700
  scope: ICAO
  kind: REFERENCE
  edition: 11e édition (juillet 2024), amendement 48, texte anglais
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OpenStax, University Physics (manuel libre, en anglais ; non vérifié ligne à ligne)
  scope: OTHER
  kind: FURTHER_READING
  url: https://openstax.org
---

## [OBJECTIVES] Objectifs
- Calculer une distance à partir d'un temps d'aller-retour.
- Comparer radar primaire, radar secondaire et ADS-B.
- Expliquer pourquoi l'identification précède le service.

## [INTRODUCTION] Introduction
Un point sur l'écran ne dit pas de quel avion il s'agit, ni toujours à quelle altitude il vole. Selon l'origine de l'information, le contrôleur dispose de plus ou moins d'éléments, avec des pannes différentes.

## [EXPLANATION] Mesurer une distance avec un écho
Une impulsion voyage à la vitesse de la lumière, jusqu'à la cible et retour :

distance = c × t / 2

Un NM aller-retour prend environ 12,4 microsecondes. Un écho reçu après 1 240 µs vient donc d'environ 100 NM.

## [EXPLANATION] Trois sources de surveillance
| Critère | Radar primaire (PSR) | Radar secondaire (SSR) | ADS-B |
| --- | --- | --- | --- |
| Principe | Écho sur l'aéronef | Interrogation du transpondeur | Position émise par l'aéronef |
| Équipement de bord | Aucun | Transpondeur | Émetteur et source de position |
| Identité | Non | Code ou adresse | Oui |
| Altitude | Non | Mode C ou S | Oui |

Le SSR interroge sur 1 030 MHz et reçoit sur 1 090 MHz. Le mode A donne un code à quatre chiffres de 0 à 7, soit 4 096 codes. Le mode C ajoute l'altitude-pression. Le mode S interroge un aéronef précis.

Le PSR voit un avion dont le transpondeur est en panne, mais il voit aussi des échos parasites : relief, pluie, oiseaux.

## [EXPLANATION verify] Identifier avant de servir
Le Doc 4444 (§ 8.6.2.1.1) demande d'établir l'identification de l'aéronef et d'en informer le pilote **avant** de fournir un service de surveillance. L'identification est maintenue jusqu'à la fin du service. Si elle est perdue, le pilote en est informé.

Codes réservés : **7500** intervention illicite, **7600** panne de communication, **7700** urgence.

## [TERMINOLOGY] Vocabulaire
- **Transpondeur** : équipement de bord qui répond aux interrogations.
- **Écho parasite** (*clutter*) : retour non désiré.
- **Code discret** : code attribué à un seul aéronef dans une zone.

## [EXAMPLE] Exemple d'application
L'étiquette d'un vol disparaît, mais un écho primaire continue sur la même trajectoire. Hypothèse raisonnable : panne de transpondeur. Ce n'est pas une certitude. Le contrôleur vérifie avec le pilote et n'utilise plus l'altitude affichée auparavant comme si elle était actuelle.

## [SUMMARY] À retenir
- PSR : écho, sans identité. SSR : réponse d'un transpondeur.
- L'ADS-B dépend de la position calculée à bord.
- Pas de service de surveillance sans identification.

## [REVISION_QUESTIONS] Pour réviser
1. À quelle distance correspond un écho reçu après 620 µs ?
2. Quel capteur voit un avion sans transpondeur ?
3. Pourquoi l'ADS-B est-il qualifié de « dépendant » ?
