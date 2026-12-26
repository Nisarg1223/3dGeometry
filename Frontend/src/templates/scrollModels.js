const details = {
  vela: [
    'The cells turn sunlight into electricity. | The feed collects radio waves reflected by the dish. | The hinge folds the outer panel against the inner panel for launch.',
    'Use a star field and curved Earth horizon. End with a manual orbit tracker.',
  ],
  pulsepad: [
    'The curved cap guides your fingertip. | The cross locks the cap onto the switch. | The plate keeps the switches aligned under pressure.',
    'Use a print-inspired layout with a signal meter. End overhead with sixteen pressable keys and a row and column readout.',
  ],
  solenne: [
    'The broad petals shade the table from direct glare. | Opal glass softens the bright point inside. | The smaller petals reflect amber light back toward the globe.',
    'Stage the lamp in an arched alcove. Move from daylight to dusk, ending with a dimmer.',
  ],
  gimbal: [
    'The outer pivot carries both inner rings. | This pin turns at right angles to the first. | The innermost pivot lets the rotor tilt inside its frame.',
    'Frame the sculpture inside a graduated dial. End with a bank angle control.',
  ],
  vectorfx: [
    'The rounded lip guides air into the fan. | The hub carries the twelve swept blades. | The tapered nozzle directs air out behind the engine.',
    'Use a wind tunnel with streamlines. End in profile with an interactive throttle.',
  ],
};
import { iris } from './iris';

// Reuse IRIS's four chapter slots so exports, history and live editing work
// identically across the collection. Each model supplies its own motion ranges.
function story(id, name, brand, badge, palette, controls, sequence, frames) {
  const [[, , body], [, , optics, opticsBody], [, , aperture, apertureBody], [, , focus, focusBody]] = frames;
  const [finish, spread, detail] = controls;
  return {
    ...iris,
    id,
    name,
    model: id,
    sequence: sequence + ' ' + details[id][1],
    chapters: frames.map((f) => f[0]),
    labels: frames.map((f) => f[1]),
    text: {
      brand,
      notes: details[id][0],
      badge,
      headline: name,
      body,
      optics,
      opticsBody,
      aperture,
      apertureBody,
      focus,
      focusBody,
      button: 'Replay sequence',
    },
    controls: [
      ...['Backdrop', 'Type', 'Accent', finish].map((label, i) => ({
        ...iris.controls[i],
        label,
        value: palette[i],
      })),
      ...[spread, detail].map(([label, min, max, value], i) => ({
        type: 'range',
        key: i ? 'opening' : 'separation',
        label,
        min,
        max,
        value,
        step: 0.05,
      })),
      iris.controls.at(-1),
    ],
  };
}

