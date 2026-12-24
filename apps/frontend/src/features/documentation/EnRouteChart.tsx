import type { ContentLanguage } from '../../services/content-language';
import { ChartFigure, type ChartItem } from './ChartFigure';

// 6 units are 1 NM: ALPHA–BRAVO 42.5 NM on track 078°, BRAVO–CHARLI 36 NM on track 081°.
const ALPHA = [80, 300] as const;
const BRAVO = [329.4, 247] as const;
const CHARLI = [542.7, 213.2] as const;
const DELTA = [430, 90] as const;

const ITEMS: ChartItem[] = [
  {
    key: 'fir',
    at: [240, 60, 30],
    name: { fr: 'Limite de FIR', en: 'FIR boundary' },
    meaning: {
      fr: 'Trait continu avec de petites marques. Il sépare deux régions d’information de vol fictives, XXXX et YYYY.',
      en: 'Solid line with small ticks. It separates two fictional flight information regions, XXXX and YYYY.',
    },
  },
  {
    key: 'route',
    at: [205, 273.4, 34],
    name: { fr: 'Route contrôlée', en: 'Controlled route' },
    meaning: {
      fr: 'Trait continu. On lit l’indicatif XX1, la route 078°, la distance 42,5 NM et les limites FL 245 et FL 95.',
      en: 'Solid line. Read the designator XX1, the track 078°, the distance 42.5 NM and the limits FL 245 and FL 95.',
    },
  },
  {
    key: 'uncontrolled',
    at: [380, 168.5, 26],
    name: { fr: 'Route non contrôlée', en: 'Uncontrolled route' },
    meaning: {
      fr: 'Tirets et points alternés. Le contrôle n’y est pas assuré.',
      en: 'Alternating dashes and dots. Control is not provided there.',
    },
  },
  {
    key: 'vordme',
    at: [ALPHA[0], ALPHA[1], 24],
    name: { fr: 'VOR/DME', en: 'VOR/DME' },
    meaning: {
      fr: 'Hexagone dans un carré : le VOR donne la radiale, le DME la distance. Il est vide, donc le compte rendu se fait sur demande.',
      en: 'Hexagon in a square: the VOR gives the radial, the DME the distance. It is hollow, so reports are made on request.',
    },
  },
  {
    key: 'compulsory',
    at: [BRAVO[0], BRAVO[1], 22],
    name: { fr: 'Compte rendu obligatoire', en: 'Compulsory report' },
    meaning: {
      fr: 'Triangle plein : l’équipage rend compte de sa position à ce point, sauf dispense.',
      en: 'Filled triangle: the crew reports its position at this point, unless exempted.',
    },
  },
  {
    key: 'request',
    at: [CHARLI[0], CHARLI[1], 22],
    name: { fr: 'Compte rendu sur demande', en: 'On-request report' },
    meaning: {
      fr: 'Triangle vide : l’équipage rend compte seulement si l’organisme ATS le demande.',
      en: 'Hollow triangle: the crew reports only if the ATS unit asks for it.',
    },
  },
  {
    key: 'waypoint',
    at: [DELTA[0], DELTA[1], 22],
    name: { fr: 'Point de cheminement', en: 'Waypoint' },
    meaning: {
      fr: 'Étoile à quatre branches, pour la navigation de surface. Elle est pleine, donc le compte rendu est obligatoire.',
      en: 'Four-pointed star, for area navigation. It is filled, so the report is compulsory.',
    },
  },
  {
    key: 'ndb',
    at: [170, 160, 24],
    name: { fr: 'NDB', en: 'NDB' },
    meaning: {
      fr: 'Disque de points : radiophare non directionnel. L’aiguille de l’ADF pointe vers lui.',
      en: 'Disc of dots: non-directional beacon. The ADF needle points to it.',
    },
  },
  {
    key: 'ctr',
    at: [80, 300, 58],
    name: { fr: 'CTR', en: 'CTR' },
    meaning: {
      fr: 'Tirets courts : zone de contrôle, depuis la surface. Ses limites et sa classe se lisent en AD 2.17.',
      en: 'Short dashes: control zone, from the surface. Its limits and class are in AD 2.17.',
    },
  },
  {
    key: 'danger',
    at: [440, 229, 46],
    name: { fr: 'Zone dangereuse', en: 'Danger area' },
    meaning: {
      fr: 'Contour hachuré vers l’intérieur : XX(D)-01, de la surface au FL 120. ENR 5.1 donne la nature du danger, un NOTAM annonce l’activation.',
      en: 'Outline hatched inwards: XX(D)-01, from the surface to FL 120. ENR 5.1 gives the nature of the hazard, a NOTAM announces the activation.',
    },
  },
];

const triangle = ([x, y]: readonly [number, number]) =>
  `M${x} ${y - 9}L${x + 9} ${y + 6}H${x - 9}Z`;
