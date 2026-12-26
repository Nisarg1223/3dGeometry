const paper = 'var(--paper)',
  ink = 'var(--ink)',
  accent = 'var(--accent)',
  highlight = 'var(--highlight)';
const clamp = (n) => Math.max(0, Math.min(1, n));
const sequence = (n, fn) => Array.from({ length: n }, (_, i) => <g key={i}>{fn(i)}</g>);

function Card({ x, y, w, h, fill = paper, children }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} rx="12" fill={fill} stroke={ink} strokeOpacity=".25" />
      {children}
    </g>
  );
}
function Label({ x, y, children, size = 13, color = ink }) {
  return (
    <text x={x} y={y} fontFamily="monospace" fontSize={size} fontWeight="600" fill={color}>
      {children}
    </text>
  );
}
function Trace({ path, amount, color = accent, width = 3 }) {
  return (
    <path
      d={path}
      pathLength="1"
      strokeDasharray="1"
      strokeDashoffset={1 - clamp(amount)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
function Copy({ y = 52, count = 3, width = 100 }) {
  return sequence(count, (i) => (
    <rect
      x="16"
      y={y + i * 13}
      width={width * (i === count - 1 ? 0.62 : 1)}
      height="5"
      rx="2"
      fill={ink}
      opacity=".25"
    />
  ));
}

// Each diagram is a pure function of scroll position. No timers or random
// samples, so scrolling backwards reconstructs the same intermediate frames.
function Diagram({ kind, p }) {
  const a = clamp(p),
    b = clamp(p - 1);
  switch (kind) {
    case 'orbit': {
      const points = [
        [78, 70],
        [234, 41],
        [406, 81],
        [386, 235],
        [181, 266],
        [60, 198],
      ];
      return (
        <>
          {sequence(3, (i) => (
            <circle cx="229" cy="151" r={54 + i * 50} stroke={ink} opacity=".1" fill="none" />
          ))}
          {points.map(([x, y], i) => (
            <g key={x}>
              <Trace path={`M229 151 L${x} ${y}`} amount={a * 1.5 - i * 0.1} />
              <circle cx={x} cy={y} r={15 + a * 4} stroke={accent} strokeWidth="2" fill={paper} />
              <Label x={x - 8} y={y + 5}>
                0{i + 1}
              </Label>
            </g>
          ))}
          <circle cx="229" cy="151" r={36 + 5 * a} fill={accent} />
          <Label x="210" y="156" color={paper}>
            CLAIM
          </Label>
          <g opacity={b} transform={`translate(0 ${20 * (1 - b)})`}>
            <Card x={258} y={176} w={193} h={108}>
              <Label x={16} y={28}>
                SOURCE 04 · P. 12
              </Label>
              <rect x="15" y="45" width="150" height="14" fill={accent} opacity=".4" />
              <Copy width={155} />
            </Card>
          </g>
        </>
      );
    }
    case 'wave':
      return (
        <>
          {sequence(2, (j) => (
            <g transform={`translate(0 ${j * 93})`}>
              <Label x={25} y={35}>
                {j ? 'VOICE B' : 'VOICE A'}
              </Label>
              {sequence(69, (i) => {
                const h =
                  4 +
                  Math.abs(Math.sin(i * 0.76) * Math.cos(i * 0.13)) *
                    54 *
                    (Math.floor(i / 13) % 2 === j ? 1 : 0.18);
                return (
                  <rect x={26 + i * 6.2} y={78 - h / 2} width="4" height={h} rx="2" fill={j ? ink : accent} />
                );
              })}
            </g>
          ))}
          <rect x="154" y="21" width={154 * a} height="196" fill={accent} opacity=".17" />
          <path d={`M${154 + 154 * a} 21v197`} stroke={accent} strokeWidth="3" />
          <Card x={25} y={235} w={430} h={58}>
            <Label x={18} y={34}>
              00:14 — 00:29
            </Label>
            <g opacity={b}>
              <Label x={268} y={34}>
                CLIP READY ↗
              </Label>
            </g>
          </Card>
        </>
      );
    case 'stack':
      return (
        <>
          {['DATABASE', 'WORKER', 'API'].map((label, i) => {
            const y = 218 - i * (18 + 56 * a) + i * 41 * b;
            return (
              <g key={label} transform={`translate(0 ${y})`} opacity={i ? (0.35 + 0.65 * a) * (1 - b) : 1}>
                <path d="M55 0 240 -51 425 0 425 17 240 68 55 17Z" fill={ink} />
                <path d="M55 0 240 -51 425 0 240 51Z" fill={i === 1 ? highlight : accent} stroke={paper} />
                <Label x={207} y={5} color={paper}>
                  {label}
                </Label>
              </g>
            );
          })}
          <Label x={25} y={28}>
            {b > 0.65 ? 'PREVIEW EXPIRED' : a > 0.6 ? 'PREVIEW / PR-024' : 'FORK / LOCAL'}
          </Label>
        </>
      );
    case 'burst':
      return (
        <Card x={30} y={24} w={420} h={272}>
          <Label x={24} y={36}>
            DRAFT / 02
          </Label>
          <g fontFamily="Georgia,serif" fontSize="23" fill={ink}>
            <text x="24" y="89">
              We build tools for writers.
            </text>
            <rect x="24" y="103" width="142" height="31" fill={highlight} opacity=".48" />
            <text x="24" y="127">
              We build tools for editors.
            </text>
            <Trace path="M24 121H164" amount={a} />
            <g opacity={a}>
              <text x="24" y="191">
                We build tools for writers
              </text>
              <text x="24" y="222">
                and editors.
              </text>
            </g>
          </g>
          <g opacity={b}>
            <Label x={24} y={253}>
              REVISION / 2 WORDS REMOVED
            </Label>
          </g>
        </Card>
      );
    case 'peaks':
      return (
        <>
          {sequence(5, (i) => (
            <path d={`M35 ${41 + i * 43}h410`} stroke={ink} opacity=".16" />
          ))}
          <Trace
            path="M35 196L80 172 129 178 178 142 220 155 268 79 310 93 354 55 397 68 445 28"
            amount={1}
            width={5}
          />
          <path d="M221 40V227" stroke={ink} strokeDasharray="4 4" />
          <Label x={162} y={29}>
            RELEASE
          </Label>
          <Trace
            path="M35 196L80 187 129 163 178 184 220 149 268 143 310 118 354 142 397 96 445 112"
            amount={a}
            color={ink}
          />
          {sequence(3, (i) => (
            <g opacity={b}>
              <rect x={34 + i * 140} y="248" width={131 - i * 16} height="38" rx="5" fill={accent} />
              <Label x={42 + i * 140} y={272} color={paper}>
                {['VISIT 100', 'JOIN 68', 'USE 42'][i]}
              </Label>
            </g>
          ))}
        </>
      );
    case 'tunnel':
      return (
        <>
          <Card x={29} y={26} w={422} h={265}>
            {sequence(3, (i) => (
              <circle cx={20 + 14 * i} cy="20" r="4" fill={accent} />
            ))}
            <Label x={122} y={25}>
              RUN / 003
            </Label>
            <Label x={43} y={77}>
              Project name
            </Label>
            <Card x={42} y={94} w={335} h={54}>
              <Label x={19} y={33}>
                {a > 0.48 ? '{{ project.name }}' : 'Studio North'}
              </Label>
            </Card>
            <Card x={42} y={170} w={175} h={49} fill={accent}>
              <Label x={19} y={29} color={paper}>
                {b > 0.5 ? 'REVIEW REQUIRED' : 'CREATE PROJECT'}
              </Label>
            </Card>
          </Card>
          <path
            transform={`translate(${120 + 180 * a - 74 * b} ${89 + 70 * a + 60 * b})`}
            d="M0 0 8 39 16 25 29 41 36 35 23 19 38 17Z"
            fill={ink}
            stroke={paper}
            strokeWidth="2"
          />
        </>
      );
    case 'dots':
      return (
        <>
          {sequence(5, (i) => (
            <g transform={`translate(${24 + 87 * i} 26)`}>
              <Label x={17} y={16}>
                {['MON', 'TUE', 'WED', 'THU', 'FRI'][i]}
              </Label>
              {sequence(6, (j) => (
                <rect x="0" y={34 + 38 * j} width="79" height="33" rx="6" fill={ink} opacity=".07" />
              ))}
              {sequence(2, (j) => (
                <rect
                  x="0"
                  y={34 + 38 * (((i + j * 3) % 6) * (1 - a) + a * j)}
                  width="79"
                  height="33"
                  rx="6"
                  fill={j ? ink : accent}
                />
              ))}
            </g>
          ))}
          <g opacity={b}>
            <rect x="24" y="176" width={427 * b} height="107" rx="8" fill={ink} />
            <Label x={148} y={236} size={18} color={paper}>
              FOCUS / 3 HOURS
            </Label>
          </g>
        </>
      );
    case 'helix':
      return (
        <>
          {sequence(2, (i) => (
            <Card x={20 + i * 229} y={32} w={210} h={199}>
              <Label x={18} y={32}>
                {i ? 'PRODUCTION' : 'DESIGN'}
              </Label>
              <rect
                x="18"
                y="56"
                width="174"
                height="64"
                rx={i ? 4 + 27 * a : 31}
                fill={i && a < 0.4 ? ink : accent}
              />
              <Label x={77} y={94} color={paper}>
                Publish
              </Label>
              <Label x={18} y={165}>
                radius: {i ? Math.round(4 + 27 * a) : 31}px
              </Label>
            </Card>
          ))}
          <Trace path="M62 259H418" amount={b} />
          <g opacity={b}>
            <Label x={137} y={289}>
              PR #42 · Ready for review
            </Label>
          </g>
        </>
      );
    case 'loops':
      return (
        <>
          {sequence(3, (i) => (
            <g>
              <Trace path={`M145 ${65 + 92 * i} C205 ${65 + 92 * i} 170 157 232 157`} amount={a} />
              <Card x={16} y={39 + 92 * i} w={129} h={52}>
                <Label x={14} y={31}>
                  Ticket #{61 + i}
                </Label>
              </Card>
            </g>
          ))}
          <circle cx="252" cy="157" r={36 + a * 6} fill={accent} />
          <Label x={229} y={162} color={paper}>
            v2.04
          </Label>
          <Trace path="M294 157H336" amount={b} />
          <g opacity={b}>
            <Card x={332} y={103} w={132} h={108}>
              <Label x={15} y={31}>
                03 REPLIES
              </Label>
              <Copy width={94} />
            </Card>
          </g>
        </>
      );
    case 'bars':
      return (
        <>
          <Label x={24} y={34}>
            12,000 REQUESTS
          </Label>
          {sequence(18, (i) => {
            const h = 52 + i * 6 + 31 * Math.sin(i * 1.6);
            return (
              <g>
                <rect x={24 + i * 24} y={219 - h} width="17" height={h} rx="4" fill={ink} opacity=".35" />
                <rect
                  x={24 + i * 24}
                  y={219 - h}
                  width="17"
                  height={a * Math.max(0, h - 78)}
                  rx="3"
                  fill={accent}
                />
              </g>
            );
          })}
          <Trace path="M23 141H455" amount={a} color={ink} width={1} />
          <g opacity={b}>
            <Card x={22} y={242} w={434} h={54}>
              <Label x={17} y={33}>
                2,000 × $0.002
              </Label>
              <Label x={321} y={34} size={20}>
                $4.00
              </Label>
            </Card>
          </g>
        </>
      );
  }
}

export default function WorkflowGraphic({ kind, phase, label }) {
  return (
    <svg viewBox="0 0 480 320" role="img" aria-label={label}>
      <Diagram kind={kind} p={phase} />
    </svg>
  );
}