export const scrollModels = [
  story(
    'vela',
    'VELA 7',
    'Meridian Space',
    'Orbital series / 07',
    ['#060f23', '#eef5ff', '#ffbb51', '#407fff'],
    ['Solar cells', ['Wing extension', 0.65, 1.1, 1], ['Dish tilt', 0, 0.8, 0.45]],
    'Model a foil-wrapped satellite with twin hinged solar arrays. Extend the wings, tilt the parabolic antenna, then rotate into a sun-facing orbit.',
    [
      ['Launch', 'BUS 07', 'From a folded launch configuration to the first downlink over Earth.'],
      [
        'Deploy',
        '02 WINGS',
        'Array deployment',
        'The outer panels swing out from the hinges, doubling the span of the solar wings.',
      ],
      [
        'Signal',
        '01 DISH',
        'First contact',
        'The antenna tilts toward the ground station. Three slender struts hold the receiver above the dish.',
      ],
      [
        'Orbit',
        'SUN SIDE',
        'Orbit tracker',
        'Turn the satellite through one full rotation above the horizon.',
      ],
    ],
  ),
  story(
    'pulsepad',
    'PULSE 16',
    'Shift Instruments',
    'Control surface / 16',
    ['#ece9df', '#212328', '#bd3922', '#34525b'],
    ['Enclosure', ['Key lift', 0.45, 1.25, 1], ['Wave height', 0.2, 0.85, 0.55]],
    'Build a square mechanical macro pad with 16 rounded numbered keys. Separate caps from stems, lift rows in a travelling wave and seat the keys into the case.',
    [
      ['Pad', '4 × 4', 'Sixteen tactile keys in a machined case. Follow a keystroke down to the switch.'],
      [
        'Switch',
        '16 STEMS',
        'Switch stack',
        'The keycaps lift together, exposing a grid of individual switch stems above the plate.',
      ],
      [
        'Wave',
        '04 ROWS',
        'Wave test',
        'One diagonal rises as the previous one falls. Move the scroll wheel slowly to follow the wave.',
      ],
      [
        'Return',
        'HOME ROW',
        'Key test',
        'Press any key to locate it in the matrix. Press it again to release.',
      ],
    ],
  ),
  story(
    'solenne',
    'Solenne',
    'Atelier Lumière',
    'Light study / Nº 03',
    ['#211211', '#fff4da', '#ffc08c', '#ff8c55'],
    ['Petal glaze', ['Petal spread', 0.5, 1.15, 0.95], ['Light intensity', 0.2, 1.5, 1]],
    'Build a sculptural table lamp on a brass stem with two layers of curved petals. Open the petals, illuminate the opal sphere, then lower the inner shade.',
    [
      [
        'Bud',
        '12 PETALS',
        'A table light inspired by a flower at dusk. Two layers of petals surround an opal globe.',
      ],
      [
        'Bloom',
        'OUTER SHADE',
        'The shade',
        'Six outer petals swing away from the centre. The smaller petals follow, revealing the globe.',
      ],
      [
        'Glow',
        'OPAL GLASS',
        'From above',
        'The globe warms to amber. Its reflection travels along the curved inner face of each petal.',
      ],
      ['Dusk', 'LOW LIGHT', 'After dusk', 'Adjust the glow and watch the shade gather around the globe.'],
    ],
  ),
  story(
    'gimbal',
    'AXIS III',
    'Continuum',
    'Kinetic sculpture / III',
    ['#071c1d', '#eafbf1', '#70efca', '#dba85e'],
    ['Ring alloy', ['Gimbal offset', 0.45, 1.25, 1], ['Rotor turns', 1, 5, 3]],
    'Construct three nested precision gimbal rings with pivots and a faceted rotor. Align the rings, spin the rotor on its axle and bank the gimbals apart.',
    [
      [
        'Balance',
        '03 AXES',
        'Three rings turn around a single point. Scroll to trace each axis of this kinetic sculpture.',
      ],
      [
        'Align',
        'COMMON PLANE',
        'The pivots',
        'The gimbals swing into one plane. A pair of pins joins each ring to the next.',
      ],
      [
        'Rotor',
        'CENTRAL AXLE',
        'The spindle',
        'The faceted rotor turns on its spindle while the outer frame tips away.',
      ],
      [
        'Bank',
        'FREE MOTION',
        'Bank angle',
        'Turn the outer frame and follow the central rotor through three planes.',
      ],
    ],
  ),
  story(
    'vectorfx',
    'VORTEX',
    'Vector Works',
    'Turbofan / VX 12',
    ['#111620', '#f0f4ff', '#a8ff38', '#738db3'],
    ['Cowling finish', ['Housing travel', 0.4, 1.15, 1], ['Fan turns', 1, 6, 3]],
    'Build a jet turbine with a rounded nacelle, swept blades, spiral hub and exhaust. Pull the housing back, face the spinning fan and reassemble in profile.',
    [
      ['Intake', 'VX / 12', 'A study of airflow in metal. Look past the polished inlet to the rotor inside.'],
      [
        'Casing',
        '03 STAGES',
        'Section view',
        'The inlet lip, fan and outer housing separate along the drive shaft.',
      ],
      [
        'Spin',
        '12 BLADES',
        'Fan face',
        'The swept blades turn around a striped spinner. Reverse the scroll to see the twist in each blade.',
      ],
      [
        'Thrust',
        'REASSEMBLED',
        'Exhaust',
        'Move the throttle to turn the fan and trace the flow through the nozzle.',
      ],
    ],
  ),
];
