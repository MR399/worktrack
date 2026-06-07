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
import DataTable   from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';

const EMPTY_FORM = {
  name: '', description: '', startDate: '', endDate: '', managerId: '',
};

// ─── ProjectForm — OUTSIDE ProjectsPage to prevent remount on every keystroke ─
const ProjectForm = ({ form, setForm, formError, userRole, managers }) => (
  <>
    {formError && <Alert variant="danger" className="py-2">{formError}</Alert>}
    <Form.Group className="mb-3">
      <Form.Label>Nom du projet *</Form.Label>
      <Form.Control
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        placeholder="ex: Refonte du site web"
      />
    </Form.Group>
    <Form.Group className="mb-3">
      <Form.Label>Description</Form.Label>
      <Form.Control
        as="textarea" rows={2}
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
      />
    </Form.Group>
    <Row>
      <Col>
        <Form.Group className="mb-3">
          <Form.Label>Date de début *</Form.Label>
          <Form.Control
            type="date"
            value={form.startDate}
            onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
          />
        </Form.Group>
      </Col>
      <Col>
        <Form.Group className="mb-3">
          <Form.Label>Date de fin</Form.Label>
          <Form.Control
            type="date"
            value={form.endDate}
            min={form.startDate}
            onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
          />
        </Form.Group>
      </Col>
    </Row>
    {userRole === 'admin' && (
      <Form.Group className="mb-3">
        <Form.Label>Responsable *</Form.Label>
        <Form.Select
          value={form.managerId}
          onChange={(e) => setForm((f) => ({ ...f, managerId: e.target.value }))}
        >
          <option value="">— Sélectionner un responsable —</option>
          {managers.map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </Form.Select>
      </Form.Group>
    )}
  </>
);

// ─── Main ProjectsPage ────────────────────────────────────────────────────────
const ProjectsPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user     = useSelector(selectCurrentUser);

  const [page, setPage]         = useState(1);
  const [search, setSearch]     = useState('');
  const [statusFilter, setStatus] = useState('');

  const [showCreate, setShowCreate]       = useState(false);
  const [editTarget, setEditTarget]       = useState(null);
  const [archiveTarget, setArchiveTarget] = useState(null);

  const [form, setForm]         = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const isAdminOrManager = ['admin', 'manager'].includes(user?.role);

  const { data, isLoading, isFetching } = useGetProjectsQuery({
    page, pageSize: 20,
    ...(statusFilter && { status: statusFilter }),
  });

  const { data: usersData } = useGetUsersQuery(
    { role: 'manager', pageSize: 100 },
    { skip: user?.role !== 'admin' }
  );

  const [createProject, { isLoading: creating }]   = useCreateProjectMutation();
  const [updateProject, { isLoading: updating }]   = useUpdateProjectMutation();
  const [archiveProject, { isLoading: archiving }] = useArchiveProjectMutation();

  const projects   = data?.data?.projects   || [];
  const pagination = data?.data?.pagination;
  const managers   = usersData?.data?.users || [];

  const visible = search
    ? projects.filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    : projects;

  const openCreate = () => {
    setForm({ ...EMPTY_FORM, managerId: user?.role === 'manager' ? user.id : '' });
    setFormError('');
    setShowCreate(true);
  };

  const openEdit = (project) => {
    setForm({
      name:        project.name,
      description: project.description || '',
      startDate:   project.startDate?.split('T')[0] || '',
      endDate:     project.endDate?.split('T')[0]   || '',
      managerId:   project.managerId || '',
    });
    setFormError('');
    setEditTarget(project);
  };

  const validateForm = () => {
    if (!form.name.trim()) return 'Le nom du projet est requis.';
    if (!form.startDate)   return 'La date de début est requise.';
    if (form.endDate && form.endDate <= form.startDate)
      return 'La date de fin doit être postérieure à la date de début.';
    if (user?.role === 'admin' && !form.managerId)
      return 'Un responsable est requis.';
    return null;
  };

  const handleSubmitCreate = async () => {
    const err = validateForm();
    if (err) { setFormError(err); return; }
    try {
      await createProject(form).unwrap();
      dispatch(addToast({ message: 'Projet créé avec succès', variant: 'success' }));
      setShowCreate(false);
    } catch (e) {
      setFormError(e?.data?.message || 'Échec de la création du projet.');
    }
  };

  const handleSubmitEdit = async () => {
    const err = validateForm();
    if (err) { setFormError(err); return; }
    try {
      await updateProject({ id: editTarget.id, ...form }).unwrap();
      dispatch(addToast({ message: 'Projet mis à jour', variant: 'success' }));
      setEditTarget(null);
    } catch (e) {
      setFormError(e?.data?.message || 'Échec de la mise à jour.');
    }
  };

  const handleArchive = async () => {
    try {
      await archiveProject(archiveTarget.id).unwrap();
      dispatch(addToast({ message: `"${archiveTarget.name}" archivé`, variant: 'warning' }));
      setArchiveTarget(null);
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Archivage échoué', variant: 'danger' }));
      setArchiveTarget(null);
    }
  };

  const columns = [
    { key: 'name',       label: 'Nom du projet', sortable: true },
    { key: 'manager',    label: 'Responsable',   render: (_, row) => row.manager?.name || '—' },
    { key: 'startDate',  label: 'Début',         render: (v) => v?.split('T')[0] || '—', sortable: true },
    { key: 'status',     label: 'Statut',        render: (v) => <StatusBadge status={v} /> },
    { key: 'taskCount',  label: 'Tâches',        render: (v) => v ?? 0 },
    { key: 'totalHours', label: 'Heures approuvées', render: (v) => (v ?? 0).toFixed(1) },
    {
      key: '_actions', label: 'Actions',
      render: (_, row) => (
        <div className="d-flex gap-1">
          <Button size="sm" variant="outline-primary"
            onClick={() => navigate(`/projects/${row.id}`)}>
            Voir
          </Button>
          {isAdminOrManager && (
            <>
              <Button size="sm" variant="outline-secondary" onClick={() => openEdit(row)}>
                Modifier
              </Button>
              <Button size="sm" variant="outline-warning"
                disabled={row.status === 'archived'}
                onClick={() => setArchiveTarget(row)}>
                Archiver
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <Container fluid className="p-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Projets</h4>
          <small className="text-muted">Gérer et suivre vos projets</small>
        </div>
        {isAdminOrManager && (
          <Button variant="primary" onClick={openCreate} style={{ borderRadius: 8 }}>
            + Nouveau projet
          </Button>
        )}
      </div>

      <Row className="mb-3 g-2">
        <Col xs={12} md={6} lg={4}>
          <InputGroup>
            <InputGroup.Text>🔍</InputGroup.Text>
            <Form.Control
              placeholder="Rechercher par nom…"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
          </InputGroup>
        </Col>
        <Col xs="auto">
          <Form.Select value={statusFilter} style={{ minWidth: 140 }}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
            <option value="">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="archived">Archivé</option>
          </Form.Select>
        </Col>
      </Row>

      <div className="bg-white rounded-3 shadow-sm p-3">
        <DataTable
          columns={columns}
          data={visible}
          pagination={pagination}
          onPageChange={setPage}
          loading={isLoading || isFetching}
          emptyMessage="Aucun projet trouvé."
        />
      </div>

      {/* Create Modal */}
      <Modal show={showCreate} onHide={() => setShowCreate(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Nouveau projet</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <ProjectForm
            form={form} setForm={setForm}
            formError={formError} userRole={user?.role} managers={managers}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCreate(false)}>Annuler</Button>
          <Button variant="primary" onClick={handleSubmitCreate} disabled={creating}>
            {creating ? 'Création…' : 'Créer le projet'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit Modal */}
      <Modal show={!!editTarget} onHide={() => setEditTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Modifier le projet</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <ProjectForm
            form={form} setForm={setForm}
            formError={formError} userRole={user?.role} managers={managers}
          />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setEditTarget(null)}>Annuler</Button>
          <Button variant="primary" onClick={handleSubmitEdit} disabled={updating}>
            {updating ? 'Enregistrement…' : 'Sauvegarder'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Archive Confirm */}
      <ConfirmModal
        isOpen={!!archiveTarget}
        title="Archiver le projet"
        message={`Archiver "${archiveTarget?.name}" ? Aucune nouvelle saisie ne sera autorisée.`}
        confirmLabel="Archiver"
        confirmVariant="warning"
        loading={archiving}
        onConfirm={handleArchive}
        onCancel={() => setArchiveTarget(null)}
      />
    </Container>
  );
};

export default ProjectsPage;
