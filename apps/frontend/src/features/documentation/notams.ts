import type { ContentLanguage } from '../../services/content-language';

type Text = Record<ContentLanguage, string>;
interface Notam {
  id: string;
  lines: { item: string; code: string; meaning: Text }[];
}

const PLACE: Text = {
  fr: 'Lieu : l’aérodrome fictif XXAA.',
  en: 'Location: the fictional aerodrome XXAA.',
};
const qLine = (subject: Text, scope: Text): Text => ({
  fr: `Ligne de tri. XXXX : FIR fictive. ${subject.fr} IV : vols IFR et VFR. ${scope.fr} Position fictive, rayon de `,
  en: `Sorting line. XXXX: fictional FIR. ${subject.en} IV: IFR and VFR flights. ${scope.en} Fictional position, radius of `,
});
const withRadius = (text: Text, radius: number): Text => ({
  fr: `${text.fr}${radius} NM.`,
  en: `${text.en}${radius} NM.`,
});
const AERODROME: Text = {
  fr: 'M : divers. A : aérodrome. 000/999 : aucune hauteur particulière.',
  en: 'M: miscellaneous. A: aerodrome. 000/999: no particular height.',
};
const closedTaxiway = withRadius(
  qLine({ fr: 'MX : voie. LC : fermée.', en: 'MX: taxiway. LC: closed.' }, AERODROME),
  5,
);

