// Enum changer — select dropdown from data-options JSON array

function initEnumChanger(el) {
  const path = el.dataset.path;
  const optionsStr = el.dataset.options;
  if (!path || !optionsStr) return;

  let options;
  try {
    options = JSON.parse(optionsStr);
  } catch (e) {
    console.error('Enum changer: invalid JSON in data-options', e);
    return;
  }

  const currentVal = getNested(window.DATA, path) || '';

  const select = document.createElement('select');
  select.className = 'input changer-enum';
  select.dataset.path = path;

  options.forEach(opt => {
    const option = document.createElement('option');
    option.value = opt;
    option.textContent = opt;
    if (opt === currentVal) option.selected = true;
    select.appendChild(option);
  });

  select.addEventListener('change', () => {
    setNested(window.DATA, path, select.value);
    AutoSave.markDirty();
    AutoSave.scheduleSave();
  });

  el.replaceWith(select);
}
