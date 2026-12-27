import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '../utils/firebase';

export default function MyOrders({ user }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!db) {
      setError('Firebase ulanmagan.');
      setLoading(false);
      return undefined;
    }
    if (!user?.id) {
      setOrders([]);
      setLoading(false);
      return undefined;
    }

    const ordersQuery = query(collection(db, 'orders'), where('userId', '==', String(user.id)));
    return onSnapshot(
      ordersQuery,
      (snapshot) => {
        const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
        rows.sort((a, b) => {
          const dateA = a.createdAt?.toMillis?.() ?? 0;
          const dateB = b.createdAt?.toMillis?.() ?? 0;
          return dateB - dateA;
        });
        setOrders(rows);
        setError('');
        setLoading(false);
      },
      (snapshotError) => {
        console.error('Foydalanuvchi buyurtmalari xatosi:', snapshotError);
        setError(snapshotError.message || 'Buyurtmalarni yuklab bo‘lmadi.');
        setLoading(false);
      },
    );
  }, [user?.id]);

  return (
    <div className="page fade-in">
      <h2>Mening buyurtmalarim</h2>
      {loading ? (
        <p className="muted">Yuklanmoqda...</p>
      ) : !user?.id ? (
        <div className="info-box">
          Test rejimida shaxsiy buyurtmalar ko‘rinmaydi. @Momoning_Taomlari2_Bot orqali kiring.
        </div>
      ) : error ? (
        <p className="muted">{error}</p>
      ) : orders.length === 0 ? (
        <p className="muted">Hozircha buyurtmalaringiz yo‘q.</p>
      ) : (
        <div className="order-list">
          {orders.map((order) => (
            <button
              type="button"
              key={order.id}
              className="order-card slide-up admin-order-button"
              onClick={() => navigate(`/orders/${encodeURIComponent(order.orderId || order.id)}`)}
            >
              <div className="order-card-top">
                <strong>#{order.orderId || order.id}</strong>
                <span className={`status-badge status-${String(order.status || 'Yangi').replace(/\s+/g, '-')}`}>
                  {order.status || 'Yangi'}
                </span>
              </div>
              <p className="muted">
                {order.type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'} • {order.items?.length || 0} xil taom
              </p>
              <strong>{Number(order.total || 0).toLocaleString()} so‘m</strong>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
