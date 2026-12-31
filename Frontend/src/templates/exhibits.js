// Palette, series label, headline, introduction, chapter titles and descriptions.
const stories = {
  watch: [
    '#101e1c #f5e9d0 #dcb075',
    'Calibre 08   /   Automatic',
    'A second, unfolded.',
    'Follow the motion from the bracelet to the hands of a mechanical wristwatch.',
    'Dial,Movement,Bracelet',
    'Raised hour marks cast fine shadows across the dial. The long seconds hand reaches the outer track.|A train of interlocking wheels meters the release of energy and turns the hands at different speeds.|Short links curve away from the case so the bracelet follows the shape of the wrist.',
  ],
  lens: [
    '#101114 #faf8ef #ff6240',
    'Optical study   /   35 mm',
    'Prime 35',
    'Trace the path of light through a compact cinema lens, one element at a time.',
    'Glass,Focus,Iris',
    'The front element gathers the scene and bends incoming rays toward the optical axis.|A knurled collar gives fingertips a steady grip for a slow pull between subjects.|Overlapping blades change the opening that admits light and shape the blur beyond the subject.',
  ],
  headphones: [
    '#e4dffa #29223e #8150dd',
    'Studio listening   /   H2',
    'Closer to sound.',
    'An open look at the ear cup, from the soft seal against your skin to the driver inside.',
    'Cushion,Driver,Cup',
    'A soft ring spreads the pressure around the ear and helps seal out nearby sound.|A moving coil responds to the signal and sets the diaphragm in motion.|The rear cup holds the driver in place and gives displaced air room to move.',
  ],
  phone: [
    '#cbe9f7 #092b42 #177bb3',
    'Pocket series   •   05',
    'Pocket space',
    'See how the screen, power cell and cameras share a single slim frame.',
    'Display,Power,Camera',
    'A continuous sheet of glass shields the display while keeping the image close to your fingertips.|The battery occupies the broadest part of the chassis. The control board fits along its edge.|Separate lens assemblies sit behind the back plate so each can focus independently.',
  ],
  speaker: [
    '#321618 #ffdfbc #ff744d',
    'Bass cabinet   /   B–12',
    'Low end.',
    'A cutaway of the circular driver that turns an electrical signal into moving air.',
    'Cone,Coil,Magnet',
    'A flexible surround lets the cone travel forward and back without drifting sideways.|Current through the coil creates a changing magnetic field that moves the cone.|A fixed magnet surrounds the moving coil with a narrow working gap.',
  ],
  pen: [
    '#f5ead8 #382419 #aa612b',
    'Writing instruments   /   No. 6',
    'A line by hand',
    'From the reservoir to the tip, follow the small decisions behind a fountain pen.',
    'Nib,Feed,Barrel',
    'The split at the tip draws ink toward the page. Its shape changes the character of a stroke.|Fine channels under the nib carry ink forward while air travels back to the reservoir.|A tapered barrel balances the pen behind the grip. A narrow band marks the join.',
  ],
  keyswitch: [
    '#f6c4dd #321235 #cb125d',
    'Switch lab    /    K1',
    'Click!',
    'Slow down a single keystroke and see what happens beneath the cap.',
    'Cap,Spring,Contacts',
    'The cap seats on a cross-shaped stem that guides the key through its travel.|A coiled spring compresses under your finger and returns the stem when you let go.|Metal contacts close the circuit so the keyboard can register a press.',
  ],
  grinder: [
    '#372417 #ffebc9 #e7af71',
    'Manual mill   •   01',
    'First grind',
    'Take a hand mill apart from the crank down to the last grounds in the catch cup.',
    'Handle,Burrs,Cup',
    'The offset handle gives your hand leverage as the shaft turns below the lid.|A tapered inner burr turns against a fixed outer ring. The gap sets the size of the grounds.|The removable cup sits directly beneath the burrs for a short path to the brewer.',
  ],
  bulb: [
    '#131333 #fff2d8 #ffbe57',
    'Lighting objects   /   L03',
    'Soft hours',
    'Follow the light from a ring of diodes to a soft glow across the room.',
    'Diffuser,Diodes,Base',
    'The curved diffuser scatters points of light into a broader surface.|Small emitters share a circular board that spreads light around the center.|The metal thread carries power to the driver inside the housing.',
  ],
  wheel: [
    '#ced135 #121810 #af321a',
    'Track division   //   R10',
    'Turn in.',
    'A wheel assembly in motion, from the outer contact patch to the brake behind the spokes.',
    'Tire,Spokes,Brake',
    'A curved sidewall connects the tread to the rim and flexes when the road surface changes.|Ten spokes transfer loads between the hub and the outer rim while leaving space for airflow.|The caliper squeezes the rotor as it turns. Openings in the disc let heat escape.',
  ],
  drone: [
    '#d4e4df #092d2b #16776d',
    'Aerial systems   /   D4',
    'Open air',
    'Explore the four corners of a compact camera drone and the lens suspended below.',
    'Rotors,Flight board,Camera',
    'Four motors turn opposing pairs of propellers. Small changes in speed steer the airframe.|The board gathers readings from the motion sensors and adjusts each motor in flight.|The camera hangs below the main body to keep the arms outside the frame.',
  ],
  arc: [
    '#170c25 #fff2ea #f97653',
    'Reel studio   /   Short films',
    'Cut for motion.',
    'We turn a day on set into a series of vertical films, from the opening frame to the final loop.',
    'Direction,Production,Edit',
    'We sketch the first three frames and test the hook with a sound-off storyboard.|We shoot connected moments in portrait and landscape so the same story works in both formats.|We cut each film to its own rhythm, then deliver captioned and clean versions.',
  ],
  fan: [
    '#fff1d7 #48241e #e85939',
    'A pocket archive   /   Vol. 1',
    'Days we kept',
    'A collection of small illustrated travel albums. Pull the deck sideways to shuffle the places.',
    'Coast,Hills,City',
    'A week of salt on the windows and long walks home from the pier.|The road narrows after the pass. We stopped to draw the last light on the ridge.|A notebook of station clocks, market awnings and unfamiliar street signs.',
  ],
  columns: [
    '#1b3527 #f8efd8 #d0e479',
    'Independent design practice',
    'Mosaic Press',
    'A small print studio making visual identities, exhibition posters and books for cultural spaces.',
    'Identity,Posters,Books',
    'A flexible wordmark and color system for a neighborhood arts venue.|A season of screen prints built around a single shifting geometric form.|A stitched collection of artist interviews with full-bleed foldouts.',
  ],
  orbit: [
    '#3930ac #fff8ee #ffe87d',
    'Creative collective',
    'In good company.',
    'A circle of illustrators, animators and art directors. Spin the portraits to meet the studio.',
    'Illustration,Motion,Direction',
    'Our illustrators turn pencil studies into a family of characters for editorial and packaging work.|We give a drawing a walk, a gesture and a loop that feels natural on a small screen.|We bring the artists together around a palette, a story and a production schedule.',
  ],
  wall: [
    '#101010 #f7f4ef #ff522d',
    'Postproduction   /   Selects',
    'Final cut',
    'An independent edit suite for title sequences, music films and short documentaries.',
    'Titles,Music films,Documentary',
    'Animated opening credits drawn from the shapes and textures of the film itself.|Performance footage cut against still frames and projected color.|An interview-led short built from field recordings, old photographs and a return to the coast.',
  ],
};

export function upgradeExhibit(t) {
  const [palette, badge, headline, body, nav, notes] = stories[t.id];
  const [background, ink, accent] = palette.split(' ');
  const creator = t.layout === 'media';
  // Old local sessions include even the untouched defaults.
  t.previous = {
    ...t.text,
    textColor: t.ink || '#ffffff',
    ...Object.fromEntries(t.controls.map((c) => [c.key, c.value])),
  };
  t.ink = ink;
  t.category = creator ? 'Creator' : 'Exploded view';
  t.text = {
    brand: t.id === 'columns' ? 'Mosaic' : t.text.brand,
    badge,
    headline,
    body,
    button: creator ? 'View collection' : 'Explore the layers',
    nav,
    notes,
    contact: creator ? 'Start a project' : 'Product enquiries',
    email: 'hello@example.com',
    ...(creator && { media: '' }),
  };
  for (const c of t.controls) {
    if (c.key === 'background') c.value = background;
    if (c.key === 'accent') c.value = accent;
    if (c.key === 'posY') c.value = 0;
    if (c.key === 'glow') c.value = 0.035;
    if (c.key === 'explode') c.value = 1;
  }
}
