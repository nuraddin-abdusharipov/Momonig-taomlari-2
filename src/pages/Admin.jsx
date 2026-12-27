import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, orderBy, onSnapshot, query } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import { db } from '../utils/firebase';
import { buildMonthlyStats } from '../utils/stats';
import RevenueChart from '../components/RevenueChart';

const FILTERS = ['Barchasi', 'Yangi', 'Tayyorlanmoqda', 'Yetkazilyapti', 'Olib ketish mumkin', 'Tugatilgan'];

export default function Admin() {
  const [orders, setOrders] = useState([]);
  const [filter, setFilter] = useState('Barchasi');
  const [error, setError] = useState(
    db ? '' : 'Firebase ulanmagan. Netlify’dagi VITE_FIREBASE_* o‘zgaruvchilarini tekshiring.',
  );
  const [loading, setLoading] = useState(Boolean(db));
  const navigate = useNavigate();

  useEffect(() => {
    if (!db) return undefined;

    const ordersQuery = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    return onSnapshot(
      ordersQuery,
      (snapshot) => {
        setOrders(
          snapshot.docs.map((item) => ({
            ...item.data(),
            docId: item.id,
            id: item.id,
          })),
        );
        setError('');
        setLoading(false);
      },
      (snapshotError) => {
        console.error('Admin buyurtmalarini olish xatosi:', snapshotError);
        setError(snapshotError.message || 'Buyurtmalarni yuklab bo‘lmadi.');
        setLoading(false);
      },
    );
  }, []);

  const stats = useMemo(() => buildMonthlyStats(orders, 6), [orders]);
  const filtered = filter === 'Barchasi' ? orders : orders.filter((order) => order.status === filter);

  return (
    <div className="page fade-in">
      <button type="button" className="btn-back" onClick={() => navigate('/profile')}>
        <ArrowLeft size={18} /> Orqaga
      </button>
      <h2>Admin panel</h2>
      {error && <div className="info-box error-box">{error}</div>}
      <div className="stats-kpi-grid">
        <div className="kpi-card">
          <span className="muted">Shu oy tushumi</span>
          <strong>{stats.currentMonthRevenue.toLocaleString()} so‘m</strong>
          <small className={stats.growthPercent >= 0 ? 'growth-up' : 'growth-down'}>
            {stats.growthPercent > 0 ? '+' : ''}
            {stats.growthPercent}% o‘tgan oyga nisbatan
          </small>
        </div>
        <div className="kpi-card">
          <span className="muted">O‘tgan oy tushumi</span>
          <strong>{stats.prevMonthRevenue.toLocaleString()} so‘m</strong>
          <small className="muted">Tugatilgan: {stats.completedTotalCount} ta</small>
        </div>
      </div>
      <RevenueChart data={stats.buckets} />
      <div className="filter-scroll">
        {FILTERS.map((item) => (
          <button
            key={item}
            type="button"
            className={`filter-pill ${filter === item ? 'active' : ''}`}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>
      {loading ? (
        <p className="muted">Buyurtmalar yuklanmoqda...</p>
      ) : filtered.length === 0 ? (
        <p className="muted">Bu bo‘limda buyurtmalar yo‘q.</p>
      ) : (
        <div className="order-list">
          {filtered.map((order) => (
            <button
              type="button"
              key={order.docId}
              className="order-card slide-up admin-order-button"
              onClick={() => navigate(`/admin/orders/${encodeURIComponent(order.docId)}`)}
            >
              <div className="order-card-top">
                <strong>#{order.orderId || order.docId}</strong>
                <span className={`status-badge status-${String(order.status || 'Yangi').replace(/\s+/g, '-')}`}>
                  {order.status || 'Yangi'}
                </span>
              </div>
              <p className="muted">
                {order.customerName || 'Noma’lum mijoz'} • {order.type === 'delivery' ? 'Yetkazish' : 'Olib ketish'}
              </p>
              <strong>{Number(order.total || 0).toLocaleString()} so‘m</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
