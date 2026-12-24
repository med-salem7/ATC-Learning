import type { ContentLanguage } from '../../services/content-language';
import { ChartFigure, type ChartItem } from './ChartFigure';

// Runway of 3 000 m on 450 units: the 200 m displacement is 30 units, the 60 m stopway is 9.
const ITEMS: ChartItem[] = [
  {
    key: 'runway',
    at: [230, 90, 34],
    name: { fr: 'Piste', en: 'Runway' },
    meaning: {
      fr: 'Rectangle noir plein : piste en dur 09/27, longue de 3 000 m. Le trait blanc est le seuil 09, décalé de 200 m. Résistance et surface se lisent en AD 2.12.',
      en: 'Solid black rectangle: hard runway 09/27, 3 000 m long. The white line is threshold 09, displaced by 200 m. Strength and surface are in AD 2.12.',
    },
  },
  {
    key: 'stopway',
    at: [549, 90, 20],
    name: { fr: 'Prolongement d’arrêt', en: 'Stopway' },
    meaning: {
      fr: 'Rectangle vide après la piste (SWY) : il sert à s’arrêter après un décollage interrompu. Il compte dans l’ASDA.',
      en: 'Hollow rectangle after the runway (SWY): used to stop after an abandoned take-off. It counts in the ASDA.',
    },
  },
  {
    key: 'taxiway',
    at: [240, 200, 30],
    name: { fr: 'Voie de circulation', en: 'Taxiway' },
    meaning: {
      fr: 'Contour clair avec une lettre. La voie A est parallèle à la piste, B, C et D la relient à celle-ci.',
      en: 'Light outline with a letter. Taxiway A is parallel to the runway, B, C and D connect it to the runway.',
    },
  },
  {
    key: 'apron',
    at: [330, 270, 50],
    name: { fr: 'Aire de trafic', en: 'Apron' },
    meaning: {
      fr: 'Grande surface claire : les avions y stationnent. Les postes figurent sur la carte de stationnement.',
      en: 'Large light area: aircraft park there. Stands are shown on the parking chart.',
    },
  },
  {
    key: 'holding',
    at: [110, 140, 20],
    name: { fr: 'Point d’attente avant piste', en: 'Runway-holding position' },
    meaning: {
      fr: 'Deux traits pleins et deux traits discontinus. Sans autorisation, l’avion s’arrête du côté des traits pleins.',
      en: 'Two solid and two broken lines. Without a clearance, the aircraft stops on the side of the solid lines.',
    },
  },
  {
    key: 'stopbar',
    at: [330, 145, 18],
    name: { fr: 'Barre d’arrêt', en: 'Stop bar' },
    meaning: {
      fr: 'Trois points alignés en travers de la voie : des feux rouges. On ne franchit jamais une barre d’arrêt allumée.',
      en: 'Three dots in line across the taxiway: red lights. A lit stop bar is never crossed.',
    },
  },
  {
    key: 'arp',
    at: [430, 122, 18],
    name: { fr: 'Point de référence (ARP)', en: 'Reference point (ARP)' },
    meaning: {
      fr: 'Cercle barré d’une croix : la position géographique publiée de l’aérodrome, en AD 2.2.',
      en: 'Circle with a cross: the published geographical position of the aerodrome, in AD 2.2.',
    },
  },
  {
    key: 'hotspot',
    at: [330, 201, 30],
    name: { fr: 'Point chaud', en: 'Hot spot' },
    meaning: {
      fr: 'Cercle autour d’une intersection, ici HS 1 : un lieu où le risque de collision ou d’incursion est connu.',
      en: 'Circle around an intersection, here HS 1: a place with a known risk of collision or runway incursion.',
    },
  },
  {
    key: 'landing',
    at: [560, 170, 18],
    name: { fr: 'Indicateur de direction d’atterrissage', en: 'Landing direction indicator' },
    meaning: {
      fr: 'Un T : on atterrit et on décolle le long de son pied, vers la barre. Ici, piste 09.',
      en: 'A T: aircraft land and take off along its shaft, towards the bar. Here, runway 09.',
    },
  },
];

const Holding = ({ x }: { x: number }) => (
  <g strokeWidth={1.4}>
    <path d={`M${x - 10} 143h20M${x - 10} 146h20`} />
    <path d={`M${x - 10} 137h20M${x - 10} 140h20`} strokeDasharray="4 2.7" />
  </g>
);

export const AerodromeChart = ({ language }: { language: ContentLanguage }) => (
  <ChartFigure
    language={language}
    viewBox={[640, 380]}
    items={ITEMS}
    label={{
      fr: 'Carte d’aérodrome fictive de XXAA : une piste 09/27, une voie parallèle A, trois bretelles B, C et D et une aire de trafic.',
      en: 'Fictional aerodrome chart of XXAA: a runway 09/27, a parallel taxiway A, three connections B, C and D, and an apron.',
    }}
  >
    {/* One outline for taxiways and apron, as on an aerodrome chart. */}
    <path
      d="M100 98H120V190H320V98H340V190H510V98H530V210H400V310H250V210H100Z"
      strokeWidth={1.8}
      className="fill-mist-50"
    />
    <path d="M90 82H540V98H90Z" className="fill-navy-950" />
    <path d="M540 82h9v16h-9Z" strokeWidth={1.8} className="fill-white" />
    {/* Displaced threshold of runway 09. */}
    <path d="M120 82v16" className="stroke-white" strokeWidth={3} />
    <path d="M96 90h16m-5 -4l5 4l-5 4" className="stroke-white" strokeWidth={1.5} />
    <g fontSize={13} fontWeight={700}>
      <text x={66} y={95}>
        09
      </text>
      <text x={572} y={95} textAnchor="middle">
        27
      </text>
      <text x={315} y={72} textAnchor="middle">
        3 000 × 45 m
      </text>
      <text x={540} y={72}>
        SWY
      </text>
      <text x={235} y={205}>
        A
      </text>
      <text x={105} y={175}>
        B
      </text>
      <text x={325} y={171}>
        C
      </text>
      <text x={515} y={175}>
        D
      </text>
      <text x={440} y={127}>
        ARP
      </text>
      <text x={362} y={232}>
        HS 1
      </text>
      <text x={12} y={28} fontSize={16}>
        XXAA
      </text>
    </g>
    <Holding x={110} />
    <Holding x={330} />
    <Holding x={520} />
    <g className="fill-navy-900 stroke-none">
      <circle cx={324} cy={151} r={1.8} />
      <circle cx={330} cy={151} r={1.8} />
      <circle cx={336} cy={151} r={1.8} />
    </g>
    <circle cx={330} cy={201} r={22} strokeWidth={2} />
    <g strokeWidth={1.8}>
      <circle cx={430} cy={122} r={5} />
      <path d="M420 122h20M430 112v20" />
      {/* Annex 2: aircraft land along the shaft, towards the bar. Here, runway 09. */}
      <path d="M568 162v16M568 170h-14" strokeWidth={3} />
    </g>
    <text x={325} y={275} fontSize={13} textAnchor="middle">
      APRON
    </text>

    <path d="M440 345v6h150v-6M515 351v-6" strokeWidth={1.5} />
    <g fontSize={12} textAnchor="middle">
      <text x={440} y={338}>
        0
      </text>
      <text x={515} y={338}>
        500
      </text>
      <text x={590} y={338}>
        1 000 m
      </text>
    </g>
    <path d="M610 60V18M604 28l6 -12l6 12" strokeWidth={1.8} />
    <text x={596} y={30} fontSize={12} textAnchor="end">
      N
    </text>
  </ChartFigure>
);
