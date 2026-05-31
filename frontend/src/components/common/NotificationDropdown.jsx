import { Dropdown, Badge, Spinner } from 'react-bootstrap';
import {
  useGetNotificationsQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} from '../../features/notifications/notificationsApi';

const TYPE_ICON = {
  approval:   '✓',
  rejection:  '✗',
  assignment: '👤',
  system:     '🔔',
};

const relativeTime = (dateStr) => {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'à l\'instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h}h`;
  return `il y a ${Math.floor(h / 24)}j`;
};

const NotificationDropdown = () => {
  const { data, isLoading } = useGetNotificationsQuery(
    {},
    { pollingInterval: 30000 }   // auto-refresh every 30 s
  );
  const [markAsRead,    { isLoading: marking }]    = useMarkAsReadMutation();
  const [markAllAsRead, { isLoading: markingAll }] = useMarkAllAsReadMutation();

  // Handle both camelCase (API) and snake_case (raw DB) field names defensively
  const notifications = data?.data?.notifications ?? [];
  const unreadCount   = data?.data?.unreadCount   ?? 0;

  const handleItemClick = (n) => {
    if (!n.isRead && !marking) markAsRead(n.id);
  };

  return (
    <Dropdown align="end">
      <Dropdown.Toggle
        bsPrefix="btn"
        variant="link"
        className="p-1 position-relative text-dark"
        style={{ textDecoration: 'none', lineHeight: 1 }}
        aria-label="Notifications"
      >
        <span style={{ fontSize: 20 }}>🔔</span>
        {unreadCount > 0 && (
          <Badge
            bg="danger"
            pill
            style={{
              position: 'absolute', top: -4, right: -6,
              fontSize: '0.6rem', minWidth: 16, height: 16,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              pointerEvents: 'none',
            }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </Badge>
        )}
      </Dropdown.Toggle>

      <Dropdown.Menu style={{ width: 340, padding: 0, overflow: 'hidden' }}>

        {/* Header */}
        <div className="d-flex align-items-center justify-content-between px-3 py-2 border-bottom">
          <span className="fw-semibold" style={{ fontSize: '0.875rem' }}>
            Notifications
            {unreadCount > 0 && (
              <Badge bg="danger" pill className="ms-1" style={{ fontSize: '0.65rem' }}>
                {unreadCount}
              </Badge>
            )}
          </span>
          {unreadCount > 0 && (
            <button
              className="btn btn-link p-0"
              style={{ fontSize: '0.75rem', color: '#005EB8' }}
              disabled={markingAll}
              onClick={() => markAllAsRead()}
            >
              Tout marquer comme lu
            </button>
          )}
        </div>

        {/* Body — max 400px, scrollable */}
        <div style={{ maxHeight: 380, overflowY: 'auto' }}>
          {isLoading ? (
            <div className="text-center py-4">
              <Spinner animation="border" size="sm" variant="primary" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="text-center py-4 text-muted" style={{ fontSize: '0.85rem' }}>
              <div style={{ fontSize: 28 }}>🔕</div>
              <div className="mt-1">Aucune notification</div>
            </div>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                onClick={() => handleItemClick(n)}
                className="border-bottom"
                style={{
                  padding: '10px 14px',
                  cursor: n.isRead ? 'default' : 'pointer',
                  background: n.isRead ? 'transparent' : 'rgba(0,94,184,0.07)',
                  transition: 'background 0.15s',
                }}
              >
                <div className="d-flex align-items-start gap-2">
                  <span style={{ fontSize: 15, marginTop: 2, flexShrink: 0 }}>
                    {TYPE_ICON[n.type] ?? '🔔'}
                  </span>
                  <div className="flex-grow-1" style={{ minWidth: 0 }}>
                    <div style={{
                      fontSize: '0.8rem', color: '#1a1a2e', lineHeight: 1.4,
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                    }}>
                      {n.message}
                    </div>
                    <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>
                      {relativeTime(n.createdAt ?? n.created_at)}
                    </div>
                  </div>
                  {!n.isRead && (
                    <span style={{
                      width: 8, height: 8, borderRadius: '50%',
                      background: '#005EB8', flexShrink: 0, marginTop: 4,
                    }} />
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="text-center py-2 border-top" style={{ background: '#fafafa' }}>
          <a href="/notifications" style={{ fontSize: '0.78rem', color: '#005EB8', textDecoration: 'none' }}>
            Voir toutes les notifications →
          </a>
        </div>
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default NotificationDropdown;
