const demos = {
  can: ['Pull the tab', 'Close the tab'],
  'edition-can': ['Open the can', 'Reset the tab'],
  'edition-keys': ['Lift keycaps', 'Seat keycaps'],
  'edition-camera': ['Extend lens', 'Retract lens'],
  'edition-bottle': ['Lift the cap', 'Replace cap'],
  smartwatch: ['Night dial', 'Day dial'],
  smartspeaker: ['Pulse grille', 'Stop pulse'],
};
export default function ProductDemo({ id, active, toggle }) {
  const labels = demos[id];
  if (!labels) return null;
  return (
    <button className="product-demo" aria-pressed={active} onClick={toggle}>
      <span aria-hidden="true">{active ? '−' : '+'}</span>
      {labels[Number(active)]}
    </button>
  );
}
