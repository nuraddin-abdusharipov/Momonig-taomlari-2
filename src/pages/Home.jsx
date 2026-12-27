import { useState } from 'react';
import { Plus, Minus } from 'lucide-react';
import logo from '../assets/momonign_taomlari.jpg';
import { CATEGORIES, MENU_ITEMS } from '../data/menuData';

export default function Home({ cart, addToCart, updateQty }) {
  const [activeCat, setActiveCat] = useState('Barchasi');

  const filtered =
    activeCat === 'Barchasi'
      ? MENU_ITEMS
      : MENU_ITEMS.filter((item) => item.category === activeCat);

  const getQty = (id) => cart.find((i) => i.id === id)?.qty || 0;

  return (
    <div className="page fade-in">
      <header className="hero-header">
        <img src={logo} alt="Momonining Taomlari 2" className="brand-logo" />
        <div>
          <h1>Momonining Taomlari 2</h1>
          <p>Issiq va mazali milliy taomlar</p>
        </div>
      </header>

      <div className="filter-scroll">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`filter-pill ${activeCat === cat ? 'active' : ''}`}
            onClick={() => setActiveCat(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="menu-grid">
        {filtered.map((item) => {
          const qty = getQty(item.id);
          const hasPrice = Number(item.price) > 0;
          return (
            <div key={item.id} className="food-card slide-up">
              <img src={item.image} alt={item.name} />
              <div className="food-info">
                <h3>{item.name}</h3>
                <p className="food-desc">{item.desc}</p>
                <div className="food-bottom">
                  <span className="price">
                    {hasPrice ? `${item.price.toLocaleString()} so‘m` : 'Narxi ko‘rsatilmagan'}
                  </span>
                  {!hasPrice ? (
                    <button className="btn-add" disabled>
                      Tez kunda
                    </button>
                  ) : qty === 0 ? (
                    <button className="btn-add" onClick={() => addToCart(item)}>
                      <Plus size={16} /> Qo‘shish
                    </button>
                  ) : (
                    <div className="qty-control">
                      <button onClick={() => updateQty(item.id, -1)}><Minus size={14} /></button>
                      <span>{qty}</span>
                      <button onClick={() => updateQty(item.id, 1)}><Plus size={14} /></button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
