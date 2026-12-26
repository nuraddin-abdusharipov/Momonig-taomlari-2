import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import { db } from '../utils/firebase';

export default function OrderDetail({ user }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return undefined;
    return onSnapshot(doc(db, 'orders', orderId), (snapshot) => {
      if (!snapshot.exists()) {
        setOrder(null);
        setError('Buyurtma topilmadi.');
      } else {
        const data = snapshot.data();
        if (user?.id && String(data.userId) !== String(user.id)) {
          setOrder(null);
          setError('Bu buyurtmani ko‘rishga ruxsatingiz yo‘q.');
        } else {
          setOrder(data);
          setError('');
        }
      }
      setLoading(false);
    }, (snapshotError) => {
      console.error('Buyurtma tafsiloti xatosi:', snapshotError);
      setError(snapshotError.message || 'Buyurtmani yuklab bo‘lmadi.');
      setLoading(false);
    });
  }, [orderId, user?.id]);

  if (loading) return <div className="page">Yuklanmoqda...</div>;
  if (error || !order) return <div className="page"><button className="btn-back" onClick={() => navigate('/my-orders')}><ArrowLeft size={18} /> Orqaga</button><p>{error || 'Buyurtma topilmadi.'}</p></div>;

  return (
    <div className="page fade-in">
      <button className="btn-back" onClick={() => navigate('/my-orders')}><ArrowLeft size={18} /> Orqaga</button>
      <div className="detail-card">
        <div className="order-card-top"><h2>#{order.orderId}</h2><span className={`status-badge status-${String(order.status || 'Yangi').replace(/\s+/g, '-')}`}>{order.status || 'Yangi'}</span></div>
        <p><strong>Turi:</strong> {order.type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}</p>
        <p><strong>Mijoz:</strong> {order.customerName || '—'}</p><p><strong>Telefon:</strong> {order.phone || '—'}</p>
        {order.comment && <p><strong>Izoh:</strong> {order.comment}</p>}
        {order.distanceKm != null && <p><strong>Masofa:</strong> {order.distanceKm} km</p>}
        <hr /><h4>Taomlar:</h4>
        {order.items?.map((item, index) => <div key={item.id ?? index} className="summary-row"><span>{item.name} x{item.qty}</span><span>{(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString()} so‘m</span></div>)}
        <hr /><div className="summary-row"><strong>Jami:</strong><strong>{Number(order.total || 0).toLocaleString()} so‘m</strong></div>
      </div>
    </div>
  );
}
