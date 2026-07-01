/* shared.js — Auto-save, context, toast, tabs, data binding */

// ===== Toast Notifications =====
const Toast = {
  container: null,

  init() {
    if (this.container) return;
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },

  show(msg, type = 'info', duration = 2500) {
    this.init();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = msg;
    this.container.appendChild(toast);
    setTimeout(() => {
      toast.classList.add('exit');
      setTimeout(() => toast.remove(), 200);
    }, duration);
  },

  ok(msg) { this.show(msg, 'ok'); },
  err(msg) { this.show(msg, 'err', 4000); },
  info(msg) { this.show(msg, 'info'); }
};

// ===== Debounce =====
function debounce(fn, ms = 500) {
  let timer;
  return function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), ms);
  };
}

// ===== Data Binding =====
function getNested(obj, path) {
  return path.split('.').reduce((o, k) => o && o[k], obj);
}

function setNested(obj, path, value) {
  const keys = path.split('.');
  const last = keys.pop();
  const target = keys.reduce((o, k) => o[k], obj);
  if (target && last !== undefined) {
    target[last] = value;
  }
}

// ===== Auto-Save =====
const AutoSave = {
  dataPath: null,
  getData: null,
  dirty: false,

  init(dataPath, getDataFn) {
    this.dataPath = dataPath;
    this.getData = getDataFn;

    // Bind input events
    document.addEventListener('input', (e) => {
      if (e.target.classList.contains('editable-input')) {
        this.markDirty();
        this.scheduleSave();
      }
    });

    // Warn before leaving with unsaved changes
    window.addEventListener('beforeunload', (e) => {
      if (this.dirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    });
  },

  markDirty() {
    this.dirty = true;
  },

  scheduleSave: debounce(function () {
    AutoSave.save();
  }, 500),

  save() {
    const data = this.getData ? this.getData() : window.DATA;
    if (!data || !this.dataPath) {
      console.error('AutoSave: No data or path');
      return;
    }

    // Collect all edits from DOM
    this.collectEdits(data);

    fetch(`/api/save${this.dataPath}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data, null, 2)
    })
    .then(r => r.json())
    .then(() => {
      this.dirty = false;
      Toast.ok('Saved');
      // Update context if any tab is active
      if (typeof Context !== 'undefined' && typeof Context.isActive === 'function') {
        const tab = Context._currentTab();
        if (tab && Context.isActive(tab)) {
          Context.update(tab);
        }
      }
    })
    .catch(e => {
      console.error('AutoSave failed:', e);
      Toast.err('Save failed: ' + e.message);
    });
  },

  collectEdits(data) {
    document.querySelectorAll('[data-path]').forEach(el => {
      const path = el.dataset.path;
      if (!path) return;

      const field = el.dataset.field;
      let val = el.value !== undefined ? el.value : el.textContent;

      if (field === 'number') val = parseFloat(val) || 0;
      if (field === 'bool') val = val === 'true';

      setNested(data, path, val);
    });
  }
};

// ===== Context (per-tab additive model) =====
const Context = {
  source: null,
  activeTabs: [],

  init(source) {
    this.source = source;
    this.activeTabs = [];

    // Check if ANY tab for this source is already active
    fetch('/api/context')
      .then(r => r.json())
      .then(data => {
        const contexts = data.contexts || [];
        const existing = contexts.find(c => c.source === this.source);
        if (existing && existing.tabs) {
          this.activeTabs = existing.tabs.map(t => t.name);
        }
        this.updateButton();
      })
      .catch(() => {});
  },

  _currentTab() {
    const hash = window.location.hash.slice(1);
    return hash || 'root';
  },

  isActive(tabName) {
    return this.activeTabs.includes(tabName);
  },

  toggle(tabName) {
    if (this.isActive(tabName)) {
      this.remove(tabName);
      Toast.info(`Context OFF: ${this.source} / ${tabName}`);
    } else {
      this.update(tabName);
      Toast.ok(`Context ON: ${this.source} / ${tabName}`);
    }

    // Notify parent frame if embedded
    if (window.parent !== window) {
      window.parent.postMessage({
        type: 'context-changed',
        source: this.source,
        tab: tabName
      }, '*');
    }
  },

  updateButton() {
    const btn = document.getElementById('context-btn');
    const active = this.activeTabs.length > 0;
    if (btn) {
      btn.classList.toggle('active', active);
      btn.textContent = active ? 'Context ON' : 'Context';
    }
    // Update tab indicators
    updateTabIndicators();
  },

  update(tabName) {
    if (!this.isActive(tabName)) {
      this.activeTabs.push(tabName);
    }

    const data = window.DATA;
    if (!data) return;

    const sectionData = this.getActiveSectionData(data, tabName);

    const tabEntry = {
      name: tabName,
      lastUpdated: new Date().toISOString(),
      data: sectionData
    };

    fetch('/api/context')
      .then(r => r.json())
      .then(ctx => {
        const contexts = ctx.contexts || [];
        let sourceEntry = contexts.find(c => c.source === this.source);

        if (!sourceEntry) {
          sourceEntry = { source: this.source, tabs: [] };
          contexts.push(sourceEntry);
        }

        if (!sourceEntry.tabs) sourceEntry.tabs = [];

        const tabIdx = sourceEntry.tabs.findIndex(t => t.name === tabName);
        if (tabIdx >= 0) {
          sourceEntry.tabs[tabIdx] = tabEntry;
        } else {
          sourceEntry.tabs.push(tabEntry);
        }

        return fetch('/api/context', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contexts }, null, 2)
        });
      })
      .then(() => this.updateButton())
      .catch(e => console.error('Context update failed:', e));
  },

  getActiveSectionData(data, tabName) {
    if (typeof window.getContextSectionData === 'function') {
      return window.getContextSectionData(data, tabName);
    }
    return data;
  },

  remove(tabName) {
    this.activeTabs = this.activeTabs.filter(t => t !== tabName);

    fetch('/api/context')
      .then(r => r.json())
      .then(ctx => {
        const contexts = ctx.contexts || [];
        const sourceEntry = contexts.find(c => c.source === this.source);

        if (sourceEntry && sourceEntry.tabs) {
          sourceEntry.tabs = sourceEntry.tabs.filter(t => t.name !== tabName);
          if (sourceEntry.tabs.length === 0) {
            const idx = contexts.indexOf(sourceEntry);
            contexts.splice(idx, 1);
          }
        }

        return fetch('/api/context', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contexts }, null, 2)
        });
      })
      .then(() => this.updateButton())
      .catch(e => console.error('Context remove failed:', e));
  },

  reset() {
    this.activeTabs = [];
    this.updateButton();
  }
};

// Listen for context messages from parent
window.addEventListener('message', (e) => {
  if (typeof Context === 'undefined') return;
  if (e.data && e.data.type === 'context-cleared') {
    Context.reset();
  }
  if (e.data && e.data.type === 'context-tab-removed') {
    Context.activeTabs = Context.activeTabs.filter(t => t !== e.data.tab);
    Context.updateButton();
    updateTabIndicators();
  }
  if (e.data && e.data.type === 'context-source-removed') {
    Context.reset();
  }
});

// ===== Tab Switching =====
function showTab(id) {
  // Update tab triggers
  document.querySelectorAll('[role="tab"]').forEach(t => {
    t.setAttribute('aria-selected', 'false');
    t.setAttribute('tabindex', '-1');
  });
  const activeTab = document.querySelector(`[role="tab"][aria-controls="panel-${id}"]`);
  if (activeTab) {
    activeTab.setAttribute('aria-selected', 'true');
    activeTab.setAttribute('tabindex', '0');
  }

  // Update panels
  document.querySelectorAll('.panel').forEach(p => {
    p.classList.remove('active');
    p.hidden = true;
  });
  const panel = document.getElementById(`panel-${id}`);
  if (panel) {
    panel.classList.add('active');
    panel.hidden = false;
  }

  // Update URL hash
  if (history.replaceState) {
    history.replaceState(null, null, `#${id}`);
  }

  // Update context button state for this tab
  updateContextButtonState(id);
}

// ===== Context Tab Indicators =====
function updateContextButtonState(tabName) {
  const btn = document.getElementById('context-btn');
  if (btn && typeof Context !== 'undefined') {
    const isActive = Context.isActive(tabName);
    btn.classList.toggle('active', isActive);
    btn.textContent = isActive ? 'Context ON' : 'Context';
  }
  updateTabIndicators();
}

function updateTabIndicators() {
  if (typeof Context === 'undefined') return;
  
  document.querySelectorAll('.tab-trigger').forEach(tab => {
    const tabName = tab.dataset.tab;
    if (tabName) {
      const isActive = Context.isActive(tabName);
      tab.classList.toggle('has-context', isActive);
    }
  });
}

function toggleCurrentTabContext() {
  const hash = window.location.hash.slice(1);
  const tabName = hash || 'overview';
  if (typeof Context !== 'undefined') {
    Context.toggle(tabName);
  }
}

// Listen for context-changed messages from parent
window.addEventListener('message', (e) => {
  if (e.data && e.data.type === 'context-changed') {
    updateTabIndicators();
    const hash = window.location.hash.slice(1);
    if (hash) updateContextButtonState(hash);
  }
});

// ===== Init =====
function initDashboard(dataPath, source, getDataFn, defaultTab) {
  console.log('initDashboard:', dataPath, source);

  // Init auto-save
  AutoSave.init(dataPath, getDataFn);

  // Init context
  if (typeof Context !== 'undefined') {
    Context.init(source);
    // Update tab indicators after context loads
    setTimeout(() => updateTabIndicators(), 100);
  }

  // Load data
  fetch(dataPath)
    .then(r => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    })
    .then(data => {
      console.log('Data loaded:', data);
      window.DATA = data;
      if (typeof render === 'function') render(data);

      // Init changers, charts, timelines if available
      if (typeof initChangers === 'function') initChangers();
      if (typeof initCharts === 'function') initCharts();
      if (typeof initTimelines === 'function') initTimelines();

      // Restore tab from URL hash or use default
      const hash = window.location.hash.slice(1);
      const initialTab = hash || defaultTab;
      if (initialTab) {
        showTab(initialTab);
      }

      // Init Lucide icons if available
      if (typeof lucide !== 'undefined') {
        lucide.createIcons();
      }
    })
    .catch(e => {
      console.error('Failed to load data:', e);
      Toast.err('Failed to load: ' + e.message);
      document.body.innerHTML = `
        <div style="padding:40px;text-align:center;color:var(--destructive)">
          <h2>Failed to load data</h2>
          <p style="color:var(--muted-foreground);margin-top:8px">${e.message}</p>
          <p style="color:var(--muted-foreground);margin-top:16px">Start server: <code>python .internal/tools/server.py</code></p>
        </div>
      `;
    });
}

// ===== Changers =====
function initChangers() {
  document.querySelectorAll('[data-changer]').forEach(el => {
    if (el.dataset.changerInit) return;
    el.dataset.changerInit = '';

    const type = el.dataset.changer;
    switch (type) {
      case 'color': initColorChanger(el); break;
      case 'enum': initEnumChanger(el); break;
      case 'ref': initRefChanger(el); break;
      case 'number': initNumberChanger(el); break;
      case 'bool': initBoolChanger(el); break;
    }
  });
}

// ===== Item Management =====
function addItem(section, key, template) {
  const data = window.DATA;
  if (!data) return;

  if (key) {
    if (!data[section]) data[section] = {};
    if (!data[section][key]) data[section][key] = [];
    data[section][key].push(template);
  } else {
    if (!data[section]) data[section] = [];
    data[section].push(template);
  }

  if (typeof render === 'function') render(data);
  AutoSave.markDirty();
  AutoSave.scheduleSave();
}

function removeItem(section, key, idx) {
  const data = window.DATA;
  if (!data) return;

  const item = key ? data[section][key][idx] : data[section][idx];
  const name = item.name || item.id || 'item';
  if (!confirm(`Remove ${name}?`)) return;

  if (key) {
    data[section][key].splice(idx, 1);
  } else {
    data[section].splice(idx, 1);
  }

  if (typeof render === 'function') render(data);
  AutoSave.markDirty();
  AutoSave.scheduleSave();
}
