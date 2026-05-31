import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Container, Row, Col, Tab, Tabs, Button, Modal, Form, Alert, Badge,
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import { addToast } from '../features/ui/uiSlice';
import { useGetProjectByIdQuery, useAddProjectMemberMutation, useRemoveProjectMemberMutation } from '../features/projects/projectsApi';
import { useGetProjectTasksQuery, useCreateTaskMutation } from '../features/tasks/tasksApi';
import { useGetUsersQuery } from '../features/users/usersApi';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';
import { useGetTimeEntriesQuery } from '../features/timeEntries/timeEntriesApi';

const EMPTY_TASK = { title: '', description: '', estimatedHours: '', assigneeId: '', dueDate: '' };

const ProjectDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);

  const [taskPage, setTaskPage] = useState(1);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [taskForm, setTaskForm] = useState(EMPTY_TASK);
  const [taskError, setTaskError] = useState('');

  const [showAddMember, setShowAddMember] = useState(false);
  const [newMemberId, setNewMemberId] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);

  // Data
  const { data: projectData, isLoading: projectLoading } = useGetProjectByIdQuery(id);
  const { data: tasksData, isLoading: tasksLoading } = useGetProjectTasksQuery(
    { projectId: id, page: taskPage, pageSize: 20 },
    { skip: !id }
  );
  const { data: entriesData } = useGetTimeEntriesQuery(
    { projectId: id, pageSize: 1000 },
    { skip: !id }
  );
  const { data: usersData } = useGetUsersQuery(
    { role: 'employee', pageSize: 200 },
    { skip: !isAdminOrManager }
  );

  const [createTask, { isLoading: creatingTask }] = useCreateTaskMutation();
  const [addMember, { isLoading: addingMember }] = useAddProjectMemberMutation();
  const [removeMember, { isLoading: removingMember }] = useRemoveProjectMemberMutation();

  const project  = projectData?.data?.project;
  const members  = projectData?.data?.members || [];
  const tasks    = tasksData?.data?.tasks || [];
  const taskPag  = tasksData?.data?.pagination;
  const entries  = entriesData?.data?.entries || [];
  const allUsers = usersData?.data?.users || [];

  // Compute summary KPIs
  const approvedHrs = entries.filter((e) => e.status === 'approved').reduce((s, e) => s + (parseFloat(e.hours) || 0), 0);
  const pendingHrs  = entries.filter((e) => e.status === 'pending').reduce((s, e) => s + (parseFloat(e.hours) || 0), 0);

  // Available users to add (not already members)
  const memberIds = new Set(members.map((m) => m.id));
  const addableUsers = allUsers.filter((u) => !memberIds.has(u.id));

  const handleCreateTask = async () => {
    if (!taskForm.title.trim()) return setTaskError('Title is required.');
    if (!taskForm.estimatedHours || parseFloat(taskForm.estimatedHours) <= 0)
      return setTaskError('Estimated hours must be a positive number.');
    setTaskError('');
    try {
      await createTask({ ...taskForm, projectId: parseInt(id, 10) }).unwrap();
      dispatch(addToast({ message: 'Task created', variant: 'success' }));
      setShowTaskModal(false);
      setTaskForm(EMPTY_TASK);
    } catch (e) {
      setTaskError(e?.data?.message || 'Failed to create task.');
    }
  };

  const handleAddMember = async () => {
    if (!newMemberId) return;
    try {
      await addMember({ projectId: parseInt(id, 10), userId: parseInt(newMemberId, 10) }).unwrap();
      dispatch(addToast({ message: 'Member added', variant: 'success' }));
      setShowAddMember(false);
      setNewMemberId('');
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Failed to add member', variant: 'danger' }));
    }
  };

  const handleRemoveMember = async () => {
    try {
      await removeMember({ projectId: parseInt(id, 10), userId: removeTarget.id }).unwrap();
      dispatch(addToast({ message: `${removeTarget.name} removed`, variant: 'warning' }));
      setRemoveTarget(null);
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Failed to remove member', variant: 'danger' }));
      setRemoveTarget(null);
    }
  };

  if (projectLoading) {
    return (
      <Container className="p-4">
        <div className="text-muted">Loading project…</div>
      </Container>
    );
  }

  if (!project) {
    return (
      <Container className="p-4">
        <Alert variant="danger">Project not found or access denied.</Alert>
        <Button variant="link" onClick={() => navigate('/projects')}>← Back to Projects</Button>
      </Container>
    );
  }

  const taskColumns = [
    { key: 'title',         label: 'Title' },
    { key: 'assignee',      label: 'Assignee', render: (_, r) => r.assignee?.name || '—' },
    { key: 'status',        label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'estimatedHours',label: 'Est. Hrs', render: (v) => v ?? 0 },
    { key: 'loggedHours',   label: 'Logged Hrs', render: (v) => (v ?? 0).toFixed(1) },
    { key: 'completionPct', label: 'Completion', render: (v) => `${v ?? 0}%` },
    { key: 'dueDate',       label: 'Due Date', render: (v) => v?.split('T')[0] || '—' },
  ];

  const memberColumns = [
    { key: 'name',       label: 'Name' },
    { key: 'department', label: 'Department', render: (v) => v || '—' },
    {
      key: '_remove',
      label: '',
      render: (_, row) =>
        isAdminOrManager ? (
          <Button
            size="sm"
            variant="outline-danger"
            onClick={() => setRemoveTarget(row)}
          >
            Remove
          </Button>
        ) : null,
    },
  ];

  return (
    <Container fluid className="p-4">
      {/* ── Back link ─────────────────────────────────────────────────── */}
      <Button variant="link" className="p-0 mb-3 text-muted" onClick={() => navigate('/projects')}>
        ← Back to Projects
      </Button>

      {/* ── Project Header ────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-4 mb-4">
        <div className="d-flex align-items-start justify-content-between">
          <div>
            <h4 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>{project.name}</h4>
            <div className="d-flex align-items-center gap-3 flex-wrap">
              <StatusBadge status={project.status} />
              <small className="text-muted">Manager: <strong>{project.manager?.name || '—'}</strong></small>
              <small className="text-muted">
                {project.startDate?.split('T')[0]}
                {project.endDate ? ` → ${project.endDate.split('T')[0]}` : ''}
              </small>
            </div>
            {project.description && (
              <p className="mt-2 mb-0 text-muted" style={{ fontSize: '0.875rem' }}>
                {project.description}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Tabs ──────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-4">
        <Tabs defaultActiveKey="tasks" className="mb-3">
          {/* Tasks Tab */}
          <Tab eventKey="tasks" title="Tasks">
            {isAdminOrManager && (
              <Button
                variant="primary"
                size="sm"
                className="mb-3"
                onClick={() => { setTaskForm(EMPTY_TASK); setTaskError(''); setShowTaskModal(true); }}
              >
                + New Task
              </Button>
            )}
            <DataTable
              columns={taskColumns}
              data={tasks}
              pagination={taskPag}
              onPageChange={setTaskPage}
              loading={tasksLoading}
              emptyMessage="No tasks yet."
            />
          </Tab>

          {/* Members Tab */}
          <Tab eventKey="members" title="Members">
            {isAdminOrManager && (
              <Button
                variant="outline-primary"
                size="sm"
                className="mb-3"
                onClick={() => { setNewMemberId(''); setShowAddMember(true); }}
              >
                + Add Member
              </Button>
            )}
            <DataTable
              columns={memberColumns}
              data={members}
              loading={projectLoading}
              emptyMessage="No members assigned."
            />
          </Tab>

          {/* Hours Summary Tab */}
          <Tab eventKey="hours" title="Hours Summary">
            <Row className="g-3 mt-1">
              {[
                { label: 'Approved Hours',  value: approvedHrs.toFixed(1),   color: '#198754' },
                { label: 'Pending Hours',   value: pendingHrs.toFixed(1),    color: '#ffc107' },
                { label: 'Total Entries',   value: entries.length,            color: '#0d6efd' },
                { label: 'Member Count',    value: members.length,            color: '#6c757d' },
              ].map((kpi) => (
                <Col xs={6} md={3} key={kpi.label}>
                  <div
                    className="rounded-3 p-3 text-center"
                    style={{ background: `${kpi.color}12`, border: `1px solid ${kpi.color}30` }}
                  >
                    <div style={{ fontSize: '1.75rem', fontWeight: 700, color: kpi.color }}>
                      {kpi.value}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#495057' }}>{kpi.label}</div>
                  </div>
                </Col>
              ))}
            </Row>
            <p className="text-muted mt-3" style={{ fontSize: '0.8rem' }}>
              📊 Charts will be added in Phase 3.
            </p>
          </Tab>
        </Tabs>
      </div>

      {/* ── New Task Modal ────────────────────────────────────────────── */}
      <Modal show={showTaskModal} onHide={() => setShowTaskModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>New Task</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {taskError && <Alert variant="danger" className="py-2">{taskError}</Alert>}
          <Form.Group className="mb-3">
            <Form.Label>Title *</Form.Label>
            <Form.Control
              value={taskForm.title}
              onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea" rows={2}
              value={taskForm.description}
              onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
            />
          </Form.Group>
          <Row>
            <Col>
              <Form.Group className="mb-3">
                <Form.Label>Estimated Hours *</Form.Label>
                <Form.Control
                  type="number" min="0.5" step="0.5"
                  value={taskForm.estimatedHours}
                  onChange={(e) => setTaskForm({ ...taskForm, estimatedHours: e.target.value })}
                />
              </Form.Group>
            </Col>
            <Col>
              <Form.Group className="mb-3">
                <Form.Label>Due Date</Form.Label>
                <Form.Control
                  type="date"
                  value={taskForm.dueDate}
                  onChange={(e) => setTaskForm({ ...taskForm, dueDate: e.target.value })}
                />
              </Form.Group>
            </Col>
          </Row>
          <Form.Group className="mb-3">
            <Form.Label>Assignee</Form.Label>
            <Form.Select
              value={taskForm.assigneeId}
              onChange={(e) => setTaskForm({ ...taskForm, assigneeId: e.target.value })}
            >
              <option value="">— Unassigned —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>{m.name}</option>
              ))}
            </Form.Select>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowTaskModal(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleCreateTask} disabled={creatingTask}>
            {creatingTask ? 'Creating…' : 'Create Task'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Add Member Modal ──────────────────────────────────────────── */}
      <Modal show={showAddMember} onHide={() => setShowAddMember(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Add Member</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Group>
            <Form.Label>Select Employee</Form.Label>
            <Form.Select value={newMemberId} onChange={(e) => setNewMemberId(e.target.value)}>
              <option value="">— Select —</option>
              {addableUsers.map((u) => (
                <option key={u.id} value={u.id}>{u.name} ({u.department || 'No dept'})</option>
              ))}
            </Form.Select>
          </Form.Group>
          {addableUsers.length === 0 && (
            <p className="text-muted mt-2 mb-0" style={{ fontSize: '0.875rem' }}>
              All employees are already members of this project.
            </p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowAddMember(false)}>Cancel</Button>
          <Button
            variant="primary"
            onClick={handleAddMember}
            disabled={addingMember || !newMemberId}
          >
            {addingMember ? 'Adding…' : 'Add Member'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Remove Member Confirm ─────────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!removeTarget}
        title="Remove Member"
        message={`Remove ${removeTarget?.name} from this project?`}
        confirmLabel="Remove"
        confirmVariant="danger"
        loading={removingMember}
        onConfirm={handleRemoveMember}
        onCancel={() => setRemoveTarget(null)}
      />
    </Container>
  );
};

export default ProjectDetailPage;
