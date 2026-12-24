---
topic: systemes-information
title: 'Systèmes d''information : données, disponibilité, intégrité'
minutes: 25
resources:
- citation: C. Date, An Introduction to Database Systems (non consulté)
  scope: OTHER
  kind: FURTHER_READING
---

## [OBJECTIVES] Objectifs
- Décrire les composants d'un système d'information.
- Organiser des données sans les répéter.
- Distinguer disponibilité, intégrité et confidentialité.

## [INTRODUCTION] Introduction
Un plan de vol passe par plusieurs systèmes avant d'apparaître devant un contrôleur. Si l'un d'eux modifie un niveau par erreur, l'affichage reste net, mais il est faux. Une donnée visible n'est pas forcément une donnée juste.

## [EXPLANATION] Les composants
Un système d'information réunit des **personnes**, des **procédures**, des **données**, des **logiciels** et du **matériel**. Remplacer l'ordinateur sans adapter la procédure ne règle qu'une partie du problème.

## [EXPLANATION] Une base de données relationnelle
Les données sont rangées dans des tables liées par des clés.

| Table | Clé | Contenu |
| --- | --- | --- |
| Aéronef | immatriculation | type, catégorie de sillage |
| Vol | identifiant du vol | indicatif, départ, arrivée, immatriculation |

Le type est écrit **une seule fois**, dans la table Aéronef. S'il était recopié dans chaque vol, une correction oubliée créerait deux vérités.

Une **transaction** regroupe plusieurs modifications : elles réussissent toutes, ou aucune n'est gardée.

## [EXPLANATION] Trois propriétés à protéger
| Propriété | Question | Exemple d'atteinte |
| --- | --- | --- |
| Disponibilité | Le service répond-il ? | Serveur arrêté |
| Intégrité | La donnée est-elle exacte et complète ? | Niveau modifié pendant un transfert |
| Confidentialité | Qui peut lire ? | Compte partagé |

La **redondance** protège la disponibilité. Elle ne protège pas l'intégrité : deux serveurs copient très bien la même erreur. Les sauvegardes, les contrôles de cohérence et la vérification humaine complètent la protection.

## [TERMINOLOGY] Vocabulaire
- **Clé primaire** : valeur qui identifie une ligne de façon unique.
- **Mode dégradé** : fonctionnement prévu avec des fonctions réduites.
- **Journal** : enregistrement daté des événements.

## [EXAMPLE] Exemple résolu : disponibilité
Un système indisponible 0,1 % du temps l'est pendant 0,001 × 8 760 h ≈ **8,8 h par an**. Deux systèmes identiques et réellement indépendants seraient indisponibles ensemble 0,0001 % du temps, soit environ **32 secondes par an**. Une cause commune, comme une coupure de courant, annule ce bénéfice.

## [SUMMARY] À retenir
- Une donnée, un seul endroit.
- Disponible ne veut pas dire exact.
- Le mode dégradé se prépare et s'exerce avant la panne.

## [REVISION_QUESTIONS] Pour réviser
1. Pourquoi ne pas répéter le type d'aéronef dans chaque vol ?
2. Quelle propriété est atteinte si un inconnu lit les données ?
3. Pourquoi une sauvegarde reste-t-elle utile avec deux serveurs ?
