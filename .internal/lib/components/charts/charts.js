// Chart.js wrapper — auto-creates charts from data-chart attributes

function initCharts() {
  document.querySelectorAll('[data-chart]:not([data-chart-init])').forEach(canvas => {
    canvas.dataset.chartInit = '';

    // Graceful degradation: show fallback if Chart.js not loaded
    if (typeof Chart === 'undefined') {
      const fallback = document.createElement('div');
      fallback.className = 'chart-fallback';

      try {
        const chartData = JSON.parse(canvas.dataset.chartData || '{}');
        const labels = chartData.labels || [];
        const values = (chartData.datasets && chartData.datasets[0] && chartData.datasets[0].data) || [];

        let html = '<strong>Chart data:</strong><br>';
        labels.forEach((label, i) => {
          html += `${label}: ${values[i] ?? '-'}<br>`;
        });
        fallback.innerHTML = html;
      } catch (e) {
        fallback.textContent = 'Chart.js not loaded — chart data unavailable';
      }

      canvas.replaceWith(fallback);
      return;
    }

    const type = canvas.dataset.chart;
    let chartData;
    try {
      chartData = JSON.parse(canvas.dataset.chartData || '{}');
    } catch (e) {
      console.error('Chart: invalid JSON in data-chart-data', e);
      return;
    }

    // Apply dark mode theme colors
    const textColor = getComputedStyle(document.documentElement).getPropertyValue('--foreground').trim() || '#e5e5e5';
    const borderColor = getComputedStyle(document.documentElement).getPropertyValue('--border').trim() || '#333';

    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: textColor }
        }
      }
    };

    // Add axis styling for bar/line charts
    if (type === 'bar' || type === 'line') {
      options.scales = {
        x: {
          ticks: { color: textColor },
          grid: { color: borderColor }
        },
        y: {
          ticks: { color: textColor },
          grid: { color: borderColor }
        }
      };
    }

    new Chart(canvas, {
      type: type,
      data: chartData,
      options: options
    });
  });
}
