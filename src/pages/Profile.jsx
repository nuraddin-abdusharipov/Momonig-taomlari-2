import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import {
  AtSign,
  Check,
  ChevronRight,
  ClipboardList,
  Copy,
  Globe,
  Hash,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { db } from '../utils/firebase';

const LANG_LABELS = {
  uz: 'O‘zbekcha',
  ru: 'Русский',
  en: 'English',
};

export default function Profile({ user, isAdmin }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [orderStats, setOrderStats] = useState({
    total: 0,
    active: 0,
    spent: 0,
  });

  useEffect(() => {
    if (!db || !user?.id || user?.isGuest) return undefined;

    const q = query(collection(db, 'orders'), where('userId', '==', String(user.id)));
    return onSnapshot(
      q,
      (snapshot) => {
        let active = 0;
        let spent = 0;
        snapshot.docs.forEach((docSnap) => {
          const data = docSnap.data();
          if (data.status !== 'Tugatilgan') active += 1;
          spent += Number(data.total || 0);
        });
        setOrderStats({
          total: snapshot.size,
          active,
          spent,
        });
      },
      (err) => {
        console.warn('Profil statistikasi yuklanmadi:', err);
      },
    );
  }, [user?.id, user?.isGuest]);

  const handleCopyId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(String(user.id));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const fullName = `${user?.first_name || 'Mehmon'} ${user?.last_name || ''}`.trim();
  const langCode = String(user?.language_code || 'uz').toLowerCase();
  const langLabel = LANG_LABELS[langCode] || langCode.toUpperCase();
  const roleLabel = isAdmin ? 'Administrator' : user?.isGuest ? 'Test rejimi' : 'Tasdiqlangan mijoz';
  const roleClass = isAdmin ? 'admin' : user?.isGuest ? 'guest' : '';

  return (
    <div className="page fade-in">
      <h2>Profil</h2>

      <div className="od-stack" style={{ marginTop: 12 }}>
        {/* Hero karta */}
        <div className="pf-hero slide-up">
          <div className="pf-avatar-ring">
            {user?.photo_url ? (
              <img src={user.photo_url} alt={fullName} className="avatar" />
            ) : (
              <div className="avatar avatar-fallback">
                {(user?.first_name || 'M')[0].toUpperCase()}
              </div>
            )}
          </div>
          <h3 className="pf-name">{fullName}</h3>
          {user?.username && <p className="pf-username">@{user.username}</p>}
          <span className={`pf-role-badge ${roleClass}`}>
            {isAdmin ? <ShieldCheck size={14} /> : <Sparkles size={14} />}
            {roleLabel}
          </span>
        </div>

        {/* Buyurtma statistikasi */}
        {!user?.isGuest && (
          <div className="pf-stats-grid slide-up">
            <div className="pf-stat-card">
              <strong>{orderStats.total}</strong>
              <span>Buyurtmalar</span>
            </div>
            <div className="pf-stat-card">
              <strong>{orderStats.active}</strong>
              <span>Faol</span>
            </div>
            <div className="pf-stat-card">
              <strong>
                {orderStats.spent >= 1000000
                  ? `${(orderStats.spent / 1000000).toFixed(1)}M`
                  : orderStats.spent >= 1000
                    ? `${Math.round(orderStats.spent / 1000)}k`
                    : orderStats.spent}
              </strong>
              <span>Jami (so‘m)</span>
            </div>
          </div>
        )}

        {/* Admin panel tugmasi */}
        {isAdmin && (
          <button
            type="button"
            className="btn-primary pf-admin-btn slide-up"
            onClick={() => navigate('/admin')}
          >
            <ShieldCheck size={18} /> Admin panelga o‘tish
          </button>
        )}

        {/* Hisob ma'lumotlari */}
        <div className="od-card slide-up">
          <div className="od-section-title">
            <User size={16} />
            <span>Hisob ma’lumotlari</span>
          </div>

          <div className="od-info-list">
            <div className="od-info-row">
              <div className="od-info-icon"><Hash size={15} /></div>
              <div className="pf-copy-row">
                <div className="od-info-content">
                  <small>Telegram ID</small>
                  <strong>{user?.isGuest ? 'Aniqlanmadi' : user?.id ?? '—'}</strong>
                </div>
                {!user?.isGuest && user?.id != null && (
                  <button type="button" className="pf-copy-btn" onClick={handleCopyId}>
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? 'Nusxalandi' : 'Nusxa'}
                  </button>
                )}
              </div>
            </div>

            <div className="od-info-row">
              <div className="od-info-icon"><AtSign size={15} /></div>
              <div className="od-info-content">
                <small>Foydalanuvchi nomi</small>
                <strong>{user?.username ? `@${user.username}` : 'Kiritilmagan'}</strong>
              </div>
            </div>

            <div className="od-info-row">
              <div className="od-info-icon"><Globe size={15} /></div>
              <div className="od-info-content">
                <small>Ilova tili</small>
                <strong>{langLabel}</strong>
              </div>
            </div>

            <div className="od-info-row">
              <div className="od-info-icon"><ShieldCheck size={15} /></div>
              <div className="od-info-content">
                <small>Hisob holati</small>
                <strong>{roleLabel}</strong>
              </div>
            </div>
          </div>
        </div>

        {/* Tezkor bo'limlar */}
        <div className="od-card slide-up">
          <div className="od-section-title">
            <Sparkles size={16} />
            <span>Tezkor bo‘limlar</span>
          </div>

          <div className="pf-menu-list">
            <button type="button" className="pf-menu-item" onClick={() => navigate('/my-orders')}>
              <div className="od-info-icon"><ClipboardList size={15} /></div>
              <span>Mening buyurtmalarim</span>
              <ChevronRight size={17} className="pf-chevron" />
            </button>

            <button type="button" className="pf-menu-item" onClick={() => navigate('/cart')}>
              <div className="od-info-icon"><ShoppingBag size={15} /></div>
              <span>Savatcha</span>
              <ChevronRight size={17} className="pf-chevron" />
            </button>

            <button type="button" className="pf-menu-item" onClick={() => navigate('/')}>
              <div className="od-info-icon"><UtensilsCrossed size={15} /></div>
              <span>Menyuga qaytish</span>
              <ChevronRight size={17} className="pf-chevron" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
