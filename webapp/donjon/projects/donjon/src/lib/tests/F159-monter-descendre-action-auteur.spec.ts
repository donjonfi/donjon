import { Abreviations } from "../utils/jeu/abreviations";
import { TestUtils } from "../utils/test-utils";
import { actions } from "./scenario_actions";

// [F159] Actions d'auteur « monter » / « descendre » vs raccourcis joueur
// (« monter » → « aller en haut », « descendre » → « aller en bas », seulement si un seul mot).
// Cas Discord : monter sur un support puis en descendre.
// Contournement : l'auteur neutralise le raccourci en le faisant pointer vers lui-même
// (« L'abréviation descendre correspond à "descendre". ») — les abréviations du scénario
// sont prioritaires sur celles du moteur.

/** Même chaîne que le lecteur : abréviations puis exécution. */
function jouer(ctx: any, saisie: string): { cmd: string, sortie: string } {
    const cmd = Abreviations.obtenirCommandeComplete(saisie, ctx.jeu.abreviations, ctx.jeu.lieux, ctx.jeu.objets);
    const sortie = ctx.com.executerCommande(cmd, false).sortie;
    return { cmd, sortie };
}

function idLieu(ctx: any, nom: string): number {
    return ctx.jeu.lieux.find((l: any) => l.nom == nom).id;
}

// Exemple proposé sur Discord (monter sur un tabouret et en descendre).
const EXEMPLE_TABOURET = `
L'abréviation monter correspond à "monter".
L'abréviation descendre correspond à "descendre".

escaladé est un état.

Le salon est un lieu.
"Un salon modeste. Un tabouret trône au milieu de la pièce."

Le tabouret est un support dans le salon.
Sa description est "Un tabouret en bois, assez solide pour qu’on monte dessus.".

action monter sur ceci:
  définitions:
    ceci est un support.
  phase prérequis:
    si ceci est escaladé, refuser "Vous êtes déjà sur [intitulé ceci].".
  phase exécution:
    changer ceci est escaladé.
  phase épilogue:
    dire "Vous montez sur [intitulé ceci]. La vue est imprenable.".
fin action

action monter:
  phase prérequis:
    si le tabouret est escaladé, refuser "Vous êtes déjà sur le tabouret.".
  phase exécution:
    changer le tabouret est escaladé.
  phase épilogue:
    dire "Vous montez sur le tabouret. La vue est imprenable.".
fin action

action descendre de ceci:
  définitions:
    ceci est un support.
  phase prérequis:
    si ceci n’est pas escaladé, refuser "Vous n’êtes pas sur [intitulé ceci].".
  phase exécution:
    changer ceci n’est plus escaladé.
  phase épilogue:
    dire "Vous redescendez. Vous voilà de nouveau sur la terre ferme.".
fin action

action descendre:
  phase prérequis:
    si le tabouret n’est pas escaladé, refuser "Vous avez déjà les pieds sur terre.".
  phase exécution:
    changer le tabouret n’est plus escaladé.
  phase épilogue:
    dire "Vous redescendez du tabouret.".
fin action
`;

describe('Exemple complet : tabouret (F159)', () => {

    it('[F159-T100] monter / descendre seuls et avec complément, avec suivi de l’état', () => {
        const ctx = TestUtils.genererEtCommencerLeJeu(actions + EXEMPLE_TABOURET);
        expect(ctx.jeu.tamponErreurs, ctx.jeu.tamponErreurs.join('\n')).toEqual([]);
        const etapes: [string, string][] = [
            ['descendre', 'Vous avez déjà les pieds sur terre.'],
            ['monter', 'Vous montez sur le tabouret.'],
            ['monter', 'Vous êtes déjà sur le tabouret.'],
            ['monter sur le tabouret', 'Vous êtes déjà sur le tabouret.'],
            ['descendre du tabouret', 'terre ferme'],
            ['monter sur le tabouret', 'Vous montez sur le tabouret.'],
            ['descendre', 'Vous redescendez du tabouret.'],
            ['descendre du tabouret', 'Vous n’êtes pas sur le tabouret.'],
            ['monter sur tabouret', 'Vous montez sur le tabouret.'],
            ['descendre du tabouret', 'terre ferme'],
        ];
        for (const [saisie, attendu] of etapes) {
            const r = jouer(ctx, saisie);
            expect(r.sortie, saisie + ' → ' + r.cmd + ' => ' + r.sortie).toContain(attendu);
        }
    });

});

const CAS = [
    { verbe: 'monter', direction: 'en haut', court: 'h', lieuVoisin: 'grenier' },
    { verbe: 'descendre', direction: 'en bas', court: 'b', lieuVoisin: 'cave' },
];

