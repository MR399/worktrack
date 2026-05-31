import { useState } from 'react';
import {
  Row, Col, Form, Button, Collapse, Card,
} from 'react-bootstrap';
import { useGetProjectsQuery } from '../../features/projects/projectsApi';
import { useGetUsersQuery } from '../../features/users/usersApi';

const todayIso = () => new Date().toISOString().split('T')[0];

/**
 * Reusable filter panel for report/dashboard filtering.
 *
 * Props:
 *  - filters            { startDate, endDate, projectIds?, employeeIds?, granularity? }
 *  - onChange           (partial) => void  — called immediately on input change
 *  - onApply            () => void
 *  - onReset            () => void
 *  - showEmployeeFilter boolean
 *  - showProjectFilter  boolean
 */
const FilterPanel = ({
  filters = {},
  onChange,
  onApply,
  onReset,
  showEmployeeFilter = false,
  showProjectFilter = true,
}) => {
  const [open, setOpen] = useState(true);

  const { data: projectsData } = useGetProjectsQuery({ pageSize: 200 }, { skip: !showProjectFilter });
  const { data: usersData }    = useGetUsersQuery(
    { role: 'employee', pageSize: 200 },
    { skip: !showEmployeeFilter }
  );

  const projects  = projectsData?.data?.projects || [];
  const employees = usersData?.data?.users || [];

  return (
    <Card className="border-0 shadow-sm mb-4">
      <Card.Header
        className="bg-white d-flex justify-content-between align-items-center py-2"
        style={{ cursor: 'pointer' }}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="fw-semibold" style={{ fontSize: '0.875rem', color: '#1a1a2e' }}>
          🔍 Filters
        </span>
        <span className="text-muted" style={{ fontSize: '0.8rem' }}>{open ? '▲' : '▼'}</span>
      </Card.Header>

      <Collapse in={open}>
        <Card.Body className="pt-3 pb-2">
          <Row className="g-2 align-items-end">
            {/* Date range */}
            <Col xs={12} sm={6} md={3}>
              <Form.Label className="mb-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                Start Date
              </Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={filters.startDate || ''}
                max={filters.endDate || todayIso()}
                onChange={(e) => onChange?.({ startDate: e.target.value })}
              />
            </Col>
            <Col xs={12} sm={6} md={3}>
              <Form.Label className="mb-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                End Date
              </Form.Label>
              <Form.Control
                type="date"
                size="sm"
                value={filters.endDate || ''}
                min={filters.startDate}
                max={todayIso()}
                onChange={(e) => onChange?.({ endDate: e.target.value })}
              />
            </Col>

            {/* Project selector */}
            {showProjectFilter && (
              <Col xs={12} sm={6} md={3}>
                <Form.Label className="mb-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Project
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={filters.projectIds?.[0] || ''}
                  onChange={(e) =>
                    onChange?.({ projectIds: e.target.value ? [e.target.value] : [] })
                  }
                >
                  <option value="">All Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </Form.Select>
              </Col>
            )}

            {/* Employee selector (Manager/Admin only) */}
            {showEmployeeFilter && (
              <Col xs={12} sm={6} md={3}>
                <Form.Label className="mb-1" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                  Employee
                </Form.Label>
                <Form.Select
                  size="sm"
                  value={filters.employeeIds?.[0] || ''}
                  onChange={(e) =>
                    onChange?.({ employeeIds: e.target.value ? [e.target.value] : [] })
                  }
                >
                  <option value="">All Employees</option>
                  {employees.map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </Form.Select>
              </Col>
            )}

            {/* Action buttons */}
            <Col xs={12} className="d-flex gap-2 pt-1">
              <Button
                size="sm"
                variant="primary"
                onClick={onApply}
                style={{ borderRadius: 6, minWidth: 100 }}
              >
                Apply Filters
              </Button>
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={onReset}
                style={{ borderRadius: 6 }}
              >
                Reset
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Collapse>
    </Card>
  );
};

export default FilterPanel;
