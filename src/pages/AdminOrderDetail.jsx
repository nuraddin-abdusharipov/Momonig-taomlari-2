import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import { ArrowLeft } from 'lucide-react';
import { db } from '../utils/firebase';
import { STATUS_FLOW } from '../data/menuData';
import { sendTelegramMessage } from '../utils/telegram';

export default function AdminOrderDetail() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [docId, setDocId] = useState('');
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!orderId) return undefined;
    if (!db) {
      setError('Firebase ulanmagan.');
      setLoading(false);
      return undefined;
    }

    let unsubscribe = () => {};
    let cancelled = false;

    const init = async () => {
      try {
        const directRef = doc(db, 'orders', orderId);
        unsubscribe = onSnapshot(
          directRef,
          async (snapshot) => {
            if (cancelled) return;
            if (snapshot.exists()) {
              setDocId(snapshot.id);
              setOrder(snapshot.data());
              setError('');
              setLoading(false);
              return;
            }

            // Agar URL’da ichki orderId kelgan bo‘lsa, shu maydon bo‘yicha qidiramiz
            const q = query(collection(db, 'orders'), where('orderId', '==', orderId));
            const res = await getDocs(q);
            if (!res.empty && !cancelled) {
              const found = res.docs[0];
              setDocId(found.id);
              setOrder(found.data());
              setError('');
            } else if (!cancelled) {
              setOrder(null);
              setError('Buyurtma topilmadi.');
            }
            if (!cancelled) setLoading(false);
          },
          (snapshotError) => {
            console.error('Admin buyurtma tafsiloti xatosi:', snapshotError);
            if (!cancelled) {
              setError(snapshotError.message || 'Buyurtmani yuklab bo‘lmadi.');
              setLoading(false);
            }
          },
        );
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Buyurtmani yuklab bo‘lmadi.');
          setLoading(false);
        }
      }
    };

    init();

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [orderId]);

  const flow = STATUS_FLOW[order?.type] || STATUS_FLOW.pickup;
  const currentIndex = flow.indexOf(order?.status);
  const nextStatus = currentIndex >= 0 && currentIndex < flow.length - 1 ? flow[currentIndex + 1] : null;

  const handleNextStatus = async () => {
    if (!nextStatus || updating || !docId || !db) return;
    setUpdating(true);
    setError('');
    try {
      await updateDoc(doc(db, 'orders', docId), { status: nextStatus });
      if (order?.userId) {
        await sendTelegramMessage(
          order.userId,
          `🔔 Buyurtma <b>#${order.orderId || docId}</b> holati yangilandi:\n\n📌 Yangi status: <b>${nextStatus}</b>`,
        );
      }
    } catch (updateError) {
      console.error('Status yangilash xatosi:', updateError);
      setError(updateError.message || 'Statusni yangilab bo‘lmadi.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <div className="page">Yuklanmoqda...</div>;
  if (!order) {
    return (
      <div className="page">
        <button className="btn-back" onClick={() => navigate('/admin')}>
          <ArrowLeft size={18} /> Admin panelga
        </button>
        <p>{error || 'Buyurtma topilmadi.'}</p>
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <button className="btn-back" onClick={() => navigate('/admin')}>
        <ArrowLeft size={18} /> Admin panelga
      </button>
      <div className="detail-card">
        <div className="order-card-top">
          <h2>#{order.orderId || docId}</h2>
          <span className={`status-badge status-${String(order.status || 'Yangi').replace(/\s+/g, '-')}`}>
            {order.status || 'Yangi'}
          </span>
        </div>
        <p><strong>Turi:</strong> {order.type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}</p>
        <p><strong>Mijoz:</strong> {order.customerName || '—'}</p>
        <p><strong>Telefon:</strong> {order.phone || '—'}</p>
        {order.comment && <p><strong>Izoh:</strong> {order.comment}</p>}
        {order.location && (
          <p>
            <strong>Xarita:</strong>{' '}
            <a
              href={`https://www.openstreetmap.org/?mlat=${order.location.lat}&mlon=${order.location.lng}#map=16/${order.location.lat}/${order.location.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              Manzilni xaritada ochish ({order.distanceKm} km)
            </a>
          </p>
        )}
        <hr />
        {order.items?.map((item, index) => (
          <div key={item.id ?? index} className="summary-row">
            <span>{item.name} x{item.qty}</span>
            <span>{(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString()} so‘m</span>
          </div>
        ))}
        <hr />
        <div className="summary-row">
          <strong>Jami:</strong>
          <strong>{Number(order.total || 0).toLocaleString()} so‘m</strong>
        </div>
        {error && <p className="error-text">{error}</p>}
        {nextStatus ? (
          <button className="btn-primary status-next-btn" disabled={updating} onClick={handleNextStatus}>
            {updating ? 'Yangilanmoqda...' : `Keyingi status: “${nextStatus}” →`}
          </button>
        ) : (
          <div className="finished-banner">Buyurtma yakunlangan yoki status noto‘g‘ri.</div>
        )}
      </div>
    </div>
  );
}
