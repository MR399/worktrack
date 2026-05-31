import { useEffect, useRef } from 'react';
import { Spinner } from 'react-bootstrap';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);

const COLORS = [
  '#005EB8', '#198754', '#fd7e14', '#6f42c1',
  '#d63384', '#0dcaf0', '#ffc107', '#20c997',
];

/**
 * Horizontal bar chart showing approved hours per project/category.
 * Props:
 *  - data    Array<{ label: string, hours: number }>
 *  - loading boolean
 *  - title   string
 */
const HoursBarChart = ({ data = [], loading = false, title = 'Hours by Project' }) => {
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
        <span style={{ fontSize: 36 }}>📊</span>
        <small className="mt-2">No data available</small>
      </div>
    );
  }

  const chartData = {
    labels: data.map((d) => d.label),
    datasets: [{
      label: 'Approved Hours',
      data: data.map((d) => d.hours),
      backgroundColor: data.map((_, i) => COLORS[i % COLORS.length] + 'cc'),
      borderColor: data.map((_, i) => COLORS[i % COLORS.length]),
      borderWidth: 1,
      borderRadius: 4,
      maxBarThickness: 60,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      title: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx) => ` ${ctx.parsed.y.toFixed(1)} hrs`,
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: { color: '#e9ecef' },
        ticks: { font: { size: 11 } },
      },
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 11 },
          maxRotation: 30,
          callback: function (val, idx) {
            const label = this.getLabelForValue(idx);
            return label.length > 14 ? label.slice(0, 14) + '…' : label;
          },
        },
      },
    },
  };

  return (
    <div style={{ position: 'relative', height: 260 }}>
      <Bar ref={chartRef} data={chartData} options={options} />
    </div>
  );
};

export default HoursBarChart;
