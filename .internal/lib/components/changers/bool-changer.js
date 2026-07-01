// Bool changer — CSS toggle switch

function initBoolChanger(el) {
  const path = el.dataset.path;
  if (!path) return;

  const currentVal = !!getNested(window.DATA, path);

  const label = document.createElement('label');
  label.className = 'changer-bool';

  const input = document.createElement('input');
  input.className = 'changer-bool-input';
  input.type = 'checkbox';
  input.checked = currentVal;
  input.dataset.path = path;

  const toggle = document.createElement('span');
  toggle.className = 'changer-bool-toggle';

  input.addEventListener('change', () => {
    setNested(window.DATA, path, input.checked);
    AutoSave.markDirty();
    AutoSave.scheduleSave();
  });

  label.appendChild(input);
  label.appendChild(toggle);
  el.replaceWith(label);
}
