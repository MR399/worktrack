import { Component } from 'react';
import { Container, Card, Button } from 'react-bootstrap';

/**
 * React Error Boundary (class component — required for componentDidCatch).
 * Wrap page-level components to prevent a single page crash from taking down the whole app.
 *
 * Usage:
 *   <ErrorBoundary>
 *     <Suspense fallback={<CenteredSpinner />}>
 *       <SomePage />
 *     </Suspense>
 *   </ErrorBoundary>
 */
class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
    this.resetErrorBoundary = this.resetErrorBoundary.bind(this);
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // In production, send to error monitoring (e.g. Sentry)
    console.error('[ErrorBoundary] Caught error:', error, info.componentStack);
  }

  resetErrorBoundary() {
    this.setState({ hasError: false, error: null });
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <Container className="d-flex align-items-center justify-content-center" style={{ minHeight: '60vh' }}>
        <Card className="border-0 shadow-sm text-center" style={{ maxWidth: 480, width: '100%' }}>
          <Card.Body className="p-5">
            <div style={{ fontSize: 56, marginBottom: 16 }}>⚠️</div>
            <h5 className="fw-bold mb-2" style={{ color: '#1a1a2e' }}>Something went wrong</h5>
            <p className="text-muted mb-4" style={{ fontSize: '0.875rem' }}>
              An unexpected error occurred. The error has been logged.
              {this.props.showDetail && this.state.error && (
                <><br /><code style={{ fontSize: '0.75rem' }}>{this.state.error.message}</code></>
              )}
            </p>
            <div className="d-flex gap-2 justify-content-center">
              <Button
                variant="outline-secondary"
                size="sm"
                onClick={this.resetErrorBoundary}
              >
                Try again
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Reload page
              </Button>
            </div>
          </Card.Body>
        </Card>
      </Container>
    );
  }
}

export default ErrorBoundary;
