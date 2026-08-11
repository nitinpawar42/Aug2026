import { createContext, useContext, useEffect, useReducer, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('bb_token');
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('bb_token'))
      .finally(() => setLoading(false));
  }, []);

  async function login(email, password) {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('bb_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(payload) {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('bb_token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function updateProfile(payload) {
    const { data } = await api.put('/auth/profile', payload);
    localStorage.setItem('bb_token', data.token);
    setUser(data.user);
    return data.user;
  }

  function logout() {
    localStorage.removeItem('bb_token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, updateProfile, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

const CartContext = createContext(null);

function cartReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE':
      return action.items;
    case 'ADD': {
      const existing = state.find((i) => i.product_id === action.item.product_id);
      if (existing) {
        return state.map((i) =>
          i.product_id === action.item.product_id
            ? { ...i, quantity: i.quantity + action.item.quantity }
            : i
        );
      }
      return [...state, action.item];
    }
    case 'UPDATE':
      return state
        .map((i) =>
          i.product_id === action.product_id ? { ...i, quantity: action.quantity } : i
        )
        .filter((i) => i.quantity > 0);
    case 'REMOVE':
      return state.filter((i) => i.product_id !== action.product_id);
    case 'CLEAR':
      return [];
    default:
      return state;
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, []);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('bb_cart');
      if (raw) dispatch({ type: 'HYDRATE', items: JSON.parse(raw) });
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('bb_cart', JSON.stringify(items));
  }, [items]);

  const count = items.reduce((n, i) => n + i.quantity, 0);
  const subtotal = items.reduce((n, i) => n + i.price * i.quantity, 0);

  function addItem(product, quantity = 1) {
    dispatch({
      type: 'ADD',
      item: {
        product_id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        weight_grams: product.weight_grams,
        quantity,
      },
    });
  }

  return (
    <CartContext.Provider
      value={{
        items,
        count,
        subtotal,
        addItem,
        updateQty: (product_id, quantity) => dispatch({ type: 'UPDATE', product_id, quantity }),
        removeItem: (product_id) => dispatch({ type: 'REMOVE', product_id }),
        clearCart: () => dispatch({ type: 'CLEAR' }),
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
