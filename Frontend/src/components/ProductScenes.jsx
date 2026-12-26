import { useEffect, useRef } from 'react';

// A backlit limb and cloud bands on a sphere. Keep the texture static and
// move the horizon with scroll instead of rebuilding it on every frame.
function Horizon() {
  const ref = useRef();
  useEffect(() => {
    const ctx = ref.current.getContext('2d');
    const w = 1200,
      h = 340,
      buffer = ctx.createImageData(w, h);
    const hash = (x, y) => {
      const n = Math.sin(x * 54.37 + y * 238.1) * 43824.1;
      return n - Math.floor(n);
    };
    function noise(x, y) {
      const a = Math.floor(x),
        b = Math.floor(y),
        u = x - a,
        v = y - b;
      return (
        ((1 - u) * hash(a, b) + u * hash(a + 1, b)) * (1 - v) +
        ((1 - u) * hash(a, b + 1) + u * hash(a + 1, b + 1)) * v
      );
    }
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const d = 1 - ((x - w / 2) / 890) ** 2 - ((y - 900) / 890) ** 2;
        if (d < 0) continue;
        const depth = Math.sqrt(d);
        let n = 0;
        for (let i = 1; i < 128; i *= 2)
          n += (noise((i * x) / 99, i * depth * 14 + Math.sin(x / 76) * i) - 0.48) / i ** 0.49;
        const light = Math.max(0.05, 1 - Math.abs(x - 710) / 590 - depth * 0.6);
        const clouds = Math.max(0, n - 0.07) * 180 * light;
        const halo = Math.exp(-depth * 13);
        const at = 4 * (x + w * y);
        buffer.data.set(
          [
            4 + clouds + 225 * halo,
            13 + clouds + 48 * light + 225 * halo,
            29 + clouds + 100 * light + 250 * halo,
            255,
          ],
          at,
        );
      }
    ctx.putImageData(buffer, 0, 0);
  }, []);
  return <canvas ref={ref} width="1200" height="340" className="mission-horizon" />;
}

export default function ProductScenes({ id }) {
  if (id === 'vela')
    return (
      <>
        <div className="mission-stars" />
        <Horizon />
        <svg viewBox="0 0 1000 600" preserveAspectRatio="none" className="mission-track">
          <path d="M-30 558 Q540 12 1040 247" fill="none" stroke="currentColor" strokeDasharray="3 7" />
          <g stroke="var(--spot)" fill="none">
            <path d="M670 256 L535 507 L742 505 Z" opacity=".32" />
            {[0, 1, 2, 3].map((i) => (
              <path
                key={i}
                d={
                  'M' +
                  (650 - i * 24) +
                  ' ' +
                  (310 + i * 48) +
                  ' q ' +
                  (18 + i * 19) +
                  ' 16 ' +
                  (35 + i * 38) +
                  ' 3'
                }
              />
            ))}
          </g>
        </svg>
      </>
    );
  if (id === 'pulsepad')
    return (
      <div className="pulse-meter">
        {Array.from({ length: 32 }, (_, i) => (
          <i key={i} style={{ '--beat': i }} />
        ))}
      </div>
    );
  if (id === 'solenne')
    return (
      <>
        <div className="atelier-window" />
        <div className="atelier-table" />
      </>
    );
  if (id === 'gimbal')
    return (
      <svg viewBox="-200 -200 400 400" className="axis-instrument" fill="none" stroke="currentColor">
        <circle r="178" opacity=".35" />
        <circle r="124" strokeDasharray="1 5" />
        <path d="M-200 0 H200 M0 -200 V200" opacity=".25" />
        <g className="axis-dial">
          {Array.from({ length: 120 }, (_, i) => (
            <path key={i} transform={'rotate(' + i * 3 + ')'} d={'M0 -179 v' + (i % 10 ? -4 : -13)} />
          ))}
          <path stroke="var(--spot)" strokeWidth="4" d="M0 -178 A178 178 0 0 1 154 -89" />
        </g>
      </svg>
    );
  return (
    <svg className="wind-field" viewBox="0 0 1000 600" preserveAspectRatio="none" fill="none">
      {Array.from({ length: 25 }, (_, i) => {
        const d = i - 12;
        return (
          <path
            key={i}
            d={
              'M-5 ' +
              (300 + d * 19) +
              ' C335 ' +
              (300 + d * 19) +
              ' 350 ' +
              (300 + d * 9) +
              ' 540 ' +
              (300 + d * 9) +
              ' S800 ' +
              (300 + 5 * d) +
              ' 1010 ' +
              (300 + 11 * d)
            }
            stroke={i % 3 ? 'var(--spot)' : 'currentColor'}
            strokeWidth={i % 2 ? 1 : 2}
            strokeDasharray={i % 2 ? '25 58' : '54 22'}
            style={{ '--lane': i }}
          />
        );
      })}
    </svg>
  );
}
