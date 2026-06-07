import { useState } from 'react';
import {
  Container, Tabs, Tab, Button, Modal, Form,
  Alert, Row, Col, Badge,
} from 'react-bootstrap';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser } from '../features/auth/authSlice';
import { addToast } from '../features/ui/uiSlice';
import {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useDeactivateUserMutation,
} from '../features/users/usersApi';
import { useGetAuditLogsQuery } from '../features/auditLogs/auditLogsApi';
import DataTable    from '../components/common/DataTable';
import StatusBadge  from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';

const EMPTY_USER = { name: '', email: '', password: '', role: 'employee', department: '' };
const ROLES      = ['employee', 'manager', 'admin'];

const ACTION_BADGE = {
  CREATE:  'primary',
  UPDATE:  'warning',
  DELETE:  'danger',
  APPROVE: 'success',
  REJECT:  'danger',
  LOGIN:   'info',
  LOGOUT:  'secondary',
};

const fmtDate = (d) =>
  d ? new Date(d).toLocaleString('fr-FR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  }) : '—';

// ─── UserForm — OUTSIDE AdminPanel to prevent remount on every keystroke ──────
const UserForm = ({ isCreate, form, setForm, formError }) => (
  <>
    {formError && <Alert variant="danger" className="py-2 small">{formError}</Alert>}
    <Row className="g-2">
      <Col md={6}>
        <Form.Group>
          <Form.Label className="small fw-medium">Nom complet *</Form.Label>
          <Form.Control
            size="sm"
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          />
        </Form.Group>
      </Col>
      <Col md={6}>
        <Form.Group>
          <Form.Label className="small fw-medium">Email *</Form.Label>
          <Form.Control
            type="email"
            size="sm"
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
          />
        </Form.Group>
      </Col>
      {isCreate && (
        <Col md={12}>
          <Form.Group>
            <Form.Label className="small fw-medium">Mot de passe *</Form.Label>
            <Form.Control
              type="password"
              size="sm"
              value={form.password}
              placeholder="Min 8 car., 1 majuscule, 1 chiffre"
              onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
            />
          </Form.Group>
        </Col>
      )}
      <Col md={6}>
        <Form.Group>
          <Form.Label className="small fw-medium">Rôle</Form.Label>
          <Form.Select
            size="sm"
            value={form.role}
            onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
          >
            {ROLES.map((r) => (
              <option key={r} value={r} style={{ textTransform: 'capitalize' }}>{r}</option>
            ))}
          </Form.Select>
        </Form.Group>
      </Col>
      <Col md={6}>
        <Form.Group>
          <Form.Label className="small fw-medium">Département</Form.Label>
          <Form.Control
            size="sm"
            value={form.department}
            placeholder="ex: DSI, Finance…"
            onChange={(e) => setForm((f) => ({ ...f, department: e.target.value }))}
          />
        </Form.Group>
      </Col>
    </Row>
  </>
);

// ─── Audit Log sub-component ──────────────────────────────────────────────────
const AuditLogTab = ({ allUsers }) => {
  const [page, setPage]           = useState(1);
  const [filters, setFilters]     = useState({
    actorId: '', entityType: '', action: '', startDate: '', endDate: '',
  });
  const [applied, setApplied]     = useState({});
  const [changesEntry, setChanges] = useState(null);

  const params = {
    page, pageSize: 20,
    ...Object.fromEntries(Object.entries(applied).filter(([, v]) => v)),
  };
  const { data, isLoading } = useGetAuditLogsQuery(params);
  const logs       = data?.data?.logs       ?? [];
  const pagination = data?.data?.pagination ?? {};

  const applyFilters = () => { setApplied({ ...filters }); setPage(1); };
  const resetFilters = () => {
    const empty = { actorId: '', entityType: '', action: '', startDate: '', endDate: '' };
    setFilters(empty); setApplied({}); setPage(1);
  };

  const columns = [
    { key: 'created_at', label: 'Date/Heure',   render: (v) => fmtDate(v) },
    { key: 'actor',      label: 'Acteur',        render: (_, r) => r.actor?.name ?? 'Système' },
    { key: 'action',     label: 'Action',
      render: (v) => (
        <Badge bg={ACTION_BADGE[v] ?? 'secondary'} style={{ fontSize: '0.68rem' }}>{v}</Badge>
      ),
    },
    { key: 'entityType', label: 'Entité' },
    { key: 'entityId',   label: 'ID' },
    { key: 'ipAddress',  label: 'IP',            render: (v) => v ?? '—' },
    { key: 'changes',    label: 'Modifications',
      render: (v) => v
        ? <Button size="sm" variant="outline-secondary"
            style={{ fontSize: '0.7rem', padding: '1px 6px' }}
            onClick={() => setChanges(v)}>Voir</Button>
        : '—',
    },
  ];

  return (
    <>
      <Row className="g-2 mb-3 align-items-end">
        <Col xs={12} sm={6} md={3}>
          <Form.Select size="sm" value={filters.actorId}
            onChange={(e) => setFilters({ ...filters, actorId: e.target.value })}>
            <option value="">Tous les acteurs</option>
            {allUsers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </Form.Select>
        </Col>
        <Col xs={6} sm={4} md={2}>
          <Form.Select size="sm" value={filters.entityType}
            onChange={(e) => setFilters({ ...filters, entityType: e.target.value })}>
            <option value="">Toutes entités</option>
            {['User','Project','Task','TimeEntry','ApprovalRequest','ProjectMember']
              .map((e) => <option key={e} value={e}>{e}</option>)}
          </Form.Select>
        </Col>
        <Col xs={6} sm={4} md={2}>
          <Form.Select size="sm" value={filters.action}
            onChange={(e) => setFilters({ ...filters, action: e.target.value })}>
            <option value="">Toutes actions</option>
            {Object.keys(ACTION_BADGE).map((a) => <option key={a} value={a}>{a}</option>)}
          </Form.Select>
        </Col>
        <Col xs={6} sm={4} md={2}>
          <Form.Control size="sm" type="date" value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })} />
        </Col>
        <Col xs={6} sm={4} md={2}>
          <Form.Control size="sm" type="date" value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })} />
        </Col>
        <Col xs={12} sm="auto" className="d-flex gap-2">
          <Button size="sm" style={{ background: '#005EB8', border: 'none' }}
            onClick={applyFilters}>Filtrer</Button>
          <Button size="sm" variant="outline-secondary" onClick={resetFilters}>Reset</Button>
        </Col>
      </Row>

      <DataTable
        columns={columns}
        data={logs}
        pagination={pagination}
        onPageChange={setPage}
        loading={isLoading}
        emptyMessage="Aucune entrée dans le journal d'audit."
      />

      <Modal show={!!changesEntry} onHide={() => setChanges(null)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>
            Détail des modifications
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Row>
            <Col>
              <div className="small fw-semibold text-muted mb-1">Avant</div>
              <pre style={{ background: '#f8f9fa', borderRadius: 6, padding: 12,
                fontSize: '0.75rem', maxHeight: 300, overflow: 'auto' }}>
                {JSON.stringify(changesEntry?.before ?? {}, null, 2)}
              </pre>
            </Col>
            <Col>
              <div className="small fw-semibold text-muted mb-1">Après</div>
              <pre style={{ background: '#f8f9fa', borderRadius: 6, padding: 12,
                fontSize: '0.75rem', maxHeight: 300, overflow: 'auto' }}>
                {JSON.stringify(changesEntry?.after ?? changesEntry, null, 2)}
              </pre>
            </Col>
          </Row>
        </Modal.Body>
      </Modal>
    </>
  );
};

