import { useId } from 'react';

const repeat = (n, draw) => Array.from({ length: n }, (_, i) => <g key={i}>{draw(i)}</g>);
const turn = (angle) => 'rotate(' + angle + ' 200 200)';

function illustration(kind, paint, metal, a, b, ink, brand) {
  const dark = '#18191c',
    white = '#fffbf2';
  const disc = (r, fill, x = 200, y = 200) => <circle cx={x} cy={y} r={r} fill={fill} />;
  const box = (x, y, w, h, r, fill) => <rect x={x} y={y} width={w} height={h} rx={r} fill={fill} />;
  const ring = (rx, ry, angle, width = 2) => (
    <ellipse
      cx="200"
      cy="200"
      rx={rx}
      ry={ry}
      transform={turn(angle)}
      stroke={paint}
      strokeWidth={width}
      fill="none"
    />
  );
  switch (kind) {
    case 'orbit':
      return (
        <>
          {repeat(26, (i) => ring(174, 54 + i * 2, i * 5))}
          {disc(46, metal)}
          {disc(15, b, 58, 134)}
          {disc(9, a, 305, 305)}
        </>
      );
    case 'wave':
      return repeat(54, (i) => (
        <path
          d="M24 200 Q100 -70 200 200 T376 200"
          transform={'translate(0 ' + (i - 27) * 2 + ') rotate(' + (i - 27) * 1.2 + ' 200 200)'}
          fill="none"
          stroke={paint}
          strokeWidth="2"
        />
      ));
    case 'stack':
      return repeat(7, (i) => (
        <path
          transform={'translate(0 ' + (6 - i) * 31 + ')'}
          d="M30 108 200 29 370 108V120L200 202 30 120Z"
          fill={paint}
          stroke={dark}
          strokeWidth="3"
        />
      ));
    case 'burst':
      return repeat(40, (i) => <path transform={turn(i * 9)} d="M200 190 187 21 216 74Z" fill={paint} />);
    case 'peaks':
      return repeat(14, (i) => (
        <path
          transform={'translate(0 ' + i * 10 + ')'}
          d="M15 213 112 80 159 141 247 28 385 213Z"
          fill={paint}
          stroke={ink}
          strokeWidth="1.4"
        />
      ));
    case 'tunnel':
      return repeat(26, (i) => (
        <rect
          x={65 + i * 4}
          y={65 + i * 4}
          width={270 - i * 8}
          height={270 - i * 8}
          rx="24"
          transform={turn(i * 4)}
          stroke={paint}
          strokeWidth="3"
          fill="none"
        />
      ));
    case 'dots':
      return repeat(121, (i) =>
        disc(
          3 + 12 * Math.abs(Math.sin(i * 0.31)),
          i % 4 ? a : ink,
          40 + (i % 11) * 32,
          40 + Math.floor(i / 11) * 32,
        ),
      );
    case 'helix':
      return repeat(38, (i) => {
        const dx = Math.cos(i * 0.16) * 104,
          y = 34 + i * 9;
        return (
          <g transform={turn(28)}>
            <path d={'M' + (200 - dx) + ' ' + y + 'h' + dx * 2} stroke={ink} opacity=".45" />
            {disc(10, a, 200 - dx, y)}
            {disc(10, b, 200 + dx, y)}
          </g>
        );
      });
    case 'loops':
      return repeat(12, (i) => ring(162, 69, i * 15, 7));
    case 'bars':
      return repeat(18, (i) => {
        const h = 70 + i * 11 + 50 * Math.sin(i * 0.9);
        return box(24 + i * 20, 340 - h, 16, h, 8, paint);
      });
    case 'fold':
      return (
        <>
          <path d="M36 105 200 20 364 105 200 201 364 294 200 380 36 294 200 201Z" fill={paint} />
          <path d="M36 105V294L200 201 364 105V294Z" fill={ink} />
        </>
      );
    case 'grid':
      return repeat(64, (i) => (
        <g transform={'translate(' + [40 + (i % 8) * 40, 40 + Math.floor(i / 8) * 40] + ')'}>
          {(i * i + i * 7) % 13 < 6 ? box(0, 0, 39, 39, 1, paint) : disc(19, i % 2 ? a : ink, 20, 20)}
        </g>
      ));
    case 'petal':
      return (
        <>
          {repeat(13, (i) => (
            <ellipse
              cx="200"
              cy="122"
              rx="40"
              ry="100"
              transform={turn((i * 360) / 13)}
              fill={paint}
              stroke={ink}
            />
          ))}
          {disc(49, ink)}
          {disc(30, b)}
        </>
      );
    case 'ribbon':
      return repeat(24, (i) => (
        <path
          fill="none"
          stroke={paint}
          strokeWidth="5"
          transform={turn(i * 2)}
          d="M47 315C84 -255 335 655 354 81"
        />
      ));
    case 'steps':
      return repeat(10, (i) => (
        <g transform={'translate(' + [i * 25, -i * 27] + ')'}>
          {box(34, 294, 108, 44, 4, ink)}
          {box(30, 288, 108, 44, 4, paint)}
        </g>
      ));
    case 'eclipse':
      return (
        <>
          {disc(164, paint)}
          {disc(152, dark, 219, 180)}
          {repeat(10, (i) => ring(186 - i * 3, 40 - i * 2, -22, 1))}
        </>
      );
    case 'type':
      return (
        <g transform={turn(-14)}>
          {box(48, 48, 304, 304, 16, ink)}
          <text x="200" y="270" fontFamily="Georgia,serif" fontSize="198" fill={b} textAnchor="middle">
            Aa
          </text>
        </g>
      );
    case 'mesh':
      return repeat(42, (i) => (
        <path
          fill="none"
          stroke={paint}
          strokeWidth="2"
          transform={turn(i * 2)}
          d="M60 60 Q200 350 340 60L340 340Q200 50 60 340Z"
        />
      ));
    case 'tiles':
      return repeat(9, (i) => (
        <g
          transform={
            'translate(' +
            [38 + (i % 3) * 108, 38 + Math.floor(i / 3) * 108] +
            ') rotate(' +
            i * 90 +
            ' 54 54)'
          }
        >
          {box(0, 0, 108, 108, 9, ink)}
          <path fill={i % 2 ? b : a} d="M0 108A108 108 0 0 1 108 0V54A54 54 0 0 0 54 108Z" />
        </g>
      ));
    case 'sun':
      return (
        <>
          {disc(166, paint)}
          {repeat(14, (i) => (
            <path stroke={ink} strokeWidth={i + 1} d={'M20 ' + (194 + i * 13) + 'h360'} />
          ))}
        </>
      );
    case 'can':
      return (
        <g transform={turn(13)}>
          {box(120, 39, 160, 322, 34, paint)}
          {box(130, 34, 140, 12, 6, metal)}
          {box(132, 354, 136, 10, 5, metal)}
          {disc(62, '#ffed71', 200, 242)}
          {repeat(10, (i) => (
            <path
              transform={'rotate(' + i * 36 + ' 200 242)'}
              stroke={white}
              strokeWidth="4"
              d="M200 242V183"
            />
          ))}
          <text
            x="200"
            y="159"
            fontSize="64"
            fontWeight="900"
            fontStyle="italic"
            textAnchor="middle"
            fill={white}
            textLength="143"
            lengthAdjust="spacingAndGlyphs"
          >
            {brand}
          </text>
        </g>
      );
    case 'camera':
      return (
        <g transform={turn(-10)}>
          {box(69, 85, 64, 32, 6, metal)}
          {box(24, 103, 352, 204, 25, metal)}
          {box(24, 154, 352, 135, 9, dark)}
          {box(298, 115, 52, 26, 5, dark)}
          {disc(9, a, 61, 130)}
          {[104, 99, 90, 80, 64, 53, 29, 16].map((r, i) => (
            <g key={r}>
              {disc(r, [dark, metal, dark, '#414147', dark, paint, dark, '#313247'][i], 219, 216)}
            </g>
          ))}
          {disc(8, white, 203, 191)}
        </g>
      );
    case 'bottle':
      return (
        <>
          {box(157, 24, 86, 78, 9, dark)}
          {box(165, 99, 70, 24, 3, metal)}
          {box(86, 120, 228, 242, 28, paint)}
          {box(101, 148, 198, 195, 17, '#ffffff30')}
          {box(117, 180, 166, 110, 3, white)}
          <text
            x="200"
            y="246"
            textAnchor="middle"
            fontFamily="serif"
            fontSize="36"
            fill={dark}
            textLength="132"
            lengthAdjust="spacingAndGlyphs"
          >
            {brand}
          </text>
        </>
      );
    case 'keys':
      return (
        <g transform={turn(-22)}>
          {box(16, 98, 368, 217, 16, dark)}
          {box(16, 90, 368, 217, 16, metal)}
          {repeat(50, (i) =>
            box(
              31 + (i % 10) * 34,
              105 + Math.floor(i / 10) * 36,
              31,
              32,
              5,
              i % 10 === 0 ? a : i % 7 ? white : b,
            ),
          )}
          {box(98, 249, 168, 32, 6, a)}
        </g>
      );
    case 'vinyl':
      return (
        <>
          {disc(181, dark)}
          {repeat(33, (i) => ring(80 + i * 3, 80 + i * 3, 0, 0.55))}
          {disc(71, paint)}
          {disc(9, dark)}
        </>
      );
    case 'speaker':
      return (
        <g transform={turn(11)}>
          {box(61, 51, 278, 298, 92, paint)}
          {disc(120, dark)}
          {repeat(21, (i) => {
            const w = Math.sqrt(12100 - 100 * (i - 10) ** 2);
            return box(200 - w, 98 + 10 * i, 2 * w, 4, 2, metal);
          })}
          {disc(6, b, 200, 334)}
        </g>
      );
    case 'book':
      return (
        <g transform={turn(12)}>
          {box(83, 46, 251, 322, 6, ink)}
          {box(77, 40, 251, 322, 6, white)}
          {box(70, 31, 251, 322, 6, paint)}
          {box(82, 31, 3, 322, 0, ink)}
          <text x="103" y="231" fontFamily="serif" fontSize="209" fill={white}>
            M
          </text>
          {box(105, 297, 161, 3, 0, white)}
        </g>
      );
    case 'lamp':
      return (
        <>
          {box(181, 168, 38, 180, 9, metal)}
          {box(108, 333, 184, 24, 12, metal)}
          <path fill={paint} d="M38 203a162 158 0 0 1 324 0Z" />
          <ellipse cx="200" cy="203" rx="162" ry="18" fill={white} />
        </>
      );
    case 'watchface':
      return (
        <g transform={turn(16)}>
          {box(134, 9, 132, 382, 29, paint)}
          {box(289, 148, 27, 50, 12, dark)}
          {box(93, 75, 214, 250, 51, metal)}
          {box(101, 83, 198, 234, 46, dark)}
          {ring(81, 81, 0, 9)}
          <text x="200" y="214" textAnchor="middle" fontFamily="monospace" fontSize="44" fill={white}>
            04:32
          </text>
        </g>
      );
    case 'cup':
      return (
        <>
          <ellipse cx="293" cy="205" rx="74" ry="70" fill="none" stroke={a} strokeWidth="32" />
          <path d="M40 109H303L273 310Q175 353 69 310Z" fill={paint} />
          <ellipse cx="171" cy="109" rx="131" ry="34" fill={ink} stroke={b} strokeWidth="8" />
        </>
      );
  }
}

export default function Artwork({ kind, values: v }) {
  const id = useId();
  return (
    <svg viewBox="0 0 400 400" aria-hidden="true">
      <defs>
        {[
          [v.highlight, v.accent, v.highlight],
          ['#656770', '#fafafa', '#81838d'],
        ].map((colors, i) => (
          <linearGradient key={i} id={id + i} x2="95%" y2={i ? '18%' : '54%'}>
            {colors.map((color, j) => (
              <stop key={j} offset={[0, 0.64, 1][j]} stopColor={color} />
            ))}
          </linearGradient>
        ))}
      </defs>
      {illustration(kind, 'url(#' + id + '0)', 'url(#' + id + '1)', v.accent, v.highlight, v.ink, v.brand)}
    </svg>
  );
}
