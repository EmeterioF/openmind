// Color changer — swatch + hex input + native color picker

function initColorChanger(el) {
  const path = el.dataset.path;
  if (!path) return;

  const currentVal = getNested(window.DATA, path) || '#000000';

  // Build DOM
  const wrapper = document.createElement('div');
  wrapper.className = 'changer-color';

  const swatch = document.createElement('div');
  swatch.className = 'changer-color-swatch';
  swatch.style.backgroundColor = currentVal;

  const nativeColor = document.createElement('input');
  nativeColor.type = 'hidden';
  nativeColor.value = currentVal;

  const hexInput = document.createElement('input');
  hexInput.className = 'input changer-color-hex';
  hexInput.type = 'text';
  hexInput.value = currentVal;
  hexInput.dataset.path = path;

  // Click swatch → open native picker
  swatch.addEventListener('click', () => {
    nativeColor.click();
  });

  nativeColor.addEventListener('input', () => {
    hexInput.value = nativeColor.value;
    swatch.style.backgroundColor = nativeColor.value;
    setNested(window.DATA, path, nativeColor.value);
    AutoSave.markDirty();
    AutoSave.scheduleSave();
  });

  hexInput.addEventListener('input', () => {
    const val = hexInput.value;
    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
      swatch.style.backgroundColor = val;
      nativeColor.value = val;
      setNested(window.DATA, path, val);
      AutoSave.markDirty();
      AutoSave.scheduleSave();
    }
  });

  wrapper.appendChild(swatch);
  wrapper.appendChild(hexInput);
  el.replaceWith(wrapper);
}
