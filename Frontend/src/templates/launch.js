import { directions } from './directions';
// Three stops along the product tour. The order matches the three camera views.
const releases = {
  earbuds: [
    'Wireless audio',
    'Hinged case|Separate buds|Light ring',
    'The lid folds back so you can lift either earbud straight out. | Short stems give you a place to grip without touching the ear tips. | A band of light traces the seam, making the case easy to find in a dark bag.',
    'Ready for the commute',
    'Slip both buds back into the contoured case when you arrive.',
  ],
  dune: [
    'Eau de parfum',
    'Citrus peel|Amber heart|Warm sand',
    'A bright citrus opening recalls the last light on the dunes. | Amber softens the sharp top note as the fragrance settles. | A dry, warm finish stays close to the skin.',
    'The golden hour',
    'An amber fragrance in a clear flacon with a faceted cap.',
  ],
  smartwatch: [
    'Wrist series 01',
    'Activity rings|Side crown|Soft band',
    'Three nested circles put daily progress on a single screen. | Scroll through notifications without covering the display with your hand. | A flexible strap wraps around your wrist and tucks under the case.',
    'A quieter wrist',
    'Set your daily goals and choose which alerts reach you.',
  ],
  can: [
    'Sparkling fruit',
    'Fruit first|Fine bubbles|Pull tab',
    'A bright hit of fruit greets you on the first sip. | Fine carbonation adds a crisp finish without overpowering the fruit. | Chill the can, lift the tab and pour slowly down the inside of a glass.',
    'Serve ice cold',
    'Add a slice of citrus and a handful of ice to a tall glass.',
  ],
  sunglasses: [
    'Sun collection',
    'Round rims|Amber tint|Curved temples',
    'A fine rim follows the curve of each lens. | The warm tint casts a honey tone over the scene. | Tapered arms curve gently behind the ears.',
    'A closer fit',
    'Ask us about frame measurements before choosing a pair.',
  ],
  serum: [
    'Daily face serum',
    'Glass vial|Dropper|Daily layer',
    'The translucent bottle lets you check the remaining serum at a glance. | Squeeze the bulb to collect a few drops without dipping your fingers into the bottle. | Spread a thin layer over clean skin before your moisturizer.',
    'Your morning shelf',
    'Keep the vial upright and replace the dropper after use.',
  ],
  headset: [
    'Immersive display',
    'Face cushion|Twin optics|Rear support',
    'Rounded edges spread contact around the face. | Separate optical windows give each eye its own view. | A curved band supports the headset at the back of the head.',
    'Find your fit',
    'Center the lenses before adjusting the band.',
  ],
  controller: [
    'Wireless gamepad',
    'Dual sticks|Directional pad|Face buttons',
    'Both thumbsticks sit at the same height for a relaxed grip. | A raised cross helps you feel the direction without looking down. | Four separate buttons form a diamond under your right thumb.',
    'Play your way',
    'Choose a finish and ask about platform compatibility.',
  ],
  smartspeaker: [
    'Home audio',
    'Circular grille|Touch surface|Light feedback',
    'The grille wraps around the body so the speaker can sit in the middle of a room. | The recessed top puts playback controls within easy reach. | A ring of light shows where to tap in low light.',
    'A place to listen',
    'Leave space around the grille and keep the touch surface clear.',
  ],
  lamp: [
    'Task lighting',
    'Tilted shade|Curved arm|Weighted base',
    'A deep metal shade keeps the bright bulb out of your direct line of sight. | The stem carries the light over a notebook without crowding the page. | A low circular foot sits flat against the desk.',
    'After hours',
    'Place the lamp opposite your writing hand to keep shadows off the page.',
  ],
  bottle: [
    'Trail collection',
    'Carry loop|Steel body|Grip band',
    'A raised loop leaves room for a finger when your hands are full. | An insulated steel body helps keep a cold drink cool on the move. | A contrasting band marks the grip just above the base.',
    'Choose your finish',
    'Choose a finish that stands out against the rest of your trail gear.',
  ],
  lipstick: [
    'Soft matte',
    'Sculpted tip|Metal collar|Protective cap',
    'Trace the lip line with the narrow edge, then turn to fill with the broad face. | The polished collar frames the matte pigment. | Slide the cap back over the tube before slipping it into your bag.',
    'The shade edit',
    'Ask for the current shade list or a closer look at the finish.',
  ],
};
const notes = {
  can: 'A fragrant lift from the zest comes through first. | Lemon juice brings a sharp, clean middle to each sip. | A pinch of salt rounds out the tart finish.',
  camera:
    'One fixed field of view keeps the camera compact. | Turn the ribbed ring to set the focus distance by hand. | A rigid outer shell protects the controls between shoots.',
  bottle:
    'A fresh green opening recalls leaves after a shower. | Cedar adds a dry warmth as the brighter notes settle. | A soft trail of smoke lingers close to the skin.',
  keys: 'Two shorter bars put a second command under your thumbs. | Replace individual switches without soldering the board. | Hold a layer key to bring navigation under the home row.',
  vinyl:
    'Platform announcements echo beneath a glass roof. | Passing tires trace the length of a concrete tunnel. | A closing door leaves only the hum of a quiet street.',
  speaker:
    'The textured outer grille wraps around the curved body. | Separate two speakers across a room for left and right channels. | Recharge with the same compact connector used by many everyday devices.',
  book: 'Twelve studio visits pair interviews with full-page print samples. | A flexible spine lets each spread rest flat on the table. | Two inks overlap to produce a third tone on the page.',
  lamp: 'A broad curved diffuser softens the outline of the bulb. | A touch at the base changes the light level without a visible switch. | Warm light pools across the desk beneath the shade.',
  watchface:
    'Mark the end of a lap without stopping the full session. | Contrast bands separate effort and recovery periods. | Large numerals put the current split at the center of the dial.',
  cup: 'A satin finish catches soft highlights along the rim. | A generous loop leaves room for a comfortable grip. | The broad bowl holds a long morning coffee with space for milk.',
};
const select = (key, label, value, choices) => ({
  type: 'select',
  key,
  label,
  value,
  options: choices.map((x) => [x, x]),
});
const range = (key, label, value, min, max, step = 0.05) => ({
  type: 'range',
  key,
  label,
  value,
  min,
  max,
  step,
});
const color = (key, label, value) => ({ type: 'color', key, label, value });
export function launchPage(t) {
  const { id, artwork } = t;

  const {
    colors: [background, ink, signal, primary, trim],
    font,
    composition,
    nav,
    button,
  } = directions[id];
  const [badge, items, details, title, story] = releases[id] || [];
  const legacy = t.controls.filter((c) =>
    ['shell', 'roughness', 'lid', 'lift', 'rings', 'horizon', 'sand', 'liquid', 'cap', 'duneHeight'].includes(
      c.key,
    ),
  );
  return {
    ...t,
    category: 'Product launch',
    layout: 'launch',
    text: {
      ...t.text,
      nav,
      ...(['edition-can', 'can'].includes(id)
        ? {
            flavour: id === 'can' ? 'BERRY POP' : 'LEMON + YUZU',
            volume: id === 'can' ? 'SPARKLING • 330 ML' : 'SEA SALT / 330 ML',
          }
        : {}),
      badge: badge || t.text.badge,
      items: items || t.text.items,
      notes: details || notes[artwork],
      title: title || t.text.title,
      story: story || t.text.story,
      contact: 'Get in touch',
      email: 'hello@example.com',
      button,
    },
    controls: [
      color('background', 'Backdrop', background),
      color('ink', 'Typography', ink),
      color('signal', 'Emphasis', signal),
      select('font', 'Typeface', font, [
        ...new Set(Object.values(directions).map((d) => d.font)),
        'sans',
        'serif',
        'display',
        'mono',
      ]),
      range('size', 'Headline size', 1, 0.65, 1.3),
      select('composition', 'Opening position', composition, ['split', 'reverse']),
      range(
        'radius',
        'Button radius',
        ['jetbrains-mono', 'barlow-condensed', 'bebas-neue', 'dm-serif-display', 'unbounded'].includes(font)
          ? 3
          : 40,
        0,
        40,
        1,
      ),
      ...(legacy.length ? [] : [color('primary', 'Product color', primary)]),
      color('accent', 'Trim', trim),
      ...legacy,
      range('zoom', 'Object scale', 1, 0.65, 1.3),
      select(
        'storyMode',
        'Product story',
        ['index', 'dock'].includes(directions[id].layout)
          ? 'Specifications'
          : ['mast', 'arch', 'folio'].includes(directions[id].layout)
            ? 'Explorer'
            : 'Guided',
        ['Guided', 'Explorer', 'Specifications'],
      ),
      range('yaw', 'Front angle', 0, -180, 180, 1),
      range('widthScale', 'Product width', 1, 0.5, 1.6),
      range('heightScale', 'Product height', 1, 0.5, 1.6),
      range('depthScale', 'Product depth', 1, 0.5, 1.6),
      range('tilt', 'Roll angle', 0, -35, 35, 1),
      range('travel', 'Scroll per view', 0.97, 0.55, 1.7),
      range('speed', 'Rotation amount', 1, 0, 1.6, 0.1),
    ],
  };
}
