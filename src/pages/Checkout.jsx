import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { doc, runTransaction, setDoc, serverTimestamp } from 'firebase/firestore';
import { MapPin, Navigation, Clock } from 'lucide-react';
import { db } from '../utils/firebase';
import { SHOP_LAT, SHOP_LNG, calculateDistanceKm, getDrivingRoute } from '../utils/distance';
import { sendTelegramMessage, ADMIN_ID } from '../utils/telegram';
import MapPicker from '../components/MapPicker';

export default function Checkout({ cart = [], user, clearCart }) {
  const navigate = useNavigate();
  const [type, setType] = useState('pickup');
  const [name, setName] = useState(`${user?.first_name || ''} ${user?.last_name || ''}`.trim());
  const [phone, setPhone] = useState('+998');
  const [comment, setComment] = useState('');
  const [coords, setCoords] = useState(null);
  const [routeInfo, setRouteInfo] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [loading, setLoading] = useState(false);

  const total = cart.reduce((sum, item) => sum + Number(item.price || 0) * Number(item.qty || 0), 0);
  const activeRoute = coords ? routeInfo : null;
  const distanceKm = activeRoute?.distanceKm ?? null;
  const isRouteLoading = Boolean(coords && routeLoading);

  useEffect(() => {
    if (!coords) return undefined;

    const controller = new AbortController();
    let cancelled = false;

    const loadRoute = async () => {
      try {
        const result = await getDrivingRoute(
          SHOP_LAT,
          SHOP_LNG,
          coords.lat,
          coords.lng,
          controller.signal,
        );
        if (!cancelled) {
          setRouteInfo(result);
        }
      } catch (err) {
        if (err?.name === 'AbortError' || cancelled) return;
        console.warn('OSRM marshrut xatosi, zaxira hisob ishlatildi:', err);
        setRouteInfo({
          distanceKm: calculateDistanceKm(SHOP_LAT, SHOP_LNG, coords.lat, coords.lng),
          durationMin: null,
          routeCoords: [],
          isRoad: false,
        });
      } finally {
        if (!cancelled) setRouteLoading(false);
      }
    };

    Promise.resolve().then(() => {
      if (!cancelled) setRouteLoading(true);
    });
    loadRoute();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [coords]);

  const locateMe = () => {
    if (!navigator.geolocation) return window.alert('Brauzer geolokatsiyani qo‘llab-quvvatlamaydi.');
    navigator.geolocation.getCurrentPosition(
      ({ coords: position }) => setCoords({ lat: position.latitude, lng: position.longitude }),
      () => window.alert('Joylashuvni aniqlab bo‘lmadi. Xaritadan qo‘lda belgilang.'),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!cart.length) return navigate('/cart', { replace: true });
    if (!db) return window.alert('Firebase ulanmagan. Netlify’dagi VITE_FIREBASE_* sozlamalarini tekshiring.');
    if (user?.isGuest || !user?.id) {
      return window.alert('Buyurtma berish uchun ilovani @Momoning_Taomlari2_Bot orqali oching.');
    }
    if (!name.trim() || phone.replace(/\D/g, '').length < 9) {
      return window.alert('Ism-familiya va telefon raqamingizni to‘liq kiriting.');
    }
    if (type === 'delivery' && !coords) {
      return window.alert('Yetkazib berish uchun xaritadan manzilni belgilang.');
    }
    if (type === 'delivery' && isRouteLoading) {
      return window.alert('Mashina yo‘li masofasi hisoblanmoqda, biroz kuting.');
    }
    if (cart.some((item) => !Number.isFinite(Number(item.price)) || Number(item.price) <= 0 || Number(item.qty) <= 0)) {
      return window.alert('Savatchada narxi yoki miqdori noto‘g‘ri taom bor. Menyudan qayta tanlang.');
    }

    setLoading(true);
    try {
      const counterRef = doc(db, 'counters', String(user.id));
      const sequence = await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(counterRef);
        const next = Number(snapshot.exists() ? snapshot.data().count : 0) + 1;
        transaction.set(counterRef, { count: next });
        return next;
      });

      const orderId = `${user.id}-${String(sequence).padStart(4, '0')}`;
      const items = cart.map(({ id, name: itemName, price, qty, image }) => ({
        id,
        name: itemName,
        price: Number(price),
        qty: Number(qty),
        image: image || '',
      }));

      const orderData = {
        orderId,
        userId: String(user.id),
        username: user.username || '',
        customerName: name.trim(),
        phone: phone.trim(),
        comment: comment.trim(),
        type,
        status: 'Yangi',
        items,
        total,
        location: type === 'delivery' ? coords : null,
        distanceKm: type === 'delivery' ? Number(distanceKm) : null,
        createdAt: serverTimestamp(),
      };

      await setDoc(doc(db, 'orders', orderId), orderData);

      const lines = items
        .map((item) => `• ${item.name} x${item.qty} — ${(item.price * item.qty).toLocaleString()} so‘m`)
        .join('\n');
      const message =
        `✅ <b>Buyurtmangiz qabul qilindi!</b>\n\n` +
        `🆔 Buyurtma ID: <b>${orderId}</b>\n` +
        `📦 Turi: ${type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}\n` +
        `📌 Status: <b>Yangi</b>\n\n` +
        `${lines}\n\n` +
        `💰 Jami: <b>${total.toLocaleString()} so‘m</b>`;

      const tgRes = await sendTelegramMessage(user.id, message);
      if (!tgRes.ok) {
        console.warn('Mijozga Telegram xabari yuborilmadi:', tgRes);
      }

      if (ADMIN_ID && String(ADMIN_ID) !== String(user.id)) {
        const adminMessage =
          `🆕 <b>Yangi buyurtma!</b>\n\n` +
          `🆔 Buyurtma ID: <b>${orderId}</b>\n` +
          `👤 Mijoz: ${name.trim()} (${phone.trim()})\n` +
          `📦 Turi: ${type === 'delivery' ? 'Yetkazib berish' : 'Olib ketish'}\n\n` +
          `${lines}\n\n` +
          `💰 Jami: <b>${total.toLocaleString()} so‘m</b>`;
        const adminRes = await sendTelegramMessage(ADMIN_ID, adminMessage);
        if (!adminRes.ok) {
          console.warn('Adminga Telegram xabari yuborilmadi:', adminRes);
        }
      }
      clearCart?.();
      navigate(`/orders/${encodeURIComponent(orderId)}`, { replace: true });
    } catch (error) {
      console.error('Buyurtma yaratish xatosi:', error);
      window.alert(`Buyurtma yaratilmadi: ${error?.message || 'Firebase sozlamalarini tekshiring.'}`);
    } finally {
      setLoading(false);
    }
  };

  if (!cart.length) {
    return (
      <div className="page">
        <h2>Savatcha bo‘sh</h2>
        <button className="btn-primary" onClick={() => navigate('/')}>
          Menyuga qaytish
        </button>
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <h2>Rasmiylashtirish</h2>
      {user?.isGuest && (
        <div className="info-box" style={{ marginBottom: 12 }}>
          Test rejimi: buyurtmani bazaga yuborish uchun @Momoning_Taomlari2_Bot orqali kiring.
        </div>
      )}
      <div className="segment-switch">
        <button type="button" className={type === 'pickup' ? 'active' : ''} onClick={() => setType('pickup')}>
          Olib ketish
        </button>
        <button type="button" className={type === 'delivery' ? 'active' : ''} onClick={() => setType('delivery')}>
          Yetkazib berish
        </button>
      </div>
      <form onSubmit={handleSubmit} className="checkout-form">
        {type === 'pickup' ? (
          <div className="info-box">
            <Clock size={18} />
            <span>Buyurtma taxminan 30 minutda tayyor bo‘ladi.</span>
          </div>
        ) : (
          <div className="delivery-box">
            <button type="button" className="btn-outline" onClick={locateMe}>
              <Navigation size={16} /> Turgan joyimni belgilash
            </button>
            <MapPicker
              coords={coords}
              setCoords={setCoords}
              routeCoords={activeRoute?.routeCoords || []}
            />
            {coords && (
              <p className="distance-info">
                <MapPin size={15} />{' '}
                {isRouteLoading ? (
                  <span>Mashina yo‘li bo‘yicha masofa hisoblanmoqda...</span>
                ) : activeRoute ? (
                  <span>
                    {activeRoute.isRoad ? 'Mashina yo‘li bo‘yicha:' : 'Taxminiy masofa:'}{' '}
                    <strong>{distanceKm} km</strong>
                    {activeRoute.durationMin ? ` (~${activeRoute.durationMin} min)` : ''}
                  </span>
                ) : null}
              </p>
            )}
            <p className="delivery-warning">Yetkazib berish narxi taksi bilan alohida kelishiladi.</p>
          </div>
        )}
        <label htmlFor="customer-name">Ism va familiya</label>
        <input
          id="customer-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Masalan: Ali Valiyev"
          required
        />
        <label htmlFor="customer-phone">Telefon raqam</label>
        <input
          id="customer-phone"
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          placeholder="+998 90 123 45 67"
          required
        />
        <label htmlFor="order-comment">Qo‘shimcha izoh</label>
        <textarea
          id="order-comment"
          rows="3"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Qo‘shimcha istaklaringiz..."
        />
        <div className="summary-row">
          <span>To‘lov summasi:</span>
          <strong>{total.toLocaleString()} so‘m</strong>
        </div>
        <button type="submit" className="btn-primary" disabled={loading || user?.isGuest}>
          {loading ? 'Yuborilmoqda...' : user?.isGuest ? 'Telegram orqali buyurtma bering' : 'Buyurtma berish'}
        </button>
      </form>
    </div>
  );
}
