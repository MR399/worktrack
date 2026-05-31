import { useState, useMemo } from 'react';
import { Container, Row, Col, Card, Spinner, Badge } from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import {
  selectFilters, setFilters, resetFilters,
} from '../features/reports/reportsSlice';
import {
  useGetReportSummaryQuery,
  useGetReportsByProjectQuery,
  useGetReportsByPeriodQuery,
  useGetReportsByEmployeeQuery,
} from '../features/reports/reportsApi';
import FilterPanel from '../components/common/FilterPanel';
import HoursBarChart from '../components/charts/HoursBarChart';
import HoursLineChart from '../components/charts/HoursLineChart';
import EmployeePieChart from '../components/charts/EmployeePieChart';

const todayIso = () => new Date().toISOString().split('T')[0];

// Build API param object from redux filter state
const toApiParams = (filters) => ({
  startDate: filters.startDate,
  endDate:   filters.endDate,
  ...(filters.projectIds?.length  && { projectId:  filters.projectIds[0] }),
  ...(filters.employeeIds?.length && { employeeId: filters.employeeIds[0] }),
});

const DashboardPage = () => {
  const dispatch  = useDispatch();
  const user      = useSelector(selectCurrentUser);
  const filters   = useSelector(selectFilters);
  const [applied, setApplied] = useState(filters);
  const [granularity, setGranularity] = useState('day');

  const params      = useMemo(() => toApiParams(applied), [applied]);
  const periodParams = useMemo(() => ({ ...params, granularity }), [params, granularity]);

  const { data: summaryData, isLoading: summaryLoading } =
    useGetReportSummaryQuery(params);
  const { data: byProjectData, isLoading: projLoading } =
    useGetReportsByProjectQuery(params);
  const { data: byPeriodData, isLoading: periodLoading } =
    useGetReportsByPeriodQuery(periodParams);
  const { data: byEmployeeData, isLoading: empLoading } =
    useGetReportsByEmployeeQuery(params, { skip: user?.role === 'employee' });

  const summary   = summaryData?.data?.summary || {};
  const byProject = summaryData?.data?.byProject || [];
  const byEmployee = summaryData?.data?.byEmployee || [];
  const periods   = byPeriodData?.data?.periods || [];

  // KPI cards — labels/values differ by role
  const kpiCards = useMemo(() => {
    const isEmp  = user?.role === 'employee';
    const isAdmin = user?.role === 'admin';
    return [
      {
        label:   isEmp ? 'My Approved Hours' : 'Total Approved Hours',
        value:   summaryLoading ? '…' : (summary.totalApprovedHours ?? 0).toFixed(1),
        icon:    '⏱',
        color:   '#005EB8',
        sub:     `${applied.startDate} → ${applied.endDate}`,
      },
      {
        label:   'Pending Hours',
        value:   summaryLoading ? '…' : (summary.totalPendingHours ?? 0).toFixed(1),
        icon:    '🕐',
        color:   '#fd7e14',
        sub:     `${summary.totalEntries ?? 0} total entries`,
      },
      {
        label:   isEmp ? 'My Projects' : 'Active Projects',
        value:   summaryLoading ? '…' : (summary.activeProjects ?? 0),
        icon:    '📁',
        color:   '#198754',
        sub:     'in selected range',
      },
      ...(isEmp ? [] : [{
        label:   isAdmin ? 'Team Members' : 'Members in Projects',
        value:   summaryLoading ? '…' : (summary.teamMembersCount ?? 0),
        icon:    '👥',
        color:   '#6f42c1',
        sub:     'contributing in range',
      }]),
    ];
  }, [summary, summaryLoading, user, applied]);

  // Chart data shapes
  const barData  = byProject.map((p) => ({ label: p.projectName, hours: p.hours }));
  const pieData  = byEmployee.map((e) => ({ label: e.userName,   hours: e.hours }));

  // Top 5 employees (admin only)
  const top5 = byEmployee.slice(0, 5);
  const maxHours = top5[0]?.hours || 1;

  return (
    <Container fluid className="p-4">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="mb-3">
        <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Tableau de bord</h4>
        <small className="text-muted">
          Bienvenue, <strong>{user?.name}</strong>
        </small>
      </div>

      {/* ── Filter Panel ────────────────────────────────────────────────── */}
      <FilterPanel
        filters={filters}
        onChange={(partial) => dispatch(setFilters(partial))}
        onApply={() => setApplied({ ...filters })}
        onReset={() => { dispatch(resetFilters()); setApplied({ ...filters }); }}
        showProjectFilter
        showEmployeeFilter={user?.role !== 'employee'}
      />

      {/* ── KPI Cards ───────────────────────────────────────────────────── */}
      <Row className="g-3 mb-4">
        {kpiCards.map((card) => (
          <Col key={card.label} xs={12} sm={6} xl={3}>
            <Card className="h-100 border-0 shadow-sm" style={{
              borderLeft: `4px solid ${card.color}`,
            }}>
              <Card.Body className="d-flex align-items-center gap-3 p-3">
                <div
                  className="d-flex align-items-center justify-content-center rounded-3 flex-shrink-0"
                  style={{ width: 48, height: 48, background: `${card.color}15`, fontSize: 22 }}
                >
                  {card.icon}
                </div>
                <div className="flex-grow-1 min-w-0">
                  <div className="fw-bold" style={{ fontSize: '1.6rem', color: card.color, lineHeight: 1 }}>
                    {card.value}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#495057', fontWeight: 500 }}>
                    {card.label}
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#adb5bd' }}>{card.sub}</div>
                </div>
              </Card.Body>
            </Card>
          </Col>
        ))}
      </Row>

      {/* ── Charts Row ──────────────────────────────────────────────────── */}
      <Row className="g-4 mb-4">
        {/* Bar Chart */}
        <Col xs={12} lg={6}>
          <Card className="border-0 shadow-sm h-100">
            <Card.Body className="p-3">
              <h6 className="fw-semibold mb-3" style={{ color: '#1a1a2e', fontSize: '0.875rem' }}>
                Hours by Project
              </h6>
              <HoursBarChart
                data={barData}
                loading={projLoading}
                title="Hours by Project"
              />
            </Card.Body>
          </Card>
        </Col>

        {/* Pie / Doughnut — Manager + Admin only */}
        {user?.role !== 'employee' && (
          <Col xs={12} lg={6}>
            <Card className="border-0 shadow-sm h-100">
              <Card.Body className="p-3">
                <h6 className="fw-semibold mb-3" style={{ color: '#1a1a2e', fontSize: '0.875rem' }}>
                  Hours by Employee
                </h6>
                <EmployeePieChart data={pieData} loading={empLoading} />
              </Card.Body>
            </Card>
          </Col>
        )}
      </Row>

      {/* ── Line Chart (full width) ──────────────────────────────────────── */}
      <Row className="g-4 mb-4">
        <Col xs={12}>
          <Card className="border-0 shadow-sm">
            <Card.Body className="p-3">
              <h6 className="fw-semibold mb-1" style={{ color: '#1a1a2e', fontSize: '0.875rem' }}>
                Hours Trend
              </h6>
              <HoursLineChart
                data={periods}
                loading={periodLoading}
                granularity={granularity}
                onGranularityChange={setGranularity}
              />
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* ── Top 5 Employees (Admin only) ────────────────────────────────── */}
      {user?.role === 'admin' && top5.length > 0 && (
        <Row className="mb-4">
          <Col xs={12} lg={6}>
            <Card className="border-0 shadow-sm">
              <Card.Body className="p-3">
                <h6 className="fw-semibold mb-3" style={{ color: '#1a1a2e', fontSize: '0.875rem' }}>
                  Top 5 Most Active Employees
                </h6>
                {summaryLoading ? (
                  <div className="text-center py-3"><Spinner size="sm" animation="border" /></div>
                ) : (
                  <div className="d-flex flex-column gap-2">
                    {top5.map((emp, i) => (
                      <div key={emp.userId} className="d-flex align-items-center gap-2">
                        <Badge
                          bg={i === 0 ? 'warning' : 'secondary'}
                          text={i === 0 ? 'dark' : undefined}
                          style={{ width: 24, textAlign: 'center', fontSize: '0.7rem' }}
                        >
                          {i + 1}
                        </Badge>
                        <div className="flex-grow-1">
                          <div className="d-flex justify-content-between mb-1">
                            <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>{emp.userName}</span>
                            <span style={{ fontSize: '0.8rem', color: '#005EB8', fontWeight: 600 }}>
                              {emp.hours.toFixed(1)}h
                            </span>
                          </div>
                          <div className="progress" style={{ height: 5 }}>
                            <div
                              className="progress-bar"
                              style={{
                                width: `${(emp.hours / maxHours) * 100}%`,
                                background: '#005EB8',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}
    </Container>
  );
};

export default DashboardPage;
