import { useTranslation } from 'react-i18next';

/**
 * A made-up aerodrome drawn like an aerodrome chart: runway 09/27, parallel taxiway, holding
 * points, apron and tower. Phase 5 uses it as the fallback of the 3D scene.
 */
export function AerodromeChart() {
  const { t } = useTranslation();
  const holding = [90, 280, 470];
  return (
    <figure className="bg-navy-900 p-4 text-white">
      <svg viewBox="0 0 560 320" role="img" aria-label={t('home.chartAlt')} className="w-full">
        <g className="fill-none stroke-mist-400" strokeWidth="14">
          <path d="M90 170H470M90 110V170M280 110V240M470 110V170" />
        </g>
        <rect x="40" y="76" width="480" height="34" className="fill-white" />
        <path d="M100 93H460" className="stroke-navy-900" strokeWidth="2" strokeDasharray="16 10" />
        <g className="fill-navy-900" fontSize="15" fontWeight="700">
          <text x="70" y="98">
            09
          </text>
          <text x="470" y="98">
            27
          </text>
        </g>
        {holding.map((x, index) => (
          <g key={x}>
            <path
              d={`M${x - 11} 128h22M${x - 11} 133h22`}
              className="stroke-sign"
              strokeWidth="2"
            />
            <rect x={x + 14} y="124" width="24" height="20" className="fill-sign" />
            <text
              x={x + 26}
              y="139"
              textAnchor="middle"
              fontSize="14"
              fontWeight="700"
              className="fill-navy-950"
            >
              {'ABC'[index]}
            </text>
          </g>
        ))}
        <rect x="180" y="232" width="200" height="52" className="fill-navy-700" />
        <circle cx="430" cy="236" r="13" className="fill-none stroke-white" strokeWidth="3" />
        <circle cx="430" cy="236" r="4" className="fill-white" />
        <g className="fill-white" fontSize="14">
          <text x="280" y="263" textAnchor="middle">
            {t('home.apron')}
          </text>
          <text x="430" y="272" textAnchor="middle">
            TWR
          </text>
        </g>
        <path d="M510 40V14M503 23l7-10 7 10" className="fill-none stroke-white" strokeWidth="2" />
        <text x="510" y="58" textAnchor="middle" fontSize="14" className="fill-white">
          N
        </text>
      </svg>
      <figcaption className="mt-2 text-sm">{t('home.chartCaption')}</figcaption>
    </figure>
  );
}
