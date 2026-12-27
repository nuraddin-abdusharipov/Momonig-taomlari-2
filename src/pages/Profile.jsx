import { useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';

export default function Profile({ user, isAdmin }) {
  const navigate = useNavigate();

  return (
    <div className="page fade-in">
      <h2>Profil</h2>
      <div className="profile-card">
        {user?.photo_url ? (
          <img src={user.photo_url} alt={user.first_name || 'Profil'} className="avatar" />
        ) : (
          <div className="avatar avatar-fallback">
            {(user?.first_name || 'M')[0].toUpperCase()}
          </div>
        )}
        <h3>
          {user?.first_name || 'Mehmon'} {user?.last_name || ''}
        </h3>
        {user?.username && <p className="muted">@{user.username}</p>}
        <p className="tg-id">
          {user?.isGuest ? 'Test rejimi (Telegram ID aniqlanmadi)' : `Telegram ID: ${user?.id ?? '—'}`}
        </p>

        {isAdmin && (
          <button className="btn-primary" onClick={() => navigate('/admin')}>
            <ShieldCheck size={18} /> Admin panelga o‘tish
          </button>
        )}
      </div>
    </div>
  );
}
