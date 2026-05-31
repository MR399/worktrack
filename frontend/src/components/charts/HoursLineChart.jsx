import { useEffect, useRef } from 'react';
import { Spinner, ButtonGroup, Button } from 'react-bootstrap';
import {
  Chart as ChartJS,
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale, LinearScale, PointElement, LineElement,
  Title, Tooltip, Legend, Filler
);

const GRANULARITIES = [
  { key: 'day',   label: 'Day' },
  { key: 'week',  label: 'Week' },
  { key: 'month', label: 'Month' },
];

/**
 * Line chart with area fill showing hours over time.
 * Props:
 *  - data               Array<{ period: string, hours: number }>
 *  - loading            boolean
 *  - granularity        'day' | 'week' | 'month'
 *  - onGranularityChange (granularity: string) => void
 */
const HoursLineChart = ({
  data = [],
  loading = false,
  granularity = 'day',
  onGranularityChange,
}) => {
  const chartRef = useRef(null);

  useEffect(() => {
    return () => {
      if (chartRef.current) chartRef.current.destroy();
    };
  }, []);

  const chartData = {
    labels: data.map((d) => d.period),
    datasets: [{
      label: 'Hours',
      data: data.map((d) => d.hours),
      borderColor: '#005EB8',
      backgroundColor: '#005EB820',
      fill: true,
      tension: 0.35,
      pointRadius: data.length > 60 ? 0 : 3,
      pointHoverRadius: 5,
      borderWidth: 2,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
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
          font: { size: 10 },
          maxTicksLimit: 12,
          maxRotation: 30,
        },
      },
    },
  };

  return (
    <div>
      {/* Granularity toggle */}
      <div className="d-flex justify-content-end mb-2">
        <ButtonGroup size="sm">
          {GRANULARITIES.map((g) => (
            <Button
              key={g.key}
              variant={granularity === g.key ? 'primary' : 'outline-secondary'}
              onClick={() => onGranularityChange?.(g.key)}
              style={{ fontSize: '0.75rem' }}
            >
              {g.label}
            </Button>
          ))}
        </ButtonGroup>
      </div>

      {loading ? (
        <div className="d-flex align-items-center justify-content-center" style={{ height: 240 }}>
          <Spinner animation="border" variant="primary" />
        </div>
      ) : !data.length ? (
        <div className="d-flex flex-column align-items-center justify-content-center text-muted"
          style={{ height: 240 }}>
          <span style={{ fontSize: 36 }}>📈</span>
          <small className="mt-2">No data available</small>
        </div>
      ) : (
        <div style={{ position: 'relative', height: 240 }}>
          <Line ref={chartRef} data={chartData} options={options} />
        </div>
      )}
    </div>
  );
};

export default HoursLineChart;
