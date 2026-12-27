const list = (count, draw) => Array.from({ length: count }, (_, i) => draw(i));

function Illustration({ theme, brand }) {
  switch (theme) {
    case 'sonic':
      return (
        <svg viewBox="0 0 800 800">
          {list(22, (i) => (
            <ellipse
              key={i}
              cx={400}
              cy={400}
              rx={116 + i * 13}
              ry={215 + i * 7}
              transform={'rotate(' + i * 7 + ' 400 400)'}
              strokeOpacity={0.13 + i * 0.017}
            />
          ))}
        </svg>
      );
    case 'desert':
      return (
        <>
          <div className="sun" />
          <div className="signature">{brand}</div>
        </>
      );
    case 'tempo':
      return (
        <svg viewBox="-200 -200 400 400">
          {list(100, (i) => (
            <path
              key={i}
              transform={'rotate(' + i * 3.6 + ')'}
              d={'M0 -172 v' + (i % 5 ? -6 : -18)}
              strokeWidth={i % 5 ? 1 : 2}
            />
          ))}
          <circle r="158" strokeWidth="8" strokeDasharray="223 845" />
        </svg>
      );
    case 'splash':
      return (
        <>
          <div className="big-brand">{brand}</div>
          {list(34, (i) => (
            <i
              className="bubble"
              key={i}
              style={{
                left: ((i * 37) % 100) + '%',
                top: ((i * 23) % 93) + '%',
                width: (i % 6) * 0.72 + 0.5 + '%',
                animationDelay: -i * 0.58 + 's',
              }}
            />
          ))}
        </>
      );
    case 'riviera':
      return (
        <>
          <div className="sun" />
          <svg viewBox="0 0 1200 160" preserveAspectRatio="none">
            {list(14, (i) => (
              <path
                key={i}
                d={'M-50 ' + (25 + i * 12) + ' q 130 -30 275 0 t 275 0 t 275 0 t 275 0 t 275 0'}
              />
            ))}
          </svg>
        </>
      );
    case 'dew':
      return (
        <>
          {list(8, (i) => (
            <i
              className="dew-drop"
              key={i}
              style={{
                width: 3 + i * 1.4 + '%',
                left: [8, 82, 68, 14, 78, 23, 55, 30][i] + '%',
                top: [14, 26, 70, 68, 52, 11, 4, 74][i] + '%',
              }}
            />
          ))}
        </>
      );
    case 'portal':
      return <div className="beam" />;
    case 'arcade':
      return (
        <>
          <div className="speed-marks" />
          <svg viewBox="0 0 400 400" strokeWidth="5">
            <path d="M25 96l24-37 24 37zM34 300l32 32m0-32-32 32" />
            <circle cx="338" cy="105" r="22" />
            <rect x="313" y="284" width="38" height="38" transform="rotate(18 332 303)" />
          </svg>
        </>
      );
    case 'acoustic':
      return (
        <svg viewBox="0 0 1000 300" preserveAspectRatio="none">
          {list(144, (i) => {
            const h = 11 + 111 * Math.pow(Math.cos(i * 0.079), 2) * (0.3 + 0.7 * Math.sin(i * 4) ** 2);
            return <path key={i} d={'M' + i * 7 + ' ' + (150 - h) + 'v' + 2 * h} strokeWidth="2.5" />;
          })}
        </svg>
      );
    case 'draft':
      return (
        <svg viewBox="0 0 500 500">
          <path
            d="M35 50v400m-8-388 16-16m-16 412 16-16M55 50h405M55 450h405M250 12v476M60 250h390"
            strokeDasharray="6 6"
          />
          <circle cx="250" cy="245" r="152" />
          <path d="M75 474H440m-365-7v14m365-14v14" />
        </svg>
      );
    case 'summit':
      return (
        <svg viewBox="0 0 1100 350" preserveAspectRatio="none">
          {list(5, (i) => (
            <path
              key={i}
              fill="currentColor"
              fillOpacity={0.13 + i * 0.065}
              stroke="none"
              d={
                'M0 ' +
                (167 + i * 21) +
                ' L180 ' +
                (102 + i * 50) +
                ' 297 ' +
                (158 + i * 38) +
                ' 580 ' +
                (30 + i * 57) +
                ' 704 ' +
                (90 + i * 37) +
                ' 900 ' +
                (5 + i * 61) +
                ' 1100 ' +
                (98 + i * 33) +
                'V360H0Z'
              }
            />
          ))}
        </svg>
      );
    case 'rouge':
      return (
        <svg viewBox="0 0 400 460">
          {list(90, (i) => (
            <path
              key={i}
              d={
                'M' +
                (-66 + i * 1.48) +
                ' ' +
                (360 + 24 * Math.sin(i * 1.28)) +
                ' Q145 141 ' +
                (360 + i * 0.95) +
                ' ' +
                (64 + 37 * Math.cos(i * 2.5))
              }
              strokeWidth={1 + (i % 7)}
              opacity=".68"
            />
          ))}
        </svg>
      );
    case 'citrus':
      return (
        <>
          <div className="wedge" />
          <div className="wedge" />
          <div className="wedge" />
          <div className="leaf" />
          <div className="leaf" />
        </>
      );
    case 'film':
      return (
        <>
          <div className="finder" />
          <div className="film-edge" />
          <div className="exposure">35 MM&emsp; •&emsp; F/2.8&emsp; •&emsp; ISO 400</div>
        </>
      );
    case 'botanic':
      return (
        <svg viewBox="0 0 540 600">
          {list(12, (i) => (
            <g key={i} transform={'rotate(' + i * 30 + ' 270 300)'}>
              <path d="M270 300 Q110 123 270 22 Q430 123 270 300" fill="currentColor" fillOpacity=".05" />
              <path d="M270 300V22" />
            </g>
          ))}
        </svg>
      );
    case 'matrix':
      return (
        <div className="blueprint">
          {list(12, (i) => (
            <i key={i}>{'F' + (i + 1)}</i>
          ))}
        </div>
      );
    case 'groove':
      return (
        <>
          <div className="big-brand">{brand}</div>
          <div className="sticker">
            33⅓
            <br />
            RPM
          </div>
        </>
      );
    case 'pop':
      return (
        <svg viewBox="0 0 400 400">
          {list(5, (i) => (
            <path
              key={i}
              transform={'translate(200 200) rotate(' + i * 15 + ') scale(' + (1 - i * 0.1) + ')'}
              d="M0-190Q180-190 173-50T125 145T-120 121T-170-85T0-190Z"
              strokeWidth="3"
            />
          ))}
        </svg>
      );
    case 'press':
      return (
        <>
          <div className="folio-mark">№ 01</div>
          <div className="press-rule" />
        </>
      );
    case 'lunar':
      return <div className="alcove" />;
    case 'track':
      return (
        <svg viewBox="-150 -150 300 300">
          {list(9, (i) => (
            <rect
              key={i}
              x={-90 - i * 6}
              y={-155 - i * 6}
              width={180 + i * 12}
              height={310 + i * 12}
              rx={90 + i * 6}
            />
          ))}
        </svg>
      );
    case 'kiln':
      return (
        <>
          <div className="table" />
          <div className="steam">
            {list(3, (i) => (
              <i key={i} />
            ))}
          </div>
        </>
      );
  }
}
export default function LaunchArt({ theme, brand }) {
  return (
    <div className="launch-art" aria-hidden="true">
      <Illustration theme={theme} brand={brand} />
    </div>
  );
}
