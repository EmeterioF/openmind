// Ref changer — select dropdown populated from _relationships.json

function initRefChanger(el) {
  const path = el.dataset.path;
  const refType = el.dataset.refType;
  if (!path || !refType) return;

  const currentVal = getNested(window.DATA, path) || '';

  // Show loading state
  const loading = document.createElement('span');
  loading.className = 'changer-ref-loading';
  loading.textContent = 'Loading...';
  el.replaceWith(loading);

  fetch('/_relationships.json')
    .then(r => {
      if (!r.ok) throw new Error('not found');
      return r.json();
    })
    .then(rels => {
      const ids = (rels.by_type && rels.by_type[refType]) || [];

      if (ids.length === 0) {
        const select = document.createElement('select');
        select.className = 'input changer-ref';
        select.dataset.path = path;

        const placeholder = document.createElement('option');
        placeholder.value = '';
        placeholder.textContent = `No items of type '${refType}' found`;
        placeholder.disabled = true;
        select.appendChild(placeholder);

        loading.replaceWith(select);
        return;
      }

      const select = document.createElement('select');
      select.className = 'input changer-ref';
      select.dataset.path = path;

      // Empty option
      const empty = document.createElement('option');
      empty.value = '';
      empty.textContent = '-- Select --';
      select.appendChild(empty);

      ids.forEach(id => {
        const option = document.createElement('option');
        option.value = id;
        option.textContent = id;
        if (id === currentVal) option.selected = true;
        select.appendChild(option);
      });

      select.addEventListener('change', () => {
        setNested(window.DATA, path, select.value);
        AutoSave.markDirty();
        AutoSave.scheduleSave();
      });

      loading.replaceWith(select);
    })
    .catch(e => {
      // Fallback to free-text input
      const input = document.createElement('input');
      input.className = 'input';
      input.type = 'text';
      input.dataset.path = path;
      input.value = currentVal;
      input.placeholder = 'Run `openmind.py index` first';

      const error = document.createElement('p');
      error.className = 'changer-ref-error';
      error.textContent = 'Could not load relationships file';

      const wrapper = document.createElement('div');
      wrapper.appendChild(error);
      wrapper.appendChild(input);
      loading.replaceWith(wrapper);

      input.addEventListener('input', () => {
        setNested(window.DATA, path, input.value);
        AutoSave.markDirty();
        AutoSave.scheduleSave();
      });
    });
}
