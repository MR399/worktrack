import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Card, Form, Button, Alert, Spinner } from 'react-bootstrap';
import { useLoginMutation } from '../features/auth/authApi';
import { setCredentials } from '../features/auth/authSlice';

/**
 * Maps HTTP status codes from the API to user-facing messages.
 * Never exposes internal error details.
 */
const getErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred. Please try again.';
  const status = error.status ?? error.originalStatus;

  switch (status) {
    case 401:
      return 'Invalid email or password.';
    case 403:
      return 'Account deactivated. Contact your administrator.';
    case 423:
      return 'Account temporarily locked. Try again in 15 minutes.';
    case 429:
      return 'Too many login attempts. Please wait before trying again.';
    default:
      return 'An error occurred. Please try again later.';
  }
};

const LoginPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [login, { isLoading }] = useLoginMutation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);

  // ── Client-side validation ─────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    if (!email) {
      newErrors.email = 'Email is required.';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!password) {
      newErrors.password = 'Password is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError(null);

    if (!validate()) return;

    try {
      const result = await login({ email, password }).unwrap();
      const { accessToken, refreshToken, user } = result.data;

      // Store access token in Redux (memory only), refresh token in localStorage
      dispatch(setCredentials({ user, accessToken }));
      localStorage.setItem('refreshToken', refreshToken);

      navigate('/dashboard', { replace: true });
    } catch (err) {
      setApiError(getErrorMessage(err));
    }
  };

  return (
    <div
      className="min-vh-100 d-flex align-items-center"
      style={{ background: 'linear-gradient(135deg, #005EB8 0%, #003A7A 100%)' }}
    >
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={7} lg={5} xl={4}>
            {/* OCP Brand Header */}
            <div className="text-center mb-4">
              <div
                className="d-inline-flex align-items-center justify-content-center rounded-circle mb-3"
                style={{ width: 64, height: 64, background: 'rgba(255,255,255,0.15)' }}
              >
                <span style={{ fontSize: 28 }}>⏱</span>
              </div>
              <h1 className="text-white fw-bold mb-1" style={{ fontSize: '1.6rem', letterSpacing: '-0.5px' }}>
                WorkTrack
              </h1>
              <p className="text-white-50 mb-0" style={{ fontSize: '0.85rem' }}>
                OCP S.A. · Direction des Systèmes d'Information · Safi
              </p>
            </div>

            {/* Login Card */}
            <Card className="border-0 shadow-lg">
              <Card.Body className="p-4 p-md-5">
                <h2 className="fw-semibold mb-1" style={{ fontSize: '1.25rem', color: '#1a1a2e' }}>
                  Connexion
                </h2>
                <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
                  Entrez vos identifiants pour accéder à votre espace.
                </p>

                {apiError && (
                  <Alert variant="danger" className="py-2 px-3" style={{ fontSize: '0.875rem' }}>
                    {apiError}
                  </Alert>
                )}

                <Form noValidate onSubmit={handleSubmit}>
                  <Form.Group className="mb-3">
                    <Form.Label className="fw-medium" style={{ fontSize: '0.875rem' }}>
                      Adresse email
                    </Form.Label>
                    <Form.Control
                      type="email"
                      placeholder="vous@ocp.ma"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      isInvalid={!!errors.email}
                      disabled={isLoading}
                      autoComplete="email"
                      style={{ borderRadius: 8 }}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.email}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <Form.Group className="mb-4">
                    <Form.Label className="fw-medium" style={{ fontSize: '0.875rem' }}>
                      Mot de passe
                    </Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="••••••••"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      isInvalid={!!errors.password}
                      disabled={isLoading}
                      autoComplete="current-password"
                      style={{ borderRadius: 8 }}
                    />
                    <Form.Control.Feedback type="invalid">
                      {errors.password}
                    </Form.Control.Feedback>
                  </Form.Group>

                  <Button
                    type="submit"
                    className="w-100 fw-semibold"
                    disabled={isLoading}
                    style={{
                      background: '#005EB8',
                      border: 'none',
                      borderRadius: 8,
                      padding: '0.65rem',
                    }}
                  >
                    {isLoading ? (
                      <>
                        <Spinner
                          as="span"
                          animation="border"
                          size="sm"
                          role="status"
                          aria-hidden="true"
                          className="me-2"
                        />
                        Connexion en cours…
                      </>
                    ) : (
                      'Se connecter'
                    )}
                  </Button>
                </Form>
              </Card.Body>
            </Card>

            <p className="text-center text-white-50 mt-4 mb-0" style={{ fontSize: '0.75rem' }}>
              WorkTrack v1.0 · OCP S.A. DSI Safi · {new Date().getFullYear()}
            </p>
          </Col>
        </Row>
      </Container>
    </div>
  );
};

export default LoginPage;