/** Simulated messages. Item E is in English, as ICAO requires. */
export const NOTAMS: Notam[] = [
  {
    id: 'A0123/27',
    lines: [
      {
        item: 'N',
        code: 'A0123/27 NOTAMN',
        meaning: {
          fr: 'Série A, message 123 de l’année 2027. N : nouveau NOTAM.',
          en: 'Series A, message 123 of the year 2027. N: new NOTAM.',
        },
      },
      { item: 'Q', code: 'XXXX/QMXLC/IV/M/A/000/999/0000N00000E005', meaning: closedTaxiway },
      { item: 'A', code: 'XXAA', meaning: PLACE },
      {
        item: 'B',
        code: '2703010600',
        meaning: {
          fr: 'Début : 1er mars 2027 à 06:00 UTC.',
          en: 'Start: 1 March 2027 at 06:00 UTC.',
        },
      },
      {
        item: 'C',
        code: '2703051800',
        meaning: { fr: 'Fin : 5 mars 2027 à 18:00 UTC.', en: 'End: 5 March 2027 at 18:00 UTC.' },
      },
      {
        item: 'D',
        code: 'DAILY 0600-1800',
        meaning: {
          fr: 'Horaire : chaque jour de 06:00 à 18:00 UTC. La nuit, la voie est ouverte.',
          en: 'Schedule: every day from 06:00 to 18:00 UTC. At night the taxiway is open.',
        },
      },
      {
        item: 'E',
        code: 'TWY B CLSD DUE WIP',
        meaning: {
          fr: 'Voie de circulation B fermée en raison de travaux.',
          en: 'Taxiway B closed due to work in progress.',
        },
      },
    ],
  },
  {
    id: 'A0131/27',
    lines: [
      {
        item: 'N',
        code: 'A0131/27 NOTAMR A0123/27',
        meaning: {
          fr: 'R : ce message remplace A0123/27, qui n’est plus valable.',
          en: 'R: this message replaces A0123/27, which is no longer valid.',
        },
      },
      { item: 'Q', code: 'XXXX/QMXLC/IV/M/A/000/999/0000N00000E005', meaning: closedTaxiway },
      { item: 'A', code: 'XXAA', meaning: PLACE },
      {
        item: 'B',
        code: '2703041000',
        meaning: {
          fr: 'Début : 4 mars 2027 à 10:00 UTC, l’heure réelle du remplacement.',
          en: 'Start: 4 March 2027 at 10:00 UTC, the actual time of the replacement.',
        },
      },
      {
        item: 'C',
        code: '2703101800 EST',
        meaning: {
          fr: 'Fin estimée : 10 mars 2027 à 18:00 UTC. Il faudra remplacer ou annuler avant.',
          en: 'Estimated end: 10 March 2027 at 18:00 UTC. It must be replaced or cancelled before.',
        },
      },
      {
        item: 'E',
        code: 'TWY B CLSD DUE WIP',
        meaning: {
          fr: 'Voie B fermée pour travaux. Il n’y a plus de case D : la fermeture est continue.',
          en: 'Taxiway B closed for work. There is no item D any more: the closure is continuous.',
        },
      },
    ],
  },
  {
    id: 'A0140/27',
    lines: [
      {
        item: 'N',
        code: 'A0140/27 NOTAMN',
        meaning: {
          fr: 'Nouveau NOTAM, sur un autre sujet : une zone dangereuse.',
          en: 'New NOTAM, on another subject: a danger area.',
        },
      },
      {
        item: 'Q',
        code: 'XXXX/QRDCA/IV/BO/W/000/120/0000N00000E010',
        meaning: withRadius(
          qLine(
            { fr: 'RD : zone dangereuse. CA : activée.', en: 'RD: danger area. CA: activated.' },
            {
              fr: 'BO : bulletin prévol et exploitation. W : avertissement de navigation. 000/120 : du sol au FL 120.',
              en: 'BO: pre-flight bulletin and operations. W: navigation warning. 000/120: from the ground to FL 120.',
            },
          ),
          10,
        ),
      },
      {
        item: 'A',
        code: 'XXXX',
        meaning: {
          fr: 'Lieu : la FIR fictive XXXX, car il s’agit d’espace aérien.',
          en: 'Location: the fictional FIR XXXX, because this concerns airspace.',
        },
      },
      {
        item: 'B',
        code: '2703150800',
        meaning: {
          fr: 'Début : 15 mars 2027 à 08:00 UTC.',
          en: 'Start: 15 March 2027 at 08:00 UTC.',
        },
      },
      {
        item: 'C',
        code: '2703151600',
        meaning: { fr: 'Fin : 15 mars 2027 à 16:00 UTC.', en: 'End: 15 March 2027 at 16:00 UTC.' },
      },
      {
        item: 'E',
        code: 'DANGER AREA XX(D)-01 ACT',
        meaning: {
          fr: 'Zone dangereuse fictive XX(D)-01 active.',
          en: 'Fictional danger area XX(D)-01 active.',
        },
      },
      {
        item: 'F',
        code: 'SFC',
        meaning: { fr: 'Limite inférieure : la surface.', en: 'Lower limit: the surface.' },
      },
      {
        item: 'G',
        code: 'FL120',
        meaning: {
          fr: 'Limite supérieure : le niveau de vol 120.',
          en: 'Upper limit: flight level 120.',
        },
      },
    ],
  },
  {
    id: 'A0150/27',
    lines: [
      {
        item: 'N',
        code: 'A0150/27 NOTAMC A0131/27',
        meaning: {
          fr: 'C : ce message annule A0131/27. L’information n’est plus en vigueur.',
          en: 'C: this message cancels A0131/27. The information is no longer in force.',
        },
      },
      {
        item: 'Q',
        code: 'XXXX/QMXHV/IV/M/A/000/999/0000N00000E005',
        meaning: withRadius(
          qLine(
            { fr: 'MX : voie. HV : travaux terminés.', en: 'MX: taxiway. HV: work completed.' },
            AERODROME,
          ),
          5,
        ),
      },
      { item: 'A', code: 'XXAA', meaning: PLACE },
      {
        item: 'B',
        code: '2703091200',
        meaning: {
          fr: 'Annulation : 9 mars 2027 à 12:00 UTC. Un NOTAMC n’a pas de case C.',
          en: 'Cancellation: 9 March 2027 at 12:00 UTC. A NOTAMC has no item C.',
        },
      },
      {
        item: 'E',
        code: 'TWY B WIP COMPLETED, TWY B OPS',
        meaning: {
          fr: 'Travaux terminés, voie B de nouveau en service.',
          en: 'Work completed, taxiway B in service again.',
        },
      },
    ],
  },
];