const ticks = Array.from({ length: 13 }, (_, i) => 30 + i * 50);

export const EnRouteChart = ({ language }: { language: ContentLanguage }) => (
  <ChartFigure
    language={language}
    viewBox={[640, 440]}
    items={ITEMS}
    label={{
      fr: 'Carte en route fictive : la route XX1 va d’ALPHA à CHARLI par BRAVO et traverse une zone dangereuse.',
      en: 'Fictional en-route chart: route XX1 goes from ALPHA to CHARLI via BRAVO and crosses a danger area.',
    }}
  >
    <defs>
      <pattern
        id="danger-hatch"
        width={7}
        height={7}
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <path d="M0 0V7" className="stroke-navy-900" strokeWidth={1.5} />
      </pattern>
    </defs>
    <path d="M0 60H640" strokeWidth={2.5} />
    <path d={ticks.map((x) => `M${x} 60v-7`).join('')} strokeWidth={2} />
    <text x={300} y={44} fontSize={13}>
      YYYY FIR
    </text>
    <text x={300} y={80} fontSize={13}>
      XXXX FIR
    </text>

    {/* Danger area: hatching along the inside of the edge. */}
    <path
      fillRule="evenodd"
      d="M400 200H482V262H400ZM409 209V253H473V209Z"
      fill="url(#danger-hatch)"
      stroke="none"
    />
    <path d="M400 200H482V262H400Z" strokeWidth={1.5} />
    <text x={400} y={279} fontSize={12} fontWeight={700}>
      XX(D)-01
    </text>
    <text x={400} y={294} fontSize={12}>
      FL 120 / SFC
    </text>

    <circle cx={80} cy={300} r={58} strokeWidth={1.5} strokeDasharray="5 4" />
    <text x={30} y={376} fontSize={12}>
      CTR XXAA
    </text>

    <path d={`M${ALPHA.join(' ')}L${BRAVO.join(' ')}L${CHARLI.join(' ')}`} strokeWidth={2.5} />
    <path
      d={`M${BRAVO.join(' ')}L${DELTA.join(' ')}`}
      strokeWidth={1.8}
      strokeDasharray="12 4 2 4"
    />
    <g transform="rotate(-12 205 273.4)" textAnchor="middle" fontSize={12}>
      <text x={205} y={266} fontWeight={700}>
        XX1 · 078° · 42.5
      </text>
      <text x={205} y={290}>
        FL 245 / FL 95
      </text>
    </g>
    <g transform="rotate(-9 365 241)" textAnchor="middle" fontSize={12}>
      <text x={365} y={233} fontWeight={700}>
        081°
      </text>
      <text x={367} y={256}>
        36.0
      </text>
    </g>

    {/* VOR/DME */}
    <g strokeWidth={2} className="fill-white">
      <path d={`M${ALPHA[0] - 13} ${ALPHA[1] - 10}h26v20h-26Z`} />
      <path d={`M${ALPHA[0] - 10} ${ALPHA[1]}l5 -8h10l5 8l-5 8h-10Z`} />
      <circle cx={ALPHA[0]} cy={ALPHA[1]} r={1.2} className="fill-navy-900" />
    </g>
    <text x={52} y={330} fontSize={13} fontWeight={700}>
      ALPHA
    </text>
    <path d={triangle(BRAVO)} className="fill-navy-900" />
    <text x={305} y={274} fontSize={13} fontWeight={700}>
      BRAVO
    </text>
    <path d={triangle(CHARLI)} strokeWidth={2} className="fill-white" />
    <text x={518} y={240} fontSize={13} fontWeight={700}>
      CHARLI
    </text>
    <path
      d={`M${DELTA[0]} ${DELTA[1] - 13}q3 10 13 13q-10 3 -13 13q-3 -10 -13 -13q10 -3 13 -13Z`}
      className="fill-navy-900"
    />
    <text x={450} y={95} fontSize={13} fontWeight={700}>
      DELTA
    </text>
    {[4, 8, 12, 16].map((radius) => (
      <circle
        key={radius}
        cx={170}
        cy={160}
        r={radius}
        strokeWidth={2}
        strokeLinecap="round"
        strokeDasharray="0.1 3.6"
      />
    ))}
    <text x={194} y={165} fontSize={13} fontWeight={700}>
      ECHO
    </text>

    {/* Scale and north */}
    <path d="M440 405v6h120v-6M500 411v-6" strokeWidth={1.5} />
    <g fontSize={12} textAnchor="middle">
      <text x={440} y={398}>
        0
      </text>
      <text x={500} y={398}>
        10
      </text>
      <text x={560} y={398}>
        20 NM
      </text>
    </g>
    <path d="M606 410V368M600 378l6 -12l6 12" strokeWidth={1.8} />
    <text x={606} y={358} fontSize={12} textAnchor="middle">
      N mag
    </text>
  </ChartFigure>
);