for (const c of CAS) {

    const VERBE = c.verbe.toUpperCase();

    const LIEUX_SANS_SORTIE = `
Le salon est un lieu.
Le tabouret est un support dans le salon.
La table est un support dans le salon.
L'échelle (f) est un support dans le salon.
`;
    const LIEUX_AVEC_SORTIE = LIEUX_SANS_SORTIE + `
Le ${c.lieuVoisin} est un lieu ${c.direction} du salon.
`;
    const ACTIONS_AUTEUR = `
action ${c.verbe}:
  phase épilogue:
    dire "ACTION ${VERBE}".
fin action

action ${c.verbe} ${c.verbe == 'monter' ? 'sur' : 'de'} ceci:
  définitions:
    ceci est un support.
  phase épilogue:
    dire "ACTION ${VERBE} AVEC [intitulé ceci]".
fin action
`;
    const NEUTRALISER = `
L'abréviation ${c.verbe} correspond à "${c.verbe}".
`;
    const complement = (c.verbe == 'monter' ? 'sur' : 'du') + ' tabouret';

    describe(`« ${c.verbe} » : action d’auteur vs raccourci « aller ${c.direction} » (F159)`, () => {

        // --- sans neutralisation (comportement actuel du moteur) ---

        it(`[F159-${c.verbe}-01] sans neutralisation, sortie ${c.direction} : « ${c.verbe} » → aller ${c.direction}`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR);
            const r = jouer(ctx, c.verbe);
            expect(r.cmd).toEqual(`aller ${c.direction}`);
            expect(ctx.jeu.joueur.position.cibleId, r.sortie).toEqual(idLieu(ctx, c.lieuVoisin));
        });

        it(`[F159-${c.verbe}-02] sans neutralisation, pas de sortie : « ${c.verbe} » → aller ${c.direction} (action d’auteur ignorée)`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_SANS_SORTIE + ACTIONS_AUTEUR);
            const r = jouer(ctx, c.verbe);
            expect(r.cmd).toEqual(`aller ${c.direction}`);
            expect(r.sortie).not.toContain(`ACTION ${VERBE}`);
        });

        it(`[F159-${c.verbe}-03] sans neutralisation : « ${c.verbe} ${complement} » → action d’auteur avec complément`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR);
            const r = jouer(ctx, `${c.verbe} ${complement}`);
            expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain(`ACTION ${VERBE} AVEC le tabouret`);
        });

        // --- avec neutralisation ---

        it(`[F159-${c.verbe}-04] neutralisé, pas de sortie : « ${c.verbe} » → action d’auteur`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_SANS_SORTIE + ACTIONS_AUTEUR + NEUTRALISER);
            const r = jouer(ctx, c.verbe);
            expect(r.cmd).toEqual(c.verbe);
            expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain(`ACTION ${VERBE}`);
        });

        it(`[F159-${c.verbe}-05] neutralisé, sortie ${c.direction} : « ${c.verbe} » → action d’auteur (pas de déplacement)`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR + NEUTRALISER);
            const r = jouer(ctx, c.verbe);
            expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain(`ACTION ${VERBE}`);
            expect(ctx.jeu.joueur.position.cibleId).toEqual(idLieu(ctx, 'salon'));
        });

        it(`[F159-${c.verbe}-06] neutralisé : « ${c.verbe} ${complement} » → action d’auteur avec complément`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR + NEUTRALISER);
            const r = jouer(ctx, `${c.verbe} ${complement}`);
            expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain(`ACTION ${VERBE} AVEC le tabouret`);
        });

        it(`[F159-${c.verbe}-09] neutralisé ou non : complément féminin / élidé (« de la table », « de l’échelle »)`, () => {
            const prepF = c.verbe == 'monter' ? 'sur la' : 'de la';
            const prepE = c.verbe == 'monter' ? 'sur l’' : 'de l’';
            for (const scenario of [ACTIONS_AUTEUR, ACTIONS_AUTEUR + NEUTRALISER]) {
                const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + scenario);
                const r = jouer(ctx, `${c.verbe} ${prepF} table`);
                expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain(`ACTION ${VERBE} AVEC la table`);
                const r2 = jouer(ctx, `${c.verbe} ${prepE}échelle`);
                expect(r2.sortie, r2.cmd + ' => ' + r2.sortie).toContain(`ACTION ${VERBE} AVEC l’échelle`);
                const r3 = jouer(ctx, `${c.verbe} ${prepE.replace('’', "'")}échelle`);
                expect(r3.sortie, r3.cmd + ' => ' + r3.sortie).toContain(`ACTION ${VERBE} AVEC l’échelle`);
            }
        });

        it(`[F159-${c.verbe}-07] neutralisé, sortie ${c.direction} : « aller ${c.direction} » et « ${c.court} » déplacent toujours`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR + NEUTRALISER);
            const r = jouer(ctx, c.court);
            expect(r.cmd).toEqual(`aller ${c.direction}`);
            expect(ctx.jeu.joueur.position.cibleId, r.sortie).toEqual(idLieu(ctx, c.lieuVoisin));
            const ctx2 = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + ACTIONS_AUTEUR + NEUTRALISER);
            const r2 = jouer(ctx2, `aller ${c.direction}`);
            expect(ctx2.jeu.joueur.position.cibleId, r2.sortie).toEqual(idLieu(ctx2, c.lieuVoisin));
        });

        it(`[F159-${c.verbe}-08] neutralisé SANS action « ${c.verbe} » sans complément : que répond « ${c.verbe} » ?`, () => {
            const ctx = TestUtils.genererEtCommencerLeJeu(actions + LIEUX_AVEC_SORTIE + `
action ${c.verbe} ${c.verbe == 'monter' ? 'sur' : 'de'} ceci:
  définitions:
    ceci est un support.
  phase épilogue:
    dire "ACTION ${VERBE} AVEC [intitulé ceci]".
fin action
` + NEUTRALISER);
            const r = jouer(ctx, c.verbe);
            // le moteur réclame le complément (« Je sais monter sur un objet mais il manque le complément. »)
            expect(r.sortie, r.cmd + ' => ' + r.sortie).toContain('mais il manque le complément');
        });

    });
}
