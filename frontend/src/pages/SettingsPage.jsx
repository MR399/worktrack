import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Container, Card, Row, Col, Form, Button, Alert, Badge } from 'react-bootstrap';
import { selectCurrentUser } from '../features/auth/authSlice';
import { useChangePasswordMutation } from '../features/auth/authApi';
import { addToast } from '../features/ui/uiSlice';

const PASSWORD_RE = /^(?=.*[A-Z])(?=.*\d).{8,}$/;

const ROLE_LABEL   = { admin: 'Administrateur', manager: 'Responsable', employee: 'Employé' };
const ROLE_VARIANT = { admin: 'danger', manager: 'warning', employee: 'primary' };

const SettingsPage = () => {
  const dispatch = useDispatch();
  const user     = useSelector(selectCurrentUser);
  const [changePassword, { isLoading }] = useChangePasswordMutation();

  const [form, setForm]     = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((err) => ({ ...err, [field]: undefined, general: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.currentPassword)
      e.currentPassword = 'Mot de passe actuel requis';
    if (!PASSWORD_RE.test(form.newPassword))
      e.newPassword = 'Minimum 8 caractères, 1 majuscule, 1 chiffre';
    if (form.newPassword && form.newPassword === form.currentPassword)
      e.newPassword = 'Le nouveau mot de passe doit être différent de l\'actuel';
    if (form.confirmPassword !== form.newPassword)
      e.confirmPassword = 'Les mots de passe ne correspondent pas';
    return e;
  };

  const handleSubmit = async () => {
    const e = validate();
    if (Object.keys(e).length) { setErrors(e); return; }

    try {
      await changePassword({
        currentPassword: form.currentPassword,
        newPassword:     form.newPassword,
      }).unwrap();

      dispatch(addToast({ message: 'Mot de passe mis à jour avec succès', variant: 'success' }));
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setErrors({});
    } catch (err) {
      if (err?.status === 401 || err?.data?.message?.toLowerCase().includes('current')) {
        setErrors({ currentPassword: 'Mot de passe actuel incorrect' });
      } else {
        setErrors({ general: err?.data?.message || 'Erreur lors de la mise à jour' });
      }
    }
  };

  return (
    <Container fluid className="py-4" style={{ maxWidth: 680 }}>
      <h2 className="fw-bold mb-4" style={{ fontSize: '1.3rem', color: '#1a1a2e' }}>
        Paramètres du compte
      </h2>

      {/* ── Profile card (read-only) ──────────────────────────────── */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Header className="bg-white border-bottom fw-semibold" style={{ fontSize: '0.9rem' }}>
          Informations du profil
        </Card.Header>
        <Card.Body className="p-4">
          <Row className="g-3">
            <Col sm={6}>
              <div className="text-muted small">Nom complet</div>
              <div className="fw-medium">{user?.name}</div>
            </Col>
            <Col sm={6}>
              <div className="text-muted small">Email</div>
              <div className="fw-medium">{user?.email}</div>
            </Col>
            <Col sm={6}>
              <div className="text-muted small">Rôle</div>
              <Badge bg={ROLE_VARIANT[user?.role] || 'secondary'} style={{ fontSize: '0.75rem' }}>
                {ROLE_LABEL[user?.role] || user?.role}
              </Badge>
            </Col>
            <Col sm={6}>
              <div className="text-muted small">Département</div>
              <div className="fw-medium">{user?.department || '—'}</div>
            </Col>
            {user?.lastLoginAt && (
              <Col sm={12}>
                <div className="text-muted small">Dernière connexion</div>
                <div className="fw-medium">
                  {new Date(user.lastLoginAt).toLocaleString('fr-MA', {
                    dateStyle: 'medium', timeStyle: 'short',
                  })}
                </div>
              </Col>
            )}
          </Row>
        </Card.Body>
      </Card>

      {/* ── Change password card ──────────────────────────────────── */}
      <Card className="border-0 shadow-sm">
        <Card.Header className="bg-white border-bottom fw-semibold" style={{ fontSize: '0.9rem' }}>
          Changer le mot de passe
        </Card.Header>
        <Card.Body className="p-4">
          {errors.general && (
            <Alert variant="danger" className="py-2 small">{errors.general}</Alert>
          )}

          <Form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}>
            <Form.Group className="mb-3">
              <Form.Label className="small fw-medium">Mot de passe actuel</Form.Label>
              <Form.Control
                type="password"
                size="sm"
                value={form.currentPassword}
                onChange={set('currentPassword')}
                isInvalid={!!errors.currentPassword}
                autoComplete="current-password"
              />
              <Form.Control.Feedback type="invalid">
                {errors.currentPassword}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label className="small fw-medium">Nouveau mot de passe</Form.Label>
              <Form.Control
                type="password"
                size="sm"
                value={form.newPassword}
                onChange={set('newPassword')}
                isInvalid={!!errors.newPassword}
                placeholder="Min 8 car., 1 majuscule, 1 chiffre"
                autoComplete="new-password"
              />
              <Form.Control.Feedback type="invalid">
                {errors.newPassword}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="small fw-medium">Confirmer le nouveau mot de passe</Form.Label>
              <Form.Control
                type="password"
                size="sm"
                value={form.confirmPassword}
                onChange={set('confirmPassword')}
                isInvalid={!!errors.confirmPassword}
                autoComplete="new-password"
              />
              <Form.Control.Feedback type="invalid">
                {errors.confirmPassword}
              </Form.Control.Feedback>
            </Form.Group>

            <Button
              type="submit"
              disabled={isLoading}
              style={{ background: '#005EB8', border: 'none', borderRadius: 8 }}
            >
              {isLoading ? 'Enregistrement…' : 'Mettre à jour'}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </Container>
  );
};

export default SettingsPage;
