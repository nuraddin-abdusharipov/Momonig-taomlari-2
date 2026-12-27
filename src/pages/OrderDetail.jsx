import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Package,
  Phone,
  ShoppingBag,
  Truck,
  User,
  UtensilsCrossed,
} from 'lucide-react';
import { db } from '../utils/firebase';
import { STATUS_FLOW } from '../data/menuData';
import { ADMIN_ID, sendTelegramMessage } from '../utils/telegram';

export default function OrderDetail({ user }) {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [docId, setDocId] = useState('');
  const [loading, setLoading] = useState(Boolean(db && orderId));
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState(db ? '' : 'Firebase ulanmagan.');

  useEffect(() => {
    if (!orderId || !db) return undefined;

    let unsubscribe = () => {};
    let cancelled = false;

    const applyDocData = (id, data) => {
      if (user?.id && String(data.userId) !== String(user.id)) {
        setOrder(null);
        setDocId('');
        setError('Bu buyurtmani ko‘rishga ruxsatingiz yo‘q.');
      } else {
        setDocId(id);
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
              applyDocData(snapshot.id, snapshot.data());
              setLoading(false);
              return;
            }

            const q = query(collection(db, 'orders'), where('orderId', '==', orderId));
            const res = await getDocs(q);
            if (cancelled) return;
            if (!res.empty) {
              const found = res.docs[0];
              applyDocData(found.id, found.data());
            } else {
              setOrder(null);
              setDocId('');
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

  const handleConfirmReceived = async () => {
    if (!docId || !db || confirming) return;
    setConfirming(true);
    setError('');
    try {
      await updateDoc(doc(db, 'orders', docId), { status: 'Tugatilgan' });

      const lines = (order?.items || [])
        .map(
          (item) =>
            `• ${item.name} x${item.qty} — ${(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString()} so‘m`,
        )
        .join('\n');

      const customerMsg =
        `✅ <b>Buyurtma muvaffaqiyatli yakunlandi!</b>\n` +
        `Xaridingiz uchun rahmat. Yoqimli ishtaha! 😊\n\n` +
        `🆔 Buyurtma ID: <b>${order?.orderId || docId}</b>\n` +
        `📦 Turi: ${order?.type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}\n` +
        `📌 Status: <b>Tugatilgan</b>` +
        (lines ? `\n\n${lines}` : '') +
        `\n\n💰 Jami: <b>${Number(order?.total || 0).toLocaleString()} so‘m</b>`;

      if (order?.userId) {
        const res = await sendTelegramMessage(order.userId, customerMsg);
        if (!res.ok) console.warn('Mijozga yakuniy Telegram xabari bormadi:', res);
      }

      if (ADMIN_ID && String(ADMIN_ID) !== String(order?.userId)) {
        const adminMsg =
          `✅ <b>Mijoz buyurtmani oldi!</b>\n\n` +
          `🆔 Buyurtma ID: <b>${order?.orderId || docId}</b>\n` +
          `👤 Mijoz: ${order?.customerName || '—'} (${order?.phone || '—'})\n` +
          `📌 Status: <b>Tugatilgan</b>\n` +
          `💰 Jami: <b>${Number(order?.total || 0).toLocaleString()} so‘m</b>`;
        const adminRes = await sendTelegramMessage(ADMIN_ID, adminMsg);
        if (!adminRes.ok) console.warn('Adminga yakuniy Telegram xabari bormadi:', adminRes);
      }
    } catch (updateError) {
      console.error('Buyurtmani yakunlash xatosi:', updateError);
      setError(updateError.message || 'Buyurtmani yakunlab bo‘lmadi.');
    } finally {
      setConfirming(false);
    }
  };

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

  if (error && !order) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/my-orders')}>
          <ArrowLeft size={18} /> Orqaga
        </button>
        <div className="od-empty-card">
          <AlertCircle size={36} color="#F28C28" />
          <p>{error}</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/my-orders')}>
          <ArrowLeft size={18} /> Orqaga
        </button>
        <div className="od-empty-card">
          <AlertCircle size={36} color="#F28C28" />
          <p>Buyurtma topilmadi.</p>
        </div>
      </div>
    );
  }

  const isDelivery = order.type === 'delivery';
  const flow = STATUS_FLOW[order.type] || STATUS_FLOW.pickup;
  const currentIndex = flow.indexOf(order.status || 'Yangi');
  const statusClass = String(order.status || 'Yangi').replace(/\s+/g, '-');
  const canConfirmReceived =
    order.status === 'Yetkazilyapti' || order.status === 'Olib ketish mumkin';
  const isFinished = order.status === 'Tugatilgan';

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

        {error && <div className="od-error-box">{error}</div>}

        {canConfirmReceived && (
          <button
            type="button"
            className="btn-primary od-next-btn"
            disabled={confirming}
            onClick={handleConfirmReceived}
            style={{
              background: 'linear-gradient(135deg, #16A34A, #15803D)',
              boxShadow: '0 6px 16px rgba(22, 163, 74, 0.28)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <CheckCircle2 size={18} />
            <span>{confirming ? 'Tasdiqlanmoqda...' : 'Buyurtmani oldim'}</span>
          </button>
        )}

        {isFinished && (
          <div className="od-finished">
            <CheckCircle2 size={18} />
            <span>Buyurtma yakunlangan. Yoqimli ishtaha!</span>
          </div>
        )}
      </div>
    </div>
  );
}
