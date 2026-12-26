import type { ProjectItem } from '../../lib/portfolioData';

interface ProjectPreviewProps {
  type: ProjectItem['visualType'];
}

export function ProjectPreview({ type }: ProjectPreviewProps) {
  if (type === 'hirelink') {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0B0E] p-6 sm:p-8">
        <svg viewBox="0 0 460 250" className="h-full w-full max-w-[440px]" aria-hidden="true">
          {[40, 90, 140, 190].map((y) => (
            <line
              key={y}
              x1="20"
              y1={y}
              x2="440"
              y2={y}
              stroke="rgba(255,255,255,0.045)"
              strokeWidth="1"
            />
          ))}

          {/* Top shared navigation bar schematic */}
          <rect
            x="32"
            y="24"
            width="396"
            height="24"
            fill="rgba(255,255,255,0.025)"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="1"
          />
          <rect x="44" y="33" width="38" height="6" fill="#F5F5F5" fillOpacity="0.85" />
          <rect x="290" y="34" width="24" height="4" fill="#92949B" fillOpacity="0.55" />
          <rect x="326" y="34" width="24" height="4" fill="#8B9CFF" fillOpacity="0.9" />
          <rect x="362" y="34" width="24" height="4" fill="#92949B" fillOpacity="0.55" />
          <rect x="398" y="33" width="18" height="6" fill="#F5F5F5" fillOpacity="0.4" />

          {/* Left column: Employers / Listings */}
          {[72, 114, 156].map((y, idx) => (
            <g key={y}>
              <rect
                x="32"
                y={y}
                width="136"
                height="28"
                fill="#111318"
                stroke={idx === 1 ? 'rgba(139,156,255,0.55)' : 'rgba(255,255,255,0.1)'}
                strokeWidth="1"
              />
              <rect
                x="44"
                y={y + 10}
                width={idx === 1 ? 72 : 56}
                height="3.5"
                fill="#F5F5F5"
                fillOpacity={idx === 1 ? '0.9' : '0.55'}
              />
              <rect
                x="44"
                y={y + 18}
                width="42"
                height="2.5"
                fill="#92949B"
                fillOpacity="0.45"
              />
              <circle
                cx="168"
                cy={y + 14}
                r="2.5"
                fill={idx === 1 ? '#8B9CFF' : '#92949B'}
              />
            </g>
          ))}

          {/* Right column: Candidates / Profiles */}
          {[72, 114, 156].map((y, idx) => (
            <g key={y}>
              <rect
                x="292"
                y={y}
                width="136"
                height="28"
                fill="#111318"
                stroke={idx === 0 ? 'rgba(139,156,255,0.55)' : 'rgba(255,255,255,0.1)'}
                strokeWidth="1"
              />
              <rect
                x="306"
                y={y + 10}
                width={idx === 0 ? 68 : 54}
                height="3.5"
                fill="#F5F5F5"
                fillOpacity={idx === 0 ? '0.9' : '0.55'}
              />
              <rect
                x="306"
                y={y + 18}
                width="48"
                height="2.5"
                fill="#92949B"
                fillOpacity="0.45"
              />
              <circle
                cx="292"
                cy={y + 14}
                r="2.5"
                fill={idx === 0 ? '#8B9CFF' : '#92949B'}
              />
            </g>
          ))}

          {/* Connecting routing curves */}
          <path
            d="M170 86 C 218 86, 242 128, 290 128"
            fill="none"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <path
            d="M170 128 C 224 128, 236 86, 290 86"
            fill="none"
            stroke="#8B9CFF"
            strokeOpacity="0.72"
            strokeWidth="1.25"
            className="transition-all duration-500 group-hover:stroke-opacity-100"
          />
          <path
            d="M170 170 C 218 170, 242 170, 290 170"
            fill="none"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />

          <circle
            cx="230"
            cy="128"
            r="16"
            fill="#0A0B0E"
            stroke="rgba(139,156,255,0.45)"
            strokeWidth="1"
          />
          <circle cx="230" cy="128" r="3" fill="#8B9CFF" />

          {/* Bottom shared footer bar schematic */}
          <rect
            x="32"
            y="206"
            width="396"
            height="18"
            fill="rgba(255,255,255,0.02)"
            stroke="rgba(255,255,255,0.1)"
            strokeWidth="1"
          />
          <rect x="44" y="213" width="54" height="3" fill="#92949B" fillOpacity="0.45" />
          <rect x="358" y="213" width="58" height="3" fill="#92949B" fillOpacity="0.45" />
        </svg>
      </div>
    );
  }

  if (type === 'foodexpress') {
    return (
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0B0E] p-6 sm:p-8">
        <svg viewBox="0 0 460 250" className="h-full w-full max-w-[440px]" aria-hidden="true">
          <line
            x1="88"
            y1="96"
            x2="372"
            y2="96"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          <line
            x1="88"
            y1="96"
            x2="230"
            y2="96"
            stroke="#8B9CFF"
            strokeOpacity="0.7"
            strokeWidth="1.25"
          />

          {[
            { x: 36, label: 'CUSTOMER', sub: 'ORDER INIT', active: false },
            { x: 178, label: 'KITCHEN', sub: 'PREP STATE', active: true },
            { x: 320, label: 'DRIVER', sub: 'DISPATCH', active: false },
          ].map((node) => (
            <g key={node.label}>
              <rect
                x={node.x}
                y="62"
                width="104"
                height="68"
                fill="#111318"
                stroke={node.active ? 'rgba(139,156,255,0.58)' : 'rgba(255,255,255,0.12)'}
                strokeWidth="1"
              />
              <text
                x={node.x + 12}
                y="86"
                fill={node.active ? '#F5F5F5' : '#C8CAD0'}
                fontSize="9"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="1.4"
              >
                {node.label}
              </text>
              <line
                x1={node.x + 12}
                y1="96"
                x2={node.x + 92}
                y2="96"
                stroke="rgba(255,255,255,0.08)"
              />
              <text
                x={node.x + 12}
                y="114"
                fill={node.active ? '#8B9CFF' : '#92949B'}
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="1"
              >
                {node.sub}
              </text>
            </g>
          ))}

          <line
            x1="230"
            y1="130"
            x2="230"
            y2="164"
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          <line
            x1="104"
            y1="164"
            x2="356"
            y2="164"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          {[
            { x: 64, cx: 104, name: 'CARD' },
            { x: 190, cx: 230, name: 'MOBILE MONEY' },
            { x: 316, cx: 356, name: 'WALLET' },
          ].map((pay) => (
            <g key={pay.name}>
              <line
                x1={pay.cx}
                y1="164"
                x2={pay.cx}
                y2="180"
                stroke="rgba(255,255,255,0.14)"
                strokeWidth="1"
              />
              <rect
                x={pay.x}
                y="180"
                width="80"
                height="30"
                fill="#0A0B0E"
                stroke="rgba(255,255,255,0.11)"
                strokeWidth="1"
              />
              <text
                x={pay.cx}
                y="198"
                textAnchor="middle"
                fill="#92949B"
                fontSize="7.5"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.8"
              >
                {pay.name}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  }

  // PAU RoomSync: classroom scheduling & conflict-detection matrix
  const rows = [
    { label: 'SST-101', slots: [1, 1, 0, 2, 0, 1] },
    { label: 'SST-204', slots: [0, 1, 1, 0, 0, 0] },
    { label: 'TYD-302', slots: [1, 0, 0, 1, 1, 0] },
    { label: 'LAB-108', slots: [0, 0, 1, 0, 1, 1] },
  ];

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#0A0B0E] p-6 sm:p-8">
      <svg viewBox="0 0 460 250" className="h-full w-full max-w-[440px]" aria-hidden="true">
        {['09:00', '10:00', '11:00', '12:00', '14:00', '15:00'].map((time, c) => (
          <text
            key={time}
            x={116 + c * 52}
            y="46"
            textAnchor="middle"
            fill="#92949B"
            fontSize="8"
            fontFamily="JetBrains Mono, monospace"
          >
            {time}
          </text>
        ))}

        {rows.map((row, r) => {
          const y = 62 + r * 38;
          return (
            <g key={row.label}>
              <text
                x="30"
                y={y + 18}
                fill="#C8CAD0"
                fontSize="8.5"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.8"
              >
                {row.label}
              </text>
              {row.slots.map((state, c) => {
                const x = 92 + c * 52;
                const fill =
                  state === 2
                    ? 'rgba(139,156,255,0.22)'
                    : state === 1
                      ? 'rgba(255,255,255,0.07)'
                      : 'rgba(255,255,255,0.015)';
                const stroke =
                  state === 2
                    ? '#8B9CFF'
                    : state === 1
                      ? 'rgba(255,255,255,0.16)'
                      : 'rgba(255,255,255,0.06)';
                return (
                  <rect
                    key={c}
                    x={x}
                    y={y}
                    width="44"
                    height="26"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth="1"
                  />
                );
              })}
            </g>
          );
        })}

        <text
          x="92"
          y="228"
          fill="#92949B"
          fontSize="8"
          fontFamily="JetBrains Mono, monospace"
          letterSpacing="1"
        >
          AVAILABLE · OCCUPIED · VERIFIED SLOT
        </text>
      </svg>
    </div>
  );
}
