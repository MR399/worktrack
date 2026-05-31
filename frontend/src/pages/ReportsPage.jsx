import { useState, useMemo, useEffect } from 'react';
import { Container, Row, Col, Tab, Tabs, Button, Card, Alert } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import { selectFilters, setFilters, resetFilters } from '../features/reports/reportsSlice';
import {
  useGetReportsByProjectQuery,
  useGetReportsByEmployeeQuery,
  useGetReportsByPeriodQuery,
  useGetCsvExportQuery,
  useGetPdfExportQuery,
} from '../features/reports/reportsApi';
import { addToast } from '../features/ui/uiSlice';
import FilterPanel from '../components/common/FilterPanel';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import HoursLineChart from '../components/charts/HoursLineChart';

const todayIso = () => new Date().toISOString().split('T')[0];

const toApiParams = (filters) => ({
  startDate: filters.startDate,
  endDate:   filters.endDate,
  ...(filters.projectIds?.length  && { projectId:  filters.projectIds[0] }),
  ...(filters.employeeIds?.length && { employeeId: filters.employeeIds[0] }),
});

// ─── Download hook ────────────────────────────────────────────────────────────
const useExportDownload = ({ data, isSuccess, isError, filename, mimeType }) => {
  useEffect(() => {
    if (isSuccess && data) {
      const blob = new Blob([data], { type: mimeType });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  }, [isSuccess, data, filename, mimeType]);
};

// ─── Export button pair ───────────────────────────────────────────────────────
const ExportButtons = ({ params }) => {
  const dispatch = useDispatch();
  const [csvReq, setCsvReq] = useState(false);
  const [pdfReq, setPdfReq] = useState(false);

  const { data: csvData, isSuccess: csvOk, isError: csvErr, isFetching: csvFetching } =
    useGetCsvExportQuery(params, { skip: !csvReq });
  const { data: pdfData, isSuccess: pdfOk, isError: pdfErr, isFetching: pdfFetching } =
    useGetPdfExportQuery(params, { skip: !pdfReq });

  useExportDownload({
    data: csvData, isSuccess: csvOk, isError: csvErr,
    filename: `worktrack-report-${todayIso()}.csv`,
    mimeType: 'text/csv;charset=utf-8',
  });
  useExportDownload({
    data: pdfData, isSuccess: pdfOk, isError: pdfErr,
    filename: `worktrack-report-${todayIso()}.pdf`,
    mimeType: 'application/pdf',
  });

  useEffect(() => { if (csvOk) { setCsvReq(false); dispatch(addToast({ message: 'CSV downloaded', variant: 'success' })); } }, [csvOk]);
  useEffect(() => { if (pdfOk) { setPdfReq(false); dispatch(addToast({ message: 'PDF downloaded', variant: 'success' })); } }, [pdfOk]);
  useEffect(() => { if (csvErr) { dispatch(addToast({ message: 'CSV export failed', variant: 'danger' })); setCsvReq(false); } }, [csvErr]);
  useEffect(() => { if (pdfErr) { dispatch(addToast({ message: 'PDF export failed', variant: 'danger' })); setPdfReq(false); } }, [pdfErr]);

  return (
    <div className="d-flex gap-2">
      <Button
        size="sm"
        variant="outline-success"
        onClick={() => setCsvReq(true)}
        disabled={csvFetching}
        style={{ fontSize: '0.8rem' }}
      >
        {csvFetching ? '⏳ Preparing…' : '⬇ Export CSV'}
      </Button>
      <Button
        size="sm"
        variant="outline-danger"
        onClick={() => setPdfReq(true)}
        disabled={pdfFetching}
        style={{ fontSize: '0.8rem' }}
      >
        {pdfFetching ? '⏳ Preparing…' : '⬇ Export PDF'}
      </Button>
    </div>
  );
};

// ─── Empty state ──────────────────────────────────────────────────────────────
const EmptyState = () => (
  <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none">
      <circle cx="36" cy="36" r="35" fill="#f0f4ff" stroke="#c8d5f8" strokeWidth="1.5"/>
      <path d="M24 48 L24 30 L32 22 L48 22 L48 48 Z" fill="#e8eeff" stroke="#8fa8f4" strokeWidth="1.5"/>
      <path d="M24 30 L32 30 L32 22" fill="none" stroke="#8fa8f4" strokeWidth="1.5"/>
      <line x1="30" y1="36" x2="43" y2="36" stroke="#b0c0f8" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="30" y1="40" x2="43" y2="40" stroke="#b0c0f8" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="30" y1="44" x2="38" y2="44" stroke="#b0c0f8" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
    <p className="mt-3 mb-0 fw-semibold" style={{ color: '#4a5568' }}>
      No time entries found for the selected filters.
    </p>
    <small className="text-muted mt-1">Try adjusting the date range or clearing your filters.</small>
  </div>
);

// ─── By Project Tab ───────────────────────────────────────────────────────────
const ByProjectTab = ({ params }) => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetReportsByProjectQuery(params);
  const projects = data?.data?.projects || [];

  const PAGE_SIZE = 20;
  const sliced = projects.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagination = {
    total: projects.length, page, pageSize: PAGE_SIZE,
    totalPages: Math.ceil(projects.length / PAGE_SIZE) || 1,
  };

  const columns = [
    { key: 'projectName', label: 'Project', sortable: true },
    { key: 'status',      label: 'Status',  render: (v) => <StatusBadge status={v} /> },
    { key: 'hours',       label: 'Approved Hours', sortable: true,
      render: (v) => <strong>{(v || 0).toFixed(1)}h</strong> },
    { key: 'entryCount',  label: 'Entries' },
    { key: 'employees',   label: 'Contributors',
      render: (v) => (v || []).map((e) => e.userName).slice(0, 3).join(', ') +
        ((v?.length > 3) ? ` +${v.length - 3}` : '') },
  ];

  if (!isLoading && !projects.length) return <EmptyState />;

  return (
    <DataTable
      columns={columns}
      data={sliced}
      pagination={pagination}
      onPageChange={setPage}
      loading={isLoading}
      emptyMessage="No project data."
    />
  );
};

