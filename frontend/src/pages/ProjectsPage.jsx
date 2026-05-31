import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container, Row, Col, Button, Form, InputGroup, Modal, Alert,
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import { addToast } from '../features/ui/uiSlice';
import {
  useGetProjectsQuery,
  useCreateProjectMutation,
  useUpdateProjectMutation,
  useArchiveProjectMutation,
} from '../features/projects/projectsApi';
import { useGetUsersQuery } from '../features/users/usersApi';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';

const EMPTY_FORM = {
  name: '', description: '', startDate: '', endDate: '', managerId: '',
};

const ProjectsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user     = useSelector(selectCurrentUser);

  // Filters & pagination
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState('');
  const [statusFilter, setStatus] = useState('');

  // Modals
  const [showCreate, setShowCreate]         = useState(false);
  const [editTarget, setEditTarget]         = useState(null);   // project object
  const [archiveTarget, setArchiveTarget]   = useState(null);   // project object

  // Form state (shared create / edit)
  const [form, setForm]     = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);

  // Queries
  const { data, isLoading, isFetching } = useGetProjectsQuery({
    page,
    pageSize: 20,
    ...(statusFilter && { status: statusFilter }),
  });

  const { data: usersData } = useGetUsersQuery({ role: 'manager', pageSize: 100 }, {
    skip: user?.role !== 'admin',
  });

  const [createProject, { isLoading: creating }] = useCreateProjectMutation();
  const [updateProject, { isLoading: updating }] = useUpdateProjectMutation();
  const [archiveProject, { isLoading: archiving }] = useArchiveProjectMutation();

  const projects   = data?.data?.projects || [];
  const pagination = data?.data?.pagination;
  const managers   = usersData?.data?.users || [];

  // Search filter (client-side on current page)
  const visible = search
    ? projects.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    : projects;

  // ── Form helpers ─────────────────────────────────────────────────────────
  const openCreate = () => {
    setForm({ ...EMPTY_FORM, managerId: user?.role === 'manager' ? user.id : '' });
    setFormError('');
    setShowCreate(true);
  };

  const openEdit = (project) => {
    setForm({
      name: project.name,
      description: project.description || '',
      startDate: project.startDate?.split('T')[0] || '',
      endDate: project.endDate?.split('T')[0] || '',
      managerId: project.managerId || '',
    });
    setFormError('');
    setEditTarget(project);
  };

  const validateForm = () => {
    if (!form.name.trim()) return 'Project name is required.';
    if (!form.startDate)   return 'Start date is required.';
    if (form.endDate && form.endDate <= form.startDate)
      return 'End date must be after start date.';
    if (user?.role === 'admin' && !form.managerId) return 'Manager is required.';
    return null;
  };

  const handleSubmitCreate = async () => {
    const err = validateForm();
    if (err) return setFormError(err);
    try {
      await createProject(form).unwrap();
      dispatch(addToast({ message: 'Project created successfully', variant: 'success' }));
      setShowCreate(false);
    } catch (e) {
      setFormError(e?.data?.message || 'Failed to create project.');
    }
  };

  const handleSubmitEdit = async () => {
    const err = validateForm();
    if (err) return setFormError(err);
    try {
      await updateProject({ id: editTarget.id, ...form }).unwrap();
      dispatch(addToast({ message: 'Project updated', variant: 'success' }));
      setEditTarget(null);
    } catch (e) {
      setFormError(e?.data?.message || 'Failed to update project.');
    }
  };

  const handleArchive = async () => {
    try {
      await archiveProject(archiveTarget.id).unwrap();
      dispatch(addToast({ message: `"${archiveTarget.name}" archived`, variant: 'warning' }));
      setArchiveTarget(null);
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Archive failed', variant: 'danger' }));
      setArchiveTarget(null);
    }
  };

  // ── Table columns ─────────────────────────────────────────────────────────
  const columns = [
    { key: 'name',        label: 'Project Name', sortable: true },
    { key: 'manager',     label: 'Manager', render: (_, row) => row.manager?.name || '—' },
    { key: 'startDate',   label: 'Start Date', render: (v) => v?.split('T')[0] || '—', sortable: true },
    { key: 'status',      label: 'Status', render: (v) => <StatusBadge status={v} /> },
    { key: 'taskCount',   label: 'Tasks', render: (v) => v ?? 0 },
    { key: 'totalHours',  label: 'Approved Hrs', render: (v) => (v ?? 0).toFixed(1) },
    {
      key: '_actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="d-flex gap-1">
          <Button size="sm" variant="outline-primary" onClick={() => navigate(`/projects/${row.id}`)}>
            View
          </Button>
          {isAdminOrManager && (
            <>
              <Button size="sm" variant="outline-secondary" onClick={() => openEdit(row)}>
                Edit
              </Button>
              <Button
                size="sm"
                variant="outline-warning"
                disabled={row.status === 'archived'}
                onClick={() => setArchiveTarget(row)}
              >
                Archive
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  // ── Shared project form body ───────────────────────────────────────────────
  const ProjectForm = () => (
    <>
      {formError && <Alert variant="danger" className="py-2">{formError}</Alert>}
      <Form.Group className="mb-3">
        <Form.Label>Project Name *</Form.Label>
        <Form.Control
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Website Redesign"
        />
      </Form.Group>
      <Form.Group className="mb-3">
        <Form.Label>Description</Form.Label>
        <Form.Control
          as="textarea" rows={2}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
        />
      </Form.Group>
      <Row>
        <Col>
          <Form.Group className="mb-3">
            <Form.Label>Start Date *</Form.Label>
            <Form.Control
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </Form.Group>
        </Col>
        <Col>
          <Form.Group className="mb-3">
            <Form.Label>End Date</Form.Label>
            <Form.Control
              type="date"
              value={form.endDate}
              min={form.startDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
            />
          </Form.Group>
        </Col>
      </Row>
      {user?.role === 'admin' && (
        <Form.Group className="mb-3">
          <Form.Label>Manager *</Form.Label>
          <Form.Select
            value={form.managerId}
            onChange={(e) => setForm({ ...form, managerId: e.target.value })}
          >
            <option value="">— Select manager —</option>
            {managers.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </Form.Select>
        </Form.Group>
      )}
    </>
  );

  return (
    <Container fluid className="p-4">
      {/* ── Header ─────────────────────────────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Projects</h4>
          <small className="text-muted">Manage and track your projects</small>
        </div>
        {isAdminOrManager && (
          <Button variant="primary" onClick={openCreate} style={{ borderRadius: 8 }}>
            + New Project
          </Button>
        )}
      </div>

      {/* ── Filters ────────────────────────────────────────────────────── */}
      <Row className="mb-3 g-2">
        <Col xs={12} md={6} lg={4}>
          <InputGroup>
            <InputGroup.Text>🔍</InputGroup.Text>
            <Form.Control
              placeholder="Search by name…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </InputGroup>
        </Col>
        <Col xs="auto">
          <Form.Select
            value={statusFilter}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ minWidth: 140 }}
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="archived">Archived</option>
          </Form.Select>
        </Col>
      </Row>

      {/* ── Table ──────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-3">
        <DataTable
          columns={columns}
          data={visible}
          pagination={pagination}
          onPageChange={setPage}
          loading={isLoading || isFetching}
          emptyMessage="No projects found."
        />
      </div>

      {/* ── Create Modal ───────────────────────────────────────────────── */}
      <Modal show={showCreate} onHide={() => setShowCreate(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>New Project</Modal.Title>
        </Modal.Header>
        <Modal.Body><ProjectForm /></Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCreate(false)}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmitCreate} disabled={creating}>
            {creating ? 'Creating…' : 'Create Project'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Edit Modal ─────────────────────────────────────────────────── */}
      <Modal show={!!editTarget} onHide={() => setEditTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Edit Project</Modal.Title>
        </Modal.Header>
        <Modal.Body><ProjectForm /></Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button variant="primary" onClick={handleSubmitEdit} disabled={updating}>
            {updating ? 'Saving…' : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Archive Confirm ─────────────────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!archiveTarget}
        title="Archive Project"
        message={`Archive "${archiveTarget?.name}"? No new time entries will be allowed.`}
        confirmLabel="Archive"
        confirmVariant="warning"
        loading={archiving}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </Container>
  );
};

export default ProjectsPage;
