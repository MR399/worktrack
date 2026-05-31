import { Container, Card, Badge, Spinner, Button } from 'react-bootstrap';
import {
  useGetNotificationsQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} from '../features/notifications/notificationsApi';

const TYPE_ICON = { approval: '✓', rejection: '✗', assignment: '👤', system: '🔔' };

const relativeTime = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h}h`;
  return `il y a ${Math.floor(h / 24)}j`;
};

const NotificationsPage = () => {
  const { data, isLoading }   = useGetNotificationsQuery({ pageSize: 50 });
  const [markAsRead]          = useMarkAsReadMutation();
  const [markAllAsRead, { isLoading: markingAll }] = useMarkAllAsReadMutation();

  const notifications = data?.data?.notifications ?? [];
  const unreadCount   = data?.data?.unreadCount   ?? 0;

  return (
    <Container fluid className="py-4" style={{ maxWidth: 680 }}>
      <div className="d-flex align-items-center justify-content-between mb-4">
        <h2 className="fw-bold mb-0" style={{ fontSize: '1.3rem', color: '#1a1a2e' }}>
          Notifications
          {unreadCount > 0 && (
            <Badge bg="danger" pill className="ms-2" style={{ fontSize: '0.7rem' }}>
              {unreadCount}
            </Badge>
          )}
        </h2>
        {unreadCount > 0 && (
          <Button variant="outline-primary" size="sm" onClick={() => markAllAsRead()}
            disabled={markingAll} style={{ fontSize: '0.8rem', borderRadius: 8 }}>
            Tout marquer comme lu
          </Button>
        )}
      </div>

      <Card className="border-0 shadow-sm" style={{ overflow: 'hidden' }}>
        {isLoading ? (
          <div className="text-center py-5"><Spinner animation="border" variant="primary" /></div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-5 text-muted">
            <div style={{ fontSize: 40 }}>🔕</div>
            <p className="mt-2 small">Aucune notification</p>
          </div>
        ) : notifications.map((n, i) => (
          <div key={n.id}
            onClick={() => { if (!n.isRead) markAsRead(n.id); }}
            className={i < notifications.length - 1 ? 'border-bottom' : ''}
            style={{
              padding: '14px 20px',
              cursor: n.isRead ? 'default' : 'pointer',
              background: n.isRead ? '#fff' : 'rgba(0,94,184,0.06)',
            }}
          >
            <div className="d-flex align-items-start gap-3">
              <span style={{ fontSize: 18, marginTop: 2 }}>
                {TYPE_ICON[n.type] ?? '🔔'}
              </span>
              <div className="flex-grow-1">
                <div style={{ fontSize: '0.875rem', color: '#1a1a2e', lineHeight: 1.5 }}>
                  {n.message}
                </div>
                <div className="text-muted mt-1" style={{ fontSize: '0.75rem' }}>
                  {relativeTime(n.createdAt ?? n.created_at)}
                </div>
              </div>
              {!n.isRead && (
                <span style={{
                  width: 9, height: 9, borderRadius: '50%',
                  background: '#005EB8', flexShrink: 0, marginTop: 5,
                }} />
              )}
            </div>
          </div>
        ))}
      </Card>
    </Container>
  );
};

export default NotificationsPage;
