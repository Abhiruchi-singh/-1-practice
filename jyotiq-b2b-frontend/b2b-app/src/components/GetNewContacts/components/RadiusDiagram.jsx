import { useMemo } from 'react';
import { RADIUS_OPTIONS } from '../constants/searchForm';

const DIAGRAM_SIZE = 168;
const CENTER = DIAGRAM_SIZE / 2;
const MIN_CIRCLE_R = 18;
const MAX_CIRCLE_R = 64;

const BUSINESS_DOTS = [
  { angle: 38, dist: 0.58 },
  { angle: 118, dist: 0.72 },
  { angle: 205, dist: 0.48 },
  { angle: 292, dist: 0.64 },
];

const toRadians = (degrees) => (degrees * Math.PI) / 180;

const getCircleRadius = (radiusKm) => {
  const min = RADIUS_OPTIONS[0].value;
  const max = RADIUS_OPTIONS[RADIUS_OPTIONS.length - 1].value;
  const ratio = (Number(radiusKm) - min) / (max - min);
  return MIN_CIRCLE_R + ratio * (MAX_CIRCLE_R - MIN_CIRCLE_R);
};

const RadiusDiagram = ({ radiusKm, radiusLabel, centerLabel, businessesLabel = 'Businesses' }) => {
  const circleR = useMemo(() => getCircleRadius(radiusKm), [radiusKm]);

  const businessPositions = useMemo(
    () => BUSINESS_DOTS.map((dot) => {
      const radians = toRadians(dot.angle);
      const distance = circleR * dot.dist;
      return {
        x: CENTER + Math.cos(radians) * distance,
        y: CENTER + Math.sin(radians) * distance,
      };
    }),
    [circleR],
  );

  const radiusLineX = CENTER + circleR;

  return (
    <div
      className="flex w-full max-w-[12.5rem] flex-col items-center"
      aria-hidden
    >
      <svg
        viewBox={`0 0 ${DIAGRAM_SIZE} ${DIAGRAM_SIZE}`}
        className="h-[9.5rem] w-[9.5rem] sm:h-[10.5rem] sm:w-[10.5rem]"
        role="img"
        aria-label={`${centerLabel}, ${radiusLabel}`}
      >
        <circle
          cx={CENTER}
          cy={CENTER}
          r={MAX_CIRCLE_R + 4}
          fill="#f8fafc"
          stroke="#e2e8f0"
          strokeWidth="1"
        />

        <circle
          cx={CENTER}
          cy={CENTER}
          r={circleR}
          fill="#dbeafe"
          fillOpacity="0.45"
          stroke="#60a5fa"
          strokeWidth="1.5"
          strokeDasharray="5 4"
          className="transition-[r] duration-300 ease-out"
        />

        <line
          x1={CENTER}
          y1={CENTER}
          x2={radiusLineX}
          y2={CENTER}
          stroke="#1d4ed8"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity="0.85"
        />

        {businessPositions.map((point, index) => (
          <circle
            key={index}
            cx={point.x}
            cy={point.y}
            r="4"
            fill="#f59e0b"
            stroke="#fff"
            strokeWidth="1.25"
          />
        ))}

        <circle cx={CENTER} cy={CENTER} r="8" fill="#1d4ed8" />
        <circle cx={CENTER} cy={CENTER} r="3" fill="#fff" />

        <text
          x={(CENTER + radiusLineX) / 2}
          y={CENTER - 8}
          textAnchor="middle"
          className="fill-[#1e40af] text-[10px] font-semibold"
        >
          {radiusLabel}
        </text>
      </svg>

      <div className="mt-2 flex w-full flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[11px] text-[#64748b]">
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-[#1d4ed8]" />
          {centerLabel}
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="inline-block h-2 w-2 rounded-full bg-[#f59e0b]" />
          {businessesLabel}
        </span>
      </div>
    </div>
  );
};

export default RadiusDiagram;
