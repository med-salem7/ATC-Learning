---
topic: communication-navigation-surveillance
title: 'CNS : communiquer, naviguer, surveiller'
minutes: 30
resources:
- citation: OACI, Annexe 11 — Services de la circulation aérienne, définitions
  scope: ICAO
  kind: REFERENCE
  edition: 15e édition (juillet 2018), texte anglais consolidé
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OACI, Annexe 10, volume I — Aides radio à la navigation, définitions
  scope: ICAO
  kind: REFERENCE
  edition: Copie consolidée publiée par l’OFAC, texte anglais
  verifiedOn: '2026-12-24'
  url: https://www.bazl.admin.ch/en/annexes-to-the-convention-on-international-civil-aviation-icao
- citation: OACI, Doc 4444, PANS-ATM — Gestion du trafic aérien, chapitre 8, § 8.7.3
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
- Expliquer les trois fonctions du CNS.
- Distinguer RNAV et RNP.
- Prévoir les effets d'une panne sur le service rendu.

## [INTRODUCTION] Introduction
La séparation que l'on peut appliquer dépend de trois questions : peut-on parler à l'avion, sait-il où il est, et le voyons-nous ? Le CNS réunit les systèmes qui y répondent.

## [EXPLANATION] Les trois fonctions
| Fonction | Question | Moyens |
| --- | --- | --- |
| Communication | Puis-je transmettre une instruction ? | VHF, HF, liaison de données |
| Navigation | L'avion suit-il sa route ? | VOR, DME, ILS, GNSS, centrale inertielle |
| Surveillance | Est-ce que je connais sa position ? | Radar primaire, SSR, ADS-B, multilatération |

La gestion du trafic (ATM) s'appuie sur ces trois fonctions.

## [EXPLANATION verify] La navigation fondée sur les performances
On ne demande plus à l'avion un équipement précis, mais une **performance**. La navigation de surface permet de suivre une trajectoire quelconque dans la couverture des aides ou selon les capacités des moyens de bord.

- **RNAV X** : précision latérale de X NM pendant au moins 95 % du temps de vol.
- **RNP X** : même idée, avec en plus une **surveillance à bord** des performances et une **alerte** à l'équipage.

Le manuel PBN (Doc 9613) détaille ces spécifications. Il n'a pas été consulté.

## [EXPLANATION] Le GNSS
Le récepteur mesure sa distance à plusieurs satellites. Il en faut au moins **quatre**, car il doit trouver trois coordonnées et l'erreur de son horloge. Le signal reçu est très faible : il peut être brouillé, ou imité par un signal trompeur. Les moyens au sol gardent donc leur utilité.

## [EXPLANATION] ADS-B
L'avion calcule sa position et la **diffuse**. La mise à jour est rapide et la station au sol est simple. Mais la position affichée dépend de la navigation de l'avion : si celle-ci est fausse, la surveillance l'est aussi.

## [TERMINOLOGY] Vocabulaire
- **Intégrité** : confiance dans l'exactitude, avec alerte en cas d'erreur.
- **Multilatération** : calcul d'une position à partir des instants d'arrivée d'un signal à plusieurs stations.
- **Mode commun** : même cause qui touche plusieurs fonctions.

## [EXAMPLE] Exemple d'analyse
Plusieurs équipages signalent une perte du GNSS dans la même région. Un secteur emploie l'ADS-B et des routes RNAV.

- Navigation : certains avions demandent des caps ou des aides au sol.
- Surveillance : les positions ADS-B peuvent manquer ou se dégrader.

**Une seule cause touche deux fonctions.** Le radar et le VOR/DME, qui n'en dépendent pas, prennent toute leur valeur.

## [SUMMARY] À retenir
- C : parler. N : se situer. S : voir.
- RNP = RNAV avec surveillance et alerte à bord.
- Cherchez toujours ce que deux systèmes ont en commun.

## [REVISION_QUESTIONS] Pour réviser
1. Pourquoi faut-il quatre satellites ?
2. Qu'ajoute une spécification RNP ?
3. Une panne de radio change-t-elle la surveillance ?
