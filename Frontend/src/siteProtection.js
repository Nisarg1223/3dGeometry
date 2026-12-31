// Casual copying deterrents only. Browsers can reserve shortcuts and expose delivered files.
// Imported by the studio entry point only, never by customer exports.
const editing = target =>
  target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea, select'));

function contextMenu(event) {
  if (!editing(event.target)) event.preventDefault();
}

function dragMedia(event) {
  if (event.target instanceof Element && event.target.closest('img, video, canvas, svg, .shot'))
    event.preventDefault();
}

function shortcut(event) {
  if (event.isComposing || event.getModifierState('AltGraph')) return;
  const key = event.key.toLowerCase();
  const inspect = (event.ctrlKey && event.shiftKey) || (event.metaKey && event.altKey);
  const sourceOrSave = (event.ctrlKey || event.metaKey) && ['u', 's'].includes(key);
  if (key === 'f12' || (inspect && ['i', 'j', 'c'].includes(key)) ||
      (sourceOrSave && !editing(event.target))) event.preventDefault();
}

const guards = { contextmenu: contextMenu, dragstart: dragMedia, keydown: shortcut };
for (const [name, guard] of Object.entries(guards)) document.addEventListener(name, guard, true);
if (import.meta.hot) import.meta.hot.dispose(() => {
  for (const [name, guard] of Object.entries(guards)) document.removeEventListener(name, guard, true);
});
