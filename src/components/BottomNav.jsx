import { NavLink } from 'react-router-dom';
import { Home, ShoppingBag, ClipboardList, User } from 'lucide-react';

export default function BottomNav({ totalCount }) {
  return (
    <nav className="bottom-nav">
      <NavLink to="/" end className="nav-item">
        <Home size={22} />
        <span>Menyu</span>
      </NavLink>
      <NavLink to="/cart" className="nav-item cart-nav">
        <div className="icon-wrap">
          <ShoppingBag size={22} />
          {totalCount > 0 && <span className="badge">{totalCount}</span>}
        </div>
        <span>Savat</span>
      </NavLink>
      <NavLink to="/my-orders" className="nav-item">
        <ClipboardList size={22} />
        <span>Buyurtmalar</span>
      </NavLink>
      <NavLink to="/profile" className="nav-item">
        <User size={22} />
        <span>Profil</span>
      </NavLink>
    </nav>
  );
}
