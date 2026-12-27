import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { collection, doc, getDocs, onSnapshot, query, updateDoc, where } from 'firebase/firestore';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ExternalLink,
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
import { sendTelegramMessage } from '../utils/telegram';

export default function AdminOrderDetail() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [docId, setDocId] = useState('');
  const [loading, setLoading] = useState(Boolean(db && orderId));
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState(db ? '' : 'Firebase ulanmagan.');
  const [tgNotice, setTgNotice] = useState('');

  useEffect(() => {
    if (!orderId || !db) return undefined;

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
  const currentIndex = flow.indexOf(order?.status || 'Yangi');
  const rawNextStatus = currentIndex >= 0 && currentIndex < flow.length - 1 ? flow[currentIndex + 1] : null;
  const nextStatus = rawNextStatus && rawNextStatus !== 'Tugatilgan' ? rawNextStatus : null;
  const waitingForCustomer = rawNextStatus === 'Tugatilgan';

  const handleNextStatus = async () => {
    if (!nextStatus || updating || !docId || !db) return;
    setUpdating(true);
    setError('');
    setTgNotice('');
    try {
      await updateDoc(doc(db, 'orders', docId), { status: nextStatus });
      if (order?.userId) {
        const statusNotes = {
          Tayyorlanmoqda: 'Oshpazlarimiz buyurtmangizni tayyorlashni boshlashdi!',
          Yetkazilyapti: 'Buyurtmangiz kuryer orqali yo‘lga chiqdi!',
          'Olib ketish mumkin': 'Buyurtmangiz tayyor! Choyxonadan olib ketishingiz mumkin.',
          Tugatilgan: 'Buyurtmangiz muvaffaqiyatli yakunlandi. Yoqimli ishtaha! 😊',
        };
        const statusNote = statusNotes[nextStatus] || `Buyurtmangiz holati yangilandi: ${nextStatus}`;
        const lines = (order.items || [])
          .map(
            (item) =>
              `• ${item.name} x${item.qty} — ${(Number(item.price || 0) * Number(item.qty || 0)).toLocaleString()} so‘m`,
          )
          .join('\n');

        const targetOrderId = order.orderId || docId;
        const shouldAttachButton =
          nextStatus === 'Yetkazilyapti' || nextStatus === 'Olib ketish mumkin';
        const statusMessage =
          `🔔 <b>Buyurtmangiz holati yangilandi!</b>\n` +
          `${statusNote}\n\n` +
          `🆔 Buyurtma ID: <b>${targetOrderId}</b>\n` +
          `📦 Turi: ${order.type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}\n` +
          `📌 Status: <b>${nextStatus}</b>` +
          (lines ? `\n\n${lines}` : '') +
          `\n\n💰 Jami: <b>${Number(order.total || 0).toLocaleString()} so‘m</b>` +
          (shouldAttachButton
            ? `\n\n👇 Buyurtmangiz yetib kelganda, pastdagi tugmani bosib ilovani oching va <b>“Buyurtmani oldim”</b> tugmasini bosing.`
            : '');

        const orderUrl = `${window.location.origin}/orders/${encodeURIComponent(targetOrderId)}`;
        const extra = shouldAttachButton
          ? {
              reply_markup: {
                inline_keyboard: [
                  [
                    {
                      text: '📦 Buyurtmani ko‘rish / Oldim',
                      web_app: { url: orderUrl },
                    },
                  ],
                ],
              },
            }
          : {};

        const res = await sendTelegramMessage(order.userId, statusMessage, extra);
        if (!res.ok) {
          console.warn('Telegram status xabari yuborilmadi:', res);
          setTgNotice(
            res.skipped
              ? 'Status yangilandi, lekin Telegram API ulanmagan (VITE_TELEGRAM_API_URL tekshiring).'
              : `Status yangilandi, lekin Telegram xabari bormadi: ${res.error || 'noma’lum xato'}`,
          );
        }
      } else {
        setTgNotice('Status yangilandi, lekin buyurtmada mijoz Telegram ID (userId) yo‘q.');
      }
    } catch (updateError) {
      console.error('Status yangilash xatosi:', updateError);
      setError(updateError.message || 'Statusni yangilab bo‘lmadi.');
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/admin')}>
          <ArrowLeft size={18} /> Admin panelga
        </button>
        <div className="od-skeleton" />
        <div className="od-skeleton" style={{ height: 150 }} />
        <div className="od-skeleton" style={{ height: 170 }} />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="page fade-in">
        <button type="button" className="btn-back" onClick={() => navigate('/admin')}>
          <ArrowLeft size={18} /> Admin panelga
        </button>
        <div className="od-empty-card">
          <AlertCircle size={36} color="#F28C28" />
          <p>{error || 'Buyurtma topilmadi.'}</p>
        </div>
      </div>
    );
  }

  const isDelivery = order.type === 'delivery';
  const statusClass = String(order.status || 'Yangi').replace(/\s+/g, '-');

  return (
    <div className="page fade-in">
      <button type="button" className="btn-back" onClick={() => navigate('/admin')}>
        <ArrowLeft size={18} /> Admin panelga
      </button>

      <div className="od-stack">
        {/* Hero karta + Status progress */}
        <div className="od-card od-hero slide-up">
          <div className="od-hero-top">
            <div>
              <span className="od-label">Admin • Buyurtma</span>
              <h2 className="od-title">#{order.orderId || docId}</h2>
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
                <strong>
                  {order.customerName || '—'}
                  {order.username ? ` (@${order.username})` : ''}
                </strong>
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

          {order.location && (
            <a
              className="od-map-btn"
              href={`https://www.openstreetmap.org/?mlat=${order.location.lat}&mlon=${order.location.lng}#map=16/${order.location.lat}/${order.location.lng}`}
              target="_blank"
              rel="noreferrer"
            >
              <MapPin size={16} />
              <span>Manzilni xaritada ochish ({order.distanceKm} km)</span>
              <ExternalLink size={14} />
            </a>
          )}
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
        {tgNotice && <div className="info-box">{tgNotice}</div>}

        {nextStatus ? (
          <button
            type="button"
            className="btn-primary od-next-btn"
            disabled={updating}
            onClick={handleNextStatus}
          >
            {updating ? 'Yangilanmoqda...' : `Keyingi status: “${nextStatus}” →`}
          </button>
        ) : waitingForCustomer ? (
          <div className="info-box" style={{ justifyContent: 'center', fontWeight: 600 }}>
            ⏳ Mijoz “Buyurtmani oldim” tugmasini bosishini kuting...
          </div>
        ) : (
          <div className="od-finished">
            <CheckCircle2 size={18} />
            <span>Buyurtma yakunlangan</span>
          </div>
        )}
      </div>
    </div>
  );
}