// ─── Main AdminPanel ──────────────────────────────────────────────────────────
const AdminPanel = () => {
  const dispatch    = useDispatch();
  const currentUser = useSelector(selectCurrentUser);

  const [page, setPage]             = useState(1);
  const [roleFilter, setRoleFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deactivateTarget, setDeactivateTarget] = useState(null);
  const [form, setForm]         = useState(EMPTY_USER);
  const [formError, setFormError] = useState('');

  const { data, isLoading, isFetching } = useGetUsersQuery({
    page, pageSize: 20,
    ...(roleFilter && { role: roleFilter }),
  });
  const [createUser,     { isLoading: creating }]     = useCreateUserMutation();
  const [updateUser,     { isLoading: updating }]     = useUpdateUserMutation();
  const [deactivateUser, { isLoading: deactivating }] = useDeactivateUserMutation();

  const users      = data?.data?.users      ?? [];
  const pagination = data?.data?.pagination ?? {};

  const { data: allUsersData } = useGetUsersQuery({ pageSize: 200 });
  const allUsers = allUsersData?.data?.users ?? [];

  const openCreate = () => { setForm(EMPTY_USER); setFormError(''); setShowCreate(true); };
  const openEdit   = (u) => {
    setForm({ name: u.name, email: u.email, password: '', role: u.role, department: u.department ?? '' });
    setFormError('');
    setEditTarget(u);
  };

  const validateForm = (isCreate) => {
    if (!form.name.trim()) return 'Le nom est requis.';
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      return 'Email valide requis.';
    if (isCreate) {
      if (!form.password)               return 'Le mot de passe est requis.';
      if (form.password.length < 8)     return 'Minimum 8 caractères.';
      if (!/[A-Z]/.test(form.password)) return 'Au moins 1 majuscule.';
      if (!/\d/.test(form.password))    return 'Au moins 1 chiffre.';
    }
    return null;
  };

  const handleCreate = async () => {
    const err = validateForm(true);
    if (err) { setFormError(err); return; }
    try {
      await createUser(form).unwrap();
      dispatch(addToast({ message: `Utilisateur ${form.name} créé`, variant: 'success' }));
      setShowCreate(false);
    } catch (e) {
      setFormError(e?.data?.message || 'Échec de la création.');
    }
  };

  const handleUpdate = async () => {
    const err = validateForm(false);
    if (err) { setFormError(err); return; }
    try {
      await updateUser({
        id: editTarget.id,
        name: form.name, email: form.email,
        role: form.role, department: form.department,
      }).unwrap();
      dispatch(addToast({ message: 'Utilisateur mis à jour', variant: 'success' }));
      setEditTarget(null);
    } catch (e) {
      setFormError(e?.data?.message || 'Échec de la mise à jour.');
    }
  };

  const handleDeactivate = async () => {
    try {
      await deactivateUser(deactivateTarget.id).unwrap();
      dispatch(addToast({ message: `${deactivateTarget.name} désactivé`, variant: 'warning' }));
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Désactivation échouée', variant: 'danger' }));
    } finally {
      setDeactivateTarget(null);
    }
  };

  const columns = [
    { key: 'name',       label: 'Nom complet', sortable: true },
    { key: 'email',      label: 'Email' },
    { key: 'role',       label: 'Rôle',
      render: (v) => (
        <Badge
          bg={{ admin: 'danger', manager: 'warning', employee: 'primary' }[v] ?? 'secondary'}
          text={v === 'manager' ? 'dark' : 'white'}
          style={{ fontSize: '0.7rem', textTransform: 'capitalize' }}
        >{v}</Badge>
      ),
    },
    { key: 'department',  label: 'Département',        render: (v) => v || '—' },
    { key: 'isActive',    label: 'Statut',
      render: (v) => <StatusBadge status={v ? 'active' : 'archived'} label={v ? 'Actif' : 'Désactivé'} />,
    },
    { key: 'lastLoginAt', label: 'Dernière connexion', render: (v) => fmtDate(v) },
    { key: '_actions',    label: '',
      render: (_, row) => (
        <div className="d-flex gap-1">
          <Button size="sm" variant="outline-secondary"
            style={{ fontSize: '0.72rem', padding: '2px 8px' }}
            onClick={() => openEdit(row)}>
            Modifier
          </Button>
          <Button size="sm" variant="outline-danger"
            style={{ fontSize: '0.72rem', padding: '2px 8px' }}
            disabled={!row.isActive || row.id === currentUser?.id}
            title={row.id === currentUser?.id ? 'Impossible de désactiver votre propre compte' : ''}
            onClick={() => setDeactivateTarget(row)}>
            Désactiver
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Container fluid className="p-4">
      <h4 className="fw-bold mb-1" style={{ color: '#1a1a2e' }}>Administration</h4>
      <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
        Gestion des utilisateurs et journal d'activité système
      </p>

      <div className="bg-white rounded-3 shadow-sm p-4">
        <Tabs defaultActiveKey="users" className="mb-3">

          <Tab eventKey="users" title="Utilisateurs">
            <div className="d-flex align-items-center justify-content-between mb-3 flex-wrap gap-2">
              <Form.Select size="sm" value={roleFilter} style={{ width: 'auto' }}
                onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}>
                <option value="">Tous les rôles</option>
                {ROLES.map((r) => (
                  <option key={r} value={r} style={{ textTransform: 'capitalize' }}>{r}</option>
                ))}
              </Form.Select>
              <Button size="sm" onClick={openCreate}
                style={{ background: '#005EB8', border: 'none', borderRadius: 8 }}>
                + Nouvel utilisateur
              </Button>
            </div>
            <DataTable columns={columns} data={users} pagination={pagination}
              onPageChange={setPage} loading={isLoading || isFetching}
              emptyMessage="Aucun utilisateur trouvé." />
          </Tab>

          <Tab eventKey="audit" title="Journal d'audit">
            <AuditLogTab allUsers={allUsers} />
          </Tab>
        </Tabs>
      </div>

      {/* Create modal */}
      <Modal show={showCreate} onHide={() => setShowCreate(false)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Nouvel utilisateur</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <UserForm isCreate form={form} setForm={setForm} formError={formError} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>Annuler</Button>
          <Button size="sm" onClick={handleCreate} disabled={creating}
            style={{ background: '#005EB8', border: 'none' }}>
            {creating ? 'Création…' : 'Créer'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* Edit modal */}
      <Modal show={!!editTarget} onHide={() => setEditTarget(null)} centered size="lg">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>
            Modifier — {editTarget?.name}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <UserForm isCreate={false} form={form} setForm={setForm} formError={formError} />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" size="sm" onClick={() => setEditTarget(null)}>Annuler</Button>
          <Button size="sm" onClick={handleUpdate} disabled={updating}
            style={{ background: '#005EB8', border: 'none' }}>
            {updating ? 'Enregistrement…' : 'Enregistrer'}
          </Button>
        </Modal.Footer>
      </Modal>

      <ConfirmModal
        isOpen={!!deactivateTarget}
        title="Désactiver l'utilisateur"
        message={`Désactiver ${deactivateTarget?.name} ? Cet utilisateur ne pourra plus se connecter.`}
        confirmLabel="Désactiver"
        confirmVariant="danger"
        loading={deactivating}
        onConfirm={handleDeactivate}
        onCancel={() => setDeactivateTarget(null)}
      />
    </Container>
  );
};

export default AdminPanel;
