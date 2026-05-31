import { useEffect, useRef } from 'react';
import { Spinner } from 'react-bootstrap';
import {
  Chart as ChartJS,
  ArcElement, Tooltip, Legend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = [
  '#005EB8', '#198754', '#fd7e14', '#6f42c1',
  '#d63384', '#0dcaf0', '#ffc107', '#20c997',
  '#0d6efd', '#6c757d',
];

/**
 * Doughnut chart showing hours distribution by employee.
 * Props:
 *  - data    Array<{ label: string, hours: number }>
 *  - loading boolean
 */
const EmployeePieChart = ({ data = [], loading = false }) => {
  const chartRef = useRef(null);

  useEffect(() => {
    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, []);

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center" style={{ height: 260 }}>
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="d-flex flex-column align-items-center justify-content-center text-muted"
        style={{ height: 260 }}>
        <span style={{ fontSize: 36 }}>🥧</span>
        <small className="mt-2">No data available</small>
      </div>
    );
  }

  const chartData = {
    labels: data.map((d) => d.label),
    datasets: [{
      data: data.map((d) => d.hours),
      backgroundColor: data.map((_, i) => PALETTE[i % PALETTE.length] + 'dd'),
      borderColor: '#fff',
      borderWidth: 2,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    plugins: {
      legend: {
        position: 'right',
        labels: {
          font: { size: 11 },
          boxWidth: 12,
          padding: 10,
          generateLabels: (chart) => {
            const ds = chart.data.datasets[0];
            return chart.data.labels.map((label, i) => ({
              text: `${label} (${(ds.data[i] || 0).toFixed(1)}h)`,
              fillStyle: ds.backgroundColor[i],
              hidden: false,
              index: i,
            }));
          },
        },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.parsed.toFixed(1)} hrs`,
        },
      },
    },
  };

  return (
    <div style={{ position: 'relative', height: 260 }}>
      <Doughnut ref={chartRef} data={chartData} options={options} />
    </div>
  );
};

export default EmployeePieChart;
