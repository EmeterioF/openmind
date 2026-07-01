// Number changer — input with +/- stepper buttons

function initNumberChanger(el) {
  const path = el.dataset.path;
  if (!path) return;

  const min = parseFloat(el.dataset.min) ?? -Infinity;
  const max = parseFloat(el.dataset.max) ?? Infinity;
  const step = parseFloat(el.dataset.step) || 1;
  const currentVal = parseFloat(getNested(window.DATA, path)) || 0;

  const wrapper = document.createElement('div');
  wrapper.className = 'changer-number';

  const minusBtn = document.createElement('button');
  minusBtn.className = 'changer-number-btn';
  minusBtn.type = 'button';
  minusBtn.textContent = '-';

  const input = document.createElement('input');
  input.className = 'changer-number-input';
  input.type = 'number';
  input.value = currentVal;
  input.dataset.path = path;
  input.min = min;
  input.max = max;
  input.step = step;

  const plusBtn = document.createElement('button');
  plusBtn.className = 'changer-number-btn';
  plusBtn.type = 'button';
  plusBtn.textContent = '+';

  function update(val) {
    val = Math.min(max, Math.max(min, val));
    input.value = val;
    setNested(window.DATA, path, val);
    AutoSave.markDirty();
    AutoSave.scheduleSave();
  }

  minusBtn.addEventListener('click', () => {
    update(parseFloat(input.value) - step);
  });

  plusBtn.addEventListener('click', () => {
    update(parseFloat(input.value) + step);
  });

  input.addEventListener('change', () => {
    update(parseFloat(input.value) || 0);
  });

  wrapper.appendChild(minusBtn);
  wrapper.appendChild(input);
  wrapper.appendChild(plusBtn);
  el.replaceWith(wrapper);
}
