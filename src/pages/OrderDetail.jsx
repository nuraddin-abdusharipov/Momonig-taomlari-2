import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, onSnapshot, query, where } from 'firebase/firestore';
import {
  ArrowLeft,
  Check,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ShoppingBag,
  Truck,
  User,
  UtensilsCrossed,
  AlertCircle,
} from 'lucide-react';
import { db } from '../utils/firebase';
import { STATUS_FLOW } from '../data/menuData';

export default function OrderDetail({ user }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(Boolean(db && orderId));
  const [error, setError] = useState(db ? '' : 'Firebase ulanmagan.');

  useEffect(() => {
    if (!orderId || !db) return undefined;

    let unsubscribe = () => {};
    let cancelled = false;

    const applyDocData = (data) => {
      if (user?.id && String(data.userId) !== String(user.id)) {
        setOrder(null);
        setError('Bu buyurtmani ko‘rishga ruxsatingiz yo‘q.');
      } else {
        setOrder(data);
        setError('');
      }
    };

    const init = async () => {
      try {
        unsubscribe = onSnapshot(
          doc(db, 'orders', orderId),
          async (snapshot) => {
            if (cancelled) return;
            if (snapshot.exists()) {
              applyDocData(snapshot.data());
              setLoading(false);
              return;
            }

            const q = query(collection(db, 'orders'), where('orderId', '==', orderId));
            const res = await getDocs(q);
            if (cancelled) return;
            if (!res.empty) {
              applyDocData(res.docs[0].data());
            } else {
              setOrder(null);
              setError('Buyurtma topilmadi.');
            }
            setLoading(false);
          },
          (snapshotError) => {
            console.error('Buyurtma tafsiloti xatosi:', snapshotError);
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
  }, [orderId, user?.id]);

  if (loading) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/my-orders')}>
          <ArrowLeft size={18} /> Orqaga
        </button>
        <div className="od-skeleton" />
        <div className="od-skeleton" style={{ height: 150 }} />
        <div className="od-skeleton" style={{ height: 170 }} />
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/my-orders')}>
          <ArrowLeft size={18} /> Orqaga
        </button>
        <div className="od-empty-card">
          <AlertCircle size={36} color="#F28C28" />
          <p>{error || 'Buyurtma topilmadi.'}</p>
        </div>
      </div>
    );
  }

  const isDelivery = order.type === 'delivery';
  const flow = STATUS_FLOW[order.type] || STATUS_FLOW.pickup;
  const currentIndex = flow.indexOf(order.status || 'Yangi');
  const statusClass = String(order.status || 'Yangi').replace(/\s+/g, '-');

  return (
    <div className="page fade-in">
      <button type="button" className="btn-back" onClick={() => navigate('/my-orders')}>
        <ArrowLeft size={18} /> Orqaga
      </button>

      <div className="od-stack">
        {/* Hero karta + Status progress */}
        <div className="od-card od-hero slide-up">
          <div className="od-hero-top">
            <div>
              <span className="od-label">Buyurtma raqami</span>
              <h2 className="od-title">#{order.orderId}</h2>
            </div>
            <span className={`status-badge status-${statusClass}`}>
              {order.status || 'Yangi'}
            </span>
          </div>

          <div className="od-chips">
            <span className="od-chip">
              {isDelivery ? <Truck size={14} /> : <ShoppingBag size={14} />}
              {isDelivery ? 'Yetkazib berish' : 'Olib ketish'}
            </span>
            {order.distanceKm != null && (
              <span className="od-chip">
                <MapPin size={14} />
                {order.distanceKm} km
              </span>
            )}
            <span className="od-chip">
              <Package size={14} />
              {order.items?.length || 0} xil taom
            </span>
          </div>

          <div className="od-stepper">
            {flow.map((step, index) => {
              const isDone = currentIndex > index;
              const isCurrent = currentIndex === index;
              return (
                <div
                  key={step}
                  className={`od-step ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}`}
                >
                  {index > 0 && <div className="od-step-line" />}
                  <div className="od-step-dot">
                    {isDone ? <Check size={13} strokeWidth={3} /> : index + 1}
                  </div>
                  <span className="od-step-label">{step}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Mijoz ma'lumotlari */}
        <div className="od-card slide-up">
          <div className="od-section-title">
            <User size={16} />
            <span>Mijoz ma’lumotlari</span>
          </div>
          <div className="od-info-list">
            <div className="od-info-row">
              <div className="od-info-icon"><User size={15} /></div>
              <div className="od-info-content">
                <small>Ism va familiya</small>
                <strong>{order.customerName || '—'}</strong>
              </div>
            </div>

            <div className="od-info-row">
              <div className="od-info-icon"><Phone size={15} /></div>
              <div className="od-info-content">
                <small>Telefon raqam</small>
                {order.phone ? (
                  <a href={`tel:${order.phone}`} className="od-phone-link">{order.phone}</a>
                ) : (
                  <strong>—</strong>
                )}
              </div>
            </div>

            {order.comment && (
              <div className="od-info-row">
                <div className="od-info-icon"><MessageSquare size={15} /></div>
                <div className="od-info-content">
                  <small>Qo‘shimcha izoh</small>
                  <strong>{order.comment}</strong>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Taomlar cheki */}
        <div className="od-card slide-up">
          <div className="od-section-title">
            <UtensilsCrossed size={16} />
            <span>Buyurtma tarkibi</span>
          </div>

          <div className="od-items-list">
            {order.items?.map((item, index) => (
              <div key={item.id ?? index} className="od-item-row">
                {item.image && (
                  <img src={item.image} alt={item.name} className="od-item-thumb" />
                )}
                <div className="od-item-meta">
                  <div className="od-item-name">{item.name}</div>
                  <div className="od-item-sub">
                    <span className="od-qty-pill">x{item.qty}</span>
                    <span>{Number(item.price || 0).toLocaleString()} so‘m</span>
                  </div>
                </div>
                <div className="od-item-price">
                  {(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString()} so‘m
                </div>
              </div>
            ))}
          </div>

          <hr className="od-divider" />

          <div className="od-total-row">
            <span>Umumiy summa</span>
            <strong>{Number(order.total || 0).toLocaleString()} so‘m</strong>
          </div>
        </div>
      </div>
    </div>
  );
}