// ─── By Employee Tab ──────────────────────────────────────────────────────────
const ByEmployeeTab = ({ params }) => {
  const [page, setPage] = useState(1);
  const { data, isLoading } = useGetReportsByEmployeeQuery(params);
  const employees = data?.data?.employees || [];

  const PAGE_SIZE = 20;
  const sliced = employees.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagination = {
    total: employees.length, page, pageSize: PAGE_SIZE,
    totalPages: Math.ceil(employees.length / PAGE_SIZE) || 1,
  };

  const columns = [
    { key: 'userName',   label: 'Employee', sortable: true },
    { key: 'department', label: 'Department', render: (v) => v || '—' },
    { key: 'hours',      label: 'Approved Hours', sortable: true,
      render: (v) => <strong>{(v || 0).toFixed(1)}h</strong> },
    { key: 'entryCount', label: 'Entries' },
    { key: 'projects',   label: 'Projects',
      render: (v) => (v || []).map((p) => p.projectName).slice(0, 3).join(', ') +
        ((v?.length > 3) ? ` +${v.length - 3}` : '') },
  ];

  if (!isLoading && !employees.length) return <EmptyState />;

  return (
    <DataTable
      columns={columns}
      data={sliced}
      pagination={pagination}
      onPageChange={setPage}
      loading={isLoading}
      emptyMessage="No employee data."
    />
  );
};

// ─── Timeline Tab ─────────────────────────────────────────────────────────────
const TimelineTab = ({ params }) => {
  const [granularity, setGranularity] = useState('day');
  const { data, isLoading } = useGetReportsByPeriodQuery({ ...params, granularity });
  const periods = data?.data?.periods || [];

  const [page, setPage] = useState(1);
  const PAGE_SIZE = 20;
  const sliced = periods.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pagination = {
    total: periods.length, page, pageSize: PAGE_SIZE,
    totalPages: Math.ceil(periods.length / PAGE_SIZE) || 1,
  };

  const columns = [
    { key: 'period',     label: 'Period', sortable: true },
    { key: 'hours',      label: 'Hours',
      render: (v) => <strong>{(v || 0).toFixed(1)}h</strong> },
    { key: 'entryCount', label: 'Entries' },
  ];

  return (
    <>
      <div className="mb-3" style={{ height: 240 }}>
        <HoursLineChart
          data={periods}
          loading={isLoading}
          granularity={granularity}
          onGranularityChange={setGranularity}
        />
      </div>
      {!isLoading && !periods.length ? <EmptyState /> : (
        <DataTable
          columns={columns}
          data={sliced}
          pagination={pagination}
          onPageChange={setPage}
          loading={isLoading}
          emptyMessage="No period data."
        />
      )}
    </>
  );
};

// ─── Main ReportsPage ─────────────────────────────────────────────────────────
const ReportsPage = () => {
  const dispatch = useDispatch();
  const user     = useSelector(selectCurrentUser);
  const filters  = useSelector(selectFilters);
  const [applied, setApplied] = useState(filters);

  const params = useMemo(() => toApiParams(applied), [applied]);

  return (
    <Container fluid className="p-4">
      <div className="mb-3">
        <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Reports</h4>
        <small className="text-muted">Export and analyse work-hour data</small>
      </div>

      <FilterPanel
        filters={filters}
        onChange={(partial) => dispatch(setFilters(partial))}
        onApply={() => setApplied({ ...filters })}
        onReset={() => { dispatch(resetFilters()); setApplied({ ...filters }); }}
        showProjectFilter
        showEmployeeFilter={user?.role !== 'employee'}
      />

      <Card className="border-0 shadow-sm">
        <Card.Body className="p-3">
          {/* Export buttons above tabs */}
          <div className="d-flex justify-content-end mb-3">
            <ExportButtons params={params} />
          </div>

          <Tabs defaultActiveKey="by-project" className="mb-3">
            <Tab eventKey="by-project" title="By Project">
              <ByProjectTab params={params} />
            </Tab>
            <Tab eventKey="by-employee" title="By Employee">
              <ByEmployeeTab params={params} />
            </Tab>
            <Tab eventKey="timeline" title="Timeline">
              <TimelineTab params={params} />
            </Tab>
          </Tabs>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default ReportsPage;
