import { Component, useEffect, useMemo, useState } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Home from './pages/Home.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import MyOrders from './pages/MyOrders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';
import AdminOrderDetail from './pages/AdminOrderDetail.jsx';
import BottomNav from './components/BottomNav.jsx';
import { ADMIN_ID, getTelegramUser, initTelegramApp } from './utils/telegram.js';

const CART_STORAGE_KEY = 'momoning-taomlari-cart-v1';

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('AppErrorBoundary:', error);
  }

  render() {
    if (this.state.error) {
      return (
        <main className="page">
          <h2>Ilovada xatolik yuz berdi</h2>
          <p className="muted">Sahifani yangilab ko‘ring.</p>
          <pre className="error-details">
            {String(this.state.error?.message || this.state.error)}
          </pre>
        </main>
      );
    }
    return this.props.children;
  }
}

function AppContent({ user }) {
  const location = useLocation();
  const [cart, setCart] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const isAdmin = useMemo(
    () => Boolean(ADMIN_ID) && !user?.isGuest && user?.id != null && String(user.id) === ADMIN_ID,
    [user?.id, user?.isGuest],
  );

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  const addToCart = (product) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) {
        return current.map((item) =>
          item.id === product.id ? { ...item, qty: item.qty + 1 } : item,
        );
      }
      return [...current, { ...product, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((current) =>
      current
        .map((item) =>
          item.id === id ? { ...item, qty: Math.max(0, Number(item.qty || 0) + delta) } : item,
        )
        .filter((item) => item.qty > 0),
    );
  };

  const removeFromCart = (id) =>
    setCart((current) => current.filter((item) => item.id !== id));
  const clearCart = () => setCart([]);
  const totalCount = cart.reduce((sum, item) => sum + Number(item.qty || 0), 0);

  const hideNav =
    location.pathname === '/checkout' ||
    location.pathname.startsWith('/orders/') ||
    location.pathname.startsWith('/admin');

  return (
    <div className="App">
      {user?.isGuest && (
        <div className="info-box" style={{ margin: '12px 16px 0' }}>
          Test rejimi: menyu va savat ishlaydi. Buyurtma va tarix uchun @Momoning_Taomlari2_Bot
          orqali kiring.
        </div>
      )}
      <Routes>
        <Route
          path="/"
          element={<Home cart={cart} addToCart={addToCart} updateQty={updateQty} />}
        />
        <Route
          path="/cart"
          element={
            <Cart
              cart={cart}
              updateQty={updateQty}
              removeFromCart={removeFromCart}
              clearCart={clearCart}
            />
          }
        />
        <Route
          path="/checkout"
          element={<Checkout cart={cart} user={user} clearCart={clearCart} />}
        />
        <Route path="/my-orders" element={<MyOrders user={user} />} />
        <Route path="/orders/:orderId" element={<OrderDetail user={user} />} />
        <Route path="/profile" element={<Profile user={user} isAdmin={isAdmin} />} />
        <Route path="/admin" element={isAdmin ? <Admin /> : <Navigate to="/" replace />} />
        <Route
          path="/admin/orders/:orderId"
          element={isAdmin ? <AdminOrderDetail /> : <Navigate to="/" replace />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {!hideNav && <BottomNav totalCount={totalCount} />}
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    initTelegramApp();
    return getTelegramUser({ allowGuestFallback: true });
  });

  useEffect(() => {
    const tg = initTelegramApp();
    const syncUser = () => {
      const next = getTelegramUser({ allowGuestFallback: true });
      if (next) setUser(next);
    };

    syncUser();
    const timer = window.setTimeout(syncUser, 300);

    tg?.onEvent?.('viewportChanged', syncUser);
    return () => {
      window.clearTimeout(timer);
      tg?.offEvent?.('viewportChanged', syncUser);
    };
  }, []);

  return (
    <AppErrorBoundary>
      <AppContent user={user} />
    </AppErrorBoundary>
  );
}
