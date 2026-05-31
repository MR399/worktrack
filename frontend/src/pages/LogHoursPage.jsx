import { useState, useEffect } from 'react';
import { Container, Row, Col, Form, Button, Alert, ProgressBar } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { addToast } from '../features/ui/uiSlice';
import { useGetProjectsQuery } from '../features/projects/projectsApi';
import { useGetProjectTasksQuery } from '../features/tasks/tasksApi';
import { useCreateTimeEntryMutation, useGetTimeEntriesQuery } from '../features/timeEntries/timeEntriesApi';

const today = () => new Date().toISOString().split('T')[0];

const getWeekDays = () => {
  const days = [];
  const now = new Date();
  const dayOfWeek = now.getDay(); // 0 = Sun
  // Start from Monday
  const monday = new Date(now);
  monday.setDate(now.getDate() - ((dayOfWeek + 6) % 7));
  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
};

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EMPTY_FORM = {
  projectId: '',
  taskId: '',
  date: today(),
  hours: '',
  description: '',
};

const LogHoursPage = () => {
  const dispatch = useDispatch();
  const [form, setForm] = useState(EMPTY_FORM);
  const [serverError, setServerError] = useState('');

  const weekDays = getWeekDays();
  const weekStart = weekDays[0];
  const weekEnd   = weekDays[6];

  // Queries
  const { data: projectsData, isLoading: projectsLoading } = useGetProjectsQuery({
    status: 'active',
    pageSize: 200,
  });

  const { data: tasksData } = useGetProjectTasksQuery(
    { projectId: form.projectId, pageSize: 200 },
    { skip: !form.projectId }
  );

  const { data: weekData } = useGetTimeEntriesQuery(
    { startDate: weekStart, endDate: weekEnd, pageSize: 200 },
    { refetchOnMountOrArgChange: true }
  );

  const [createEntry, { isLoading: submitting }] = useCreateTimeEntryMutation();

  const projects = projectsData?.data?.projects || [];
  const tasks    = tasksData?.data?.tasks || [];
  const weekEntries = weekData?.data?.entries || [];

  // Hours per day this week
  const hoursByDay = weekDays.map((day) =>
    weekEntries
      .filter((e) => e.date === day)
      .reduce((sum, e) => sum + e.hours, 0)
  );

  // Reset taskId when project changes
  useEffect(() => {
    setForm((f) => ({ ...f, taskId: '' }));
  }, [form.projectId]);

  const handleSubmit = async () => {
    setServerError('');
    if (!form.projectId || !form.taskId || !form.date || !form.hours) {
      return setServerError('Please complete all required fields.');
    }
    try {
      await createEntry({
        projectId: parseInt(form.projectId, 10),
        taskId: parseInt(form.taskId, 10),
        date: form.date,
        hours: parseFloat(form.hours),
        description: form.description || undefined,
      }).unwrap();
      dispatch(addToast({ message: 'Time entry submitted for approval', variant: 'success' }));
      setForm(EMPTY_FORM);
    } catch (e) {
      setServerError(e?.data?.message || 'Submission failed. Please try again.');
    }
  };

  return (
    <Container className="p-4" style={{ maxWidth: 720 }}>
      <h4 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Log Hours</h4>
      <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
        Submit a work-hour entry for manager approval.
      </p>

      {/* ── Server Error Banner ─────────────────────────────────────── */}
      {serverError && (
        <Alert variant="danger" dismissible onClose={() => setServerError('')}>
          {serverError}
        </Alert>
      )}

      {/* ── Form Card ───────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-4 mb-4">
        {/* Step 1 — Project */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">
            <span className="badge bg-primary me-2" style={{ fontSize: '0.7rem' }}>1</span>
            Select Project *
          </Form.Label>
          <Form.Select
            value={form.projectId}
            onChange={(e) => setForm({ ...form, projectId: e.target.value })}
            disabled={projectsLoading}
          >
            <option value="">— Choose a project —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Form.Select>
        </Form.Group>

        {/* Step 2 — Task */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">
            <span className="badge bg-primary me-2" style={{ fontSize: '0.7rem' }}>2</span>
            Select Task *
          </Form.Label>
          <Form.Select
            value={form.taskId}
            onChange={(e) => setForm({ ...form, taskId: e.target.value })}
            disabled={!form.projectId}
          >
            <option value="">— {form.projectId ? 'Choose a task' : 'Select a project first'} —</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>{t.title}</option>
            ))}
          </Form.Select>
        </Form.Group>

        {/* Step 3 — Date */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">
            <span className="badge bg-primary me-2" style={{ fontSize: '0.7rem' }}>3</span>
            Pick Date *
          </Form.Label>
          <Form.Control
            type="date"
            value={form.date}
            max={today()}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            style={{ maxWidth: 200 }}
          />
        </Form.Group>

        {/* Step 4 — Hours */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">
            <span className="badge bg-primary me-2" style={{ fontSize: '0.7rem' }}>4</span>
            Hours *
          </Form.Label>
          <Form.Control
            type="number"
            value={form.hours}
            min={0.5}
            max={24}
            step={0.5}
            placeholder="e.g. 2.5"
            onChange={(e) => setForm({ ...form, hours: e.target.value })}
            style={{ maxWidth: 140 }}
          />
          <Form.Text className="text-muted">Between 0.5 and 24 in 0.5 increments.</Form.Text>
        </Form.Group>

        {/* Step 5 — Description */}
        <Form.Group className="mb-4">
          <Form.Label className="fw-semibold">
            <span className="badge bg-secondary me-2" style={{ fontSize: '0.7rem' }}>5</span>
            Description <span className="text-muted fw-normal">(optional)</span>
          </Form.Label>
          <Form.Control
            as="textarea"
            rows={3}
            maxLength={500}
            value={form.description}
            placeholder="What did you work on?"
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
          <Form.Text className="text-muted">{form.description.length}/500</Form.Text>
        </Form.Group>

        <Button
          variant="primary"
          size="lg"
          onClick={handleSubmit}
          disabled={submitting}
          style={{ borderRadius: 8, minWidth: 180 }}
        >
          {submitting ? 'Submitting…' : 'Submit for Approval'}
        </Button>
      </div>

      {/* ── Weekly Summary Bar ──────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-4">
        <h6 className="fw-semibold mb-3" style={{ color: '#1a1a2e' }}>This Week's Hours</h6>
        <Row className="g-2">
          {weekDays.map((day, i) => {
            const hrs = hoursByDay[i];
            const pct = Math.min(100, (hrs / 8) * 100);
            const isToday = day === today();
            return (
              <Col key={day}>
                <div
                  className="rounded-2 p-2 text-center"
                  style={{
                    background: isToday ? '#005EB808' : '#f8f9fa',
                    border: isToday ? '1px solid #005EB840' : '1px solid #dee2e6',
                  }}
                >
                  <div style={{ fontSize: '0.7rem', color: '#6c757d', marginBottom: 4 }}>
                    {DAY_LABELS[i]}
                  </div>
                  <ProgressBar
                    now={pct}
                    variant={hrs >= 8 ? 'success' : hrs > 0 ? 'primary' : 'secondary'}
                    style={{ height: 6, marginBottom: 4 }}
                  />
                  <div
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: hrs > 0 ? '#1a1a2e' : '#adb5bd',
                    }}
                  >
                    {hrs > 0 ? `${hrs}h` : '—'}
                  </div>
                </div>
              </Col>
            );
          })}
        </Row>
      </div>
    </Container>
  );
};

export default LogHoursPage;
