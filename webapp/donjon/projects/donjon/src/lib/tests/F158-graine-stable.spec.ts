import { AleatoireUtils } from "../utils/jeu/aleatoire-utils";
import { TestUtils } from "../utils/test-utils";
import { actions } from "./scenario_actions";

// ===========================================================================
//    [F158] STABILITÉ DU HASARD À GRAINE (rand-seed / mulberry32)
// ===========================================================================
// Les .sol et .rec ne stockent que les graines : une même graine doit donner
// exactement la même suite de tirages d'une version à l'autre de la librairie
// rand-seed. Valeurs de référence capturées avec rand-seed 1.0.2 (avant la
// mise à jour en 3.1.0). Si un de ces tests casse, les sauvegardes existantes
// ne rejoueront plus à l'identique.

const JEU = `
Le tripot est un lieu.
action parier:
  sélectionner un nombre compris entre 1 et 6.
  dire "Dé : [mémoire nombre].".
fin action
action tamiser:
  si un tirage à 1 chance sur 3 réussit:
    dire "Pépite.".
  sinon
    dire "Vase.".
  fin si
fin action`;

const SUITES: { [graine: string]: number[] } = {
  "0.3017206846001985": [0.532709589228034, 0.9551061282400042, 0.4276125989854336, 0.3113955045118928, 0.5706586309242994, 0.01832442870363593, 0.6550506164785475, 0.7101825613062829, 0.8658059211447835, 0.32837222795933485],
  "donjon": [0.3381954107899219, 0.12896453100256622, 0.8745932360179722, 0.34537277347408235, 0.9874820946715772, 0.16231021098792553, 0.9219225817359984, 0.33176005468703806, 0.6891223397105932, 0.28258825559169054],
  "42": [0.7156474594958127, 0.3639610519167036, 0.9769717876333743, 0.06116402451880276, 0.26107084937393665, 0.600233341800049, 0.0941703652497381, 0.5342163001187146, 0.06207808433100581, 0.9770172676071525],
  "": [0.6299185266252607, 0.06377191701903939, 0.8529820684343576, 0.2303017016965896, 0.11267892271280289, 0.1543871508911252, 0.23436743929050863, 0.1592171706724912, 0.6739345656242222, 0.7745984503999352],
};

describe('[F158] Stabilité du hasard à graine', () => {

  it('[F158-T001] une graine donne toujours la même suite de nombres', () => {
    for (const graine of Object.keys(SUITES)) {
      AleatoireUtils.init(graine);
      const suite = Array.from({ length: 10 }, () => AleatoireUtils.nombre());
      expect(suite, `graine « ${graine} »`).toEqual(SUITES[graine]);
    }
  });

  it('[F158-T002] une graine donne toujours les mêmes entiers (dé à 6 faces)', () => {
    AleatoireUtils.init("dé");
    const des = Array.from({ length: 30 }, () => AleatoireUtils.nombreEntierPositif(1, 6));
    expect(des).toEqual([6, 5, 3, 3, 1, 2, 6, 3, 3, 2, 5, 2, 2, 1, 5, 2, 3, 5, 4, 5, 5, 6, 6, 5, 5, 4, 1, 5, 2, 1]);
  });

  it('[F158-T003] la suite reste identique sur une longue partie (100 000 tirages)', () => {
    AleatoireUtils.init("longue");
    for (let i = 0; i < 99995; i++) {
      AleatoireUtils.nombre();
    }
    const fin = Array.from({ length: 5 }, () => AleatoireUtils.nombre());
    expect(fin).toEqual([0.858680893201381, 0.6328559585381299, 0.7379190770443529, 0.5138086751103401, 0.9631618086714298]);
  });

  it('[F158-T004] restaurer un instantané reprend la suite au même point', () => {
    AleatoireUtils.init("donjon");
    for (let i = 0; i < 4; i++) {
      AleatoireUtils.nombre();
    }
    const snap = AleatoireUtils.instantane()!;
    AleatoireUtils.init("autre graine");
    AleatoireUtils.restaurer(snap);
    const suite = Array.from({ length: 6 }, () => AleatoireUtils.nombre());
    expect(suite).toEqual(SUITES["donjon"].slice(4));
  });

  it('[F158-T005] une partie à graine fixe produit toujours les mêmes sorties', () => {
    const ctx = TestUtils.genererEtCommencerLeJeu(actions + JEU);
    ctx.nouvelleGraineAleatoire("partie");
    const sorties: string[] = [];
    for (let i = 0; i < 6; i++) {
      sorties.push(ctx.com.executerCommande("parier", false).sortie);
      sorties.push(ctx.com.executerCommande("tamiser", false).sortie);
    }
    expect(sorties).toEqual([
      "Dé : 2.{N}", "Vase.{N}",
      "Dé : 1.{N}", "Vase.{N}",
      "Dé : 5.{N}", "Vase.{N}",
      "Dé : 6.{N}", "Vase.{N}",
      "Dé : 6.{N}", "Vase.{N}",
      "Dé : 5.{N}", "Pépite.{N}",
    ]);
  });

});
