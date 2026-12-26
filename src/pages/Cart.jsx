import { useNavigate } from 'react-router-dom';
import { Plus, Minus, Trash2, ShoppingBag } from 'lucide-react';

export default function Cart({ cart, updateQty, removeFromCart, clearCart }) {
  const navigate = useNavigate();
  const total = cart.reduce((s, i) => s + i.price * i.qty, 0);

  if (cart.length === 0) {
    return (
      <div className="page empty-state fade-in">
        <ShoppingBag size={54} color="#F28C28" />
        <h2>Savatchangiz bo‘sh</h2>
        <p>Menyudan sevimli milliy taomlaringizni tanlang</p>
        <button className="btn-primary" onClick={() => navigate('/')}>
          Menyuga qaytish
        </button>
      </div>
    );
  }

  return (
    <div className="page fade-in">
      <div className="page-top">
        <h2>Savatcha</h2>
        <button className="btn-text-danger" onClick={clearCart}>Tozalash</button>
      </div>

      <div className="cart-list">
        {cart.map((item) => (
          <div key={item.id} className="cart-item slide-up">
            <img src={item.image} alt={item.name} />
            <div className="cart-item-info">
              <h4>{item.name}</h4>
              <p className="price">{(item.price * item.qty).toLocaleString()} so‘m</p>
              <div className="cart-actions">
                <div className="qty-control">
                  <button onClick={() => updateQty(item.id, -1)}><Minus size={14} /></button>
                  <span>{item.qty}</span>
                  <button onClick={() => updateQty(item.id, 1)}><Plus size={14} /></button>
                </div>
                <button className="btn-icon-danger" onClick={() => removeFromCart(item.id)}>
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <div className="summary-row">
          <span>Jami:</span>
          <strong>{total.toLocaleString()} so‘m</strong>
        </div>
        <button className="btn-primary" onClick={() => navigate('/checkout')}>
          Buyurtma qilish
        </button>
      </div>
    </div>
  );
}
