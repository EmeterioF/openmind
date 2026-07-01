// Timeline — renders horizontal bar chart from data-timeline attribute

function initTimelines() {
  document.querySelectorAll('[data-timeline]:not([data-timeline-init])').forEach(container => {
    container.dataset.timelineInit = '';
    container.classList.add('timeline');

    let items;
    try {
      items = JSON.parse(container.dataset.timeline || '[]');
    } catch (e) {
      console.error('Timeline: invalid JSON', e);
      return;
    }

    items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'timeline-row';

      const label = document.createElement('div');
      label.className = 'timeline-label';
      label.textContent = item.label || '';

      const barContainer = document.createElement('div');
      barContainer.className = 'timeline-bar-container';

      const bar = document.createElement('div');
      bar.className = 'timeline-bar';
      bar.dataset.status = item.status || 'pending';
      bar.style.left = `${item.start || 0}%`;
      bar.style.width = `${(item.end || 0) - (item.start || 0)}%`;

      barContainer.appendChild(bar);

      const status = document.createElement('div');
      status.className = 'timeline-status';
      status.dataset.status = item.status || 'pending';
      status.textContent = item.status || 'pending';

      row.appendChild(label);
      row.appendChild(barContainer);
      row.appendChild(status);
      container.appendChild(row);
    });
  });
}
