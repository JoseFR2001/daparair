interface GeometryComparisonProps {
  isDark?: boolean;
}

export function GeometryComparison({ isDark = false }: GeometryComparisonProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure
        className={`rounded-xl border p-4 transition-colors duration-200 ${
          isDark
            ? 'border-[#1F2937] bg-[#111827]'
            : 'border-[#E2E8F0] bg-[#F8FAFC]'
        }`}
      >
        <div className="flex items-center justify-between">
          <figcaption
            className={`text-sm font-bold ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            Grilla cuadrada tradicional
          </figcaption>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isDark
                ? 'bg-[#4C0519] text-[#FB7185]'
                : 'bg-[#FFF1F2] text-[#BE123C]'
            }`}
          >
            Distancias desiguales
          </span>
        </div>

        <svg
          viewBox="0 0 220 156"
          role="img"
          aria-label="Comparación de grilla cuadrada donde los vecinos diagonales quedan a 1.41 veces la distancia de los vecinos ortogonales"
          className="mx-auto mt-3 h-36 w-full max-w-[220px]"
        >
          {[0, 1, 2].map((row) =>
            [0, 1, 2].map((col) => {
              const x = 28 + col * 44;
              const y = 12 + row * 44;
              const isCenter = row === 1 && col === 1;
              const isDiagonal =
                (row === 0 || row === 2) && (col === 0 || col === 2);

              const fill = isDark
                ? isCenter
                  ? '#1E3A8A'
                  : isDiagonal
                    ? '#4C0519'
                    : '#1E293B'
                : isCenter
                  ? '#DBEAFE'
                  : isDiagonal
                    ? '#FFF1F2'
                    : '#FFFFFF';

              const stroke = isDark
                ? isCenter
                  ? '#3B82F6'
                  : isDiagonal
                    ? '#FB7185'
                    : '#334155'
                : isCenter
                  ? '#1D4ED8'
                  : isDiagonal
                    ? '#FDA4AF'
                    : '#CBD5E1';

              return (
                <rect
                  key={`${row}-${col}`}
                  x={x}
                  y={y}
                  width={40}
                  height={40}
                  rx={4}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isCenter ? 2 : 1.25}
                />
              );
            }),
          )}

          <line
            x1="92"
            y1="76"
            x2="136"
            y2="76"
            stroke={isDark ? '#94A3B8' : '#0F172A'}
            strokeWidth="1.75"
            strokeDasharray="3 2"
          />
          <line
            x1="92"
            y1="76"
            x2="136"
            y2="32"
            stroke={isDark ? '#FB7185' : '#BE123C'}
            strokeWidth="2"
          />
          <circle cx="92" cy="76" r="3.5" fill={isDark ? '#3B82F6' : '#1D4ED8'} />
          <circle cx="136" cy="76" r="2.75" fill={isDark ? '#CBD5E1' : '#334155'} />
          <circle cx="136" cy="32" r="2.75" fill={isDark ? '#FB7185' : '#BE123C'} />

          <g>
            <rect
              x="166"
              y="22"
              width="44"
              height="20"
              rx="10"
              fill={isDark ? '#1E293B' : '#FFFFFF'}
              stroke={isDark ? '#FB7185' : '#FDA4AF'}
              strokeWidth="1"
            />
            <text
              x="188"
              y="35.5"
              textAnchor="middle"
              fill={isDark ? '#FB7185' : '#BE123C'}
              className="text-[10px] font-bold"
            >
              1,41×
            </text>
          </g>

          <g>
            <rect
              x="166"
              y="66"
              width="44"
              height="20"
              rx="10"
              fill={isDark ? '#1E293B' : '#FFFFFF'}
              stroke={isDark ? '#475569' : '#CBD5E1'}
              strokeWidth="1"
            />
            <text
              x="188"
              y="79.5"
              textAnchor="middle"
              fill={isDark ? '#E2E8F0' : '#334155'}
              className="text-[10px] font-bold"
            >
              1,0×
            </text>
          </g>
        </svg>

        <p
          className={`mt-2 text-xs leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          En una grilla de cuadrados, las esquinas diagonales quedan un 41% más lejos que los lados. Al comparar alrededores, el radio se deforma.
        </p>
      </figure>

      <figure
        className={`rounded-xl border p-4 transition-colors duration-200 ${
          isDark
            ? 'border-[#065F46] bg-[#064E3B]/25'
            : 'border-[#99F6E4] bg-[#F0FDFA]/50'
        }`}
      >
        <div className="flex items-center justify-between">
          <figcaption
            className={`text-sm font-bold ${
              isDark ? 'text-[#F8FAFC]' : 'text-[#0F172A]'
            }`}
          >
            Índice hexagonal H3
          </figcaption>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isDark
                ? 'bg-[#064E3B] text-[#34D399]'
                : 'bg-[#ECFDF5] text-[#0F766E]'
            }`}
          >
            6 vecinos equidistantes
          </span>
        </div>

        <svg
          viewBox="0 0 220 156"
          role="img"
          aria-label="Índice hexagonal H3 donde los seis hexágonos vecinos están exactamente a la misma distancia del centro"
          className="mx-auto mt-3 h-36 w-full max-w-[210px]"
        >
          {[
            { cx: 110, cy: 78, center: true },
            { cx: 110, cy: 36, center: false },
            { cx: 146, cy: 57, center: false },
            { cx: 146, cy: 99, center: false },
            { cx: 110, cy: 120, center: false },
            { cx: 74, cy: 99, center: false },
            { cx: 74, cy: 57, center: false },
          ].map((hex, index) => {
            const radius = 21;
            const pts = Array.from({ length: 6 }, (_, i) => {
              const angle = (Math.PI / 180) * (60 * i);
              return `${(hex.cx + radius * Math.cos(angle)).toFixed(1)},${(
                hex.cy +
                radius * Math.sin(angle)
              ).toFixed(1)}`;
            }).join(' ');

            return (
              <polygon
                key={index}
                points={pts}
                fill={
                  isDark
                    ? hex.center
                      ? '#064E3B'
                      : '#1E293B'
                    : hex.center
                      ? '#CCFBF1'
                      : '#FFFFFF'
                }
                stroke={
                  isDark
                    ? hex.center
                      ? '#34D399'
                      : '#059669'
                    : hex.center
                      ? '#0F766E'
                      : '#5EEAD4'
                }
                strokeWidth={hex.center ? 2 : 1.35}
                strokeLinejoin="round"
              />
            );
          })}

          {[
            [110, 36],
            [146, 57],
            [146, 99],
            [110, 120],
            [74, 99],
            [74, 57],
          ].map(([nx, ny], idx) => (
            <line
              key={idx}
              x1="110"
              y1="78"
              x2={nx}
              y2={ny}
              stroke={isDark ? '#34D399' : '#0F766E'}
              strokeWidth="1.25"
              strokeDasharray="2.5 2.5"
              opacity="0.7"
            />
          ))}

          <circle cx="110" cy="78" r="3.5" fill={isDark ? '#34D399' : '#0F766E'} />
          <g>
            <rect
              x="148"
              y="10"
              width="66"
              height="20"
              rx="10"
              fill={isDark ? '#064E3B' : '#FFFFFF'}
              stroke={isDark ? '#34D399' : '#99F6E4'}
              strokeWidth="1"
            />
            <text
              x="181"
              y="23.5"
              textAnchor="middle"
              fill={isDark ? '#34D399' : '#0F766E'}
              className="text-[10px] font-bold"
            >
              Todos 1,0×
            </text>
          </g>
        </svg>

        <p
          className={`mt-2 text-xs leading-relaxed ${
            isDark ? 'text-[#94A3B8]' : 'text-[#475569]'
          }`}
        >
          Cada celda H3 tiene exactamente 6 vecinos a la misma distancia centro a centro. Eso permite comparar cuadras linderas sin sesgos geométricos.
        </p>
      </figure>
    </div>
  );
}
