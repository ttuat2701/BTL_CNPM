import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api';

const STORAGE_KEY = 'moclan_current_user';

const AuthContext = createContext(null);

function readStoredUser() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function persistUser(user) {
  try {
    if (user) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  } catch (error) {
    return null;
  }
  return null;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser);
  const [initializing, setInitializing] = useState(true);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const saveUser = useCallback((nextUser) => {
    userRef.current = nextUser;
    persistUser(nextUser);
    setUser(nextUser);
  }, []);

  useEffect(() => {
    let active = true;
    const stored = readStoredUser();
    if (!stored || !stored.id) {
      setInitializing(false);
      return undefined;
    }
    api
      .getUser(stored.id)
      .then((fresh) => {
        if (!active) return;
        if (!fresh || fresh.status === 'locked') {
          saveUser(null);
        } else {
          saveUser(fresh);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, [saveUser]);

  const login = useCallback(
    async (email, password) => {
      const users = await api.getUsers();
      const normalized = String(email || '').trim().toLowerCase();
      const found = users.find((item) => String(item.email || '').toLowerCase() === normalized);
      if (!found || found.password !== password) {
        throw new Error('Email hoặc mật khẩu không chính xác.');
      }
      if (found.status === 'locked') {
        throw new Error('Tài khoản của bạn đã bị khóa. Vui lòng liên hệ bộ phận chăm sóc khách hàng.');
      }
      saveUser(found);
      return found;
    },
    [saveUser]
  );

  const register = useCallback(
    async ({ name, email, password, phone }) => {
      const normalized = String(email || '').trim().toLowerCase();
      const users = await api.getUsers();
      if (users.some((item) => String(item.email || '').toLowerCase() === normalized)) {
        throw new Error('Email này đã được đăng ký. Vui lòng đăng nhập hoặc sử dụng email khác.');
      }
      const created = await api.createUser({
        name: String(name || '').trim(),
        email: normalized,
        password,
        phone: String(phone || '').trim(),
        role: 'customer',
        status: 'active',
        wishlist: [],
        createdAt: new Date().toISOString()
      });
      saveUser(created);
      return created;
    },
    [saveUser]
  );

  const logout = useCallback(() => {
    saveUser(null);
  }, [saveUser]);

  const refreshUser = useCallback(async () => {
    const current = userRef.current;
    if (!current) return null;
    try {
      const fresh = await api.getUser(current.id);
      if (!fresh || fresh.status === 'locked') {
        saveUser(null);
        return null;
      }
      saveUser(fresh);
      return fresh;
    } catch (error) {
      return current;
    }
  }, [saveUser]);

  const updateProfile = useCallback(
    async (patch) => {
      const current = userRef.current;
      if (!current) throw new Error('Bạn cần đăng nhập để cập nhật thông tin.');
      const updated = await api.updateUser(current.id, patch);
      saveUser(updated);
      return updated;
    },
    [saveUser]
  );

  const toggleWishlist = useCallback(
    async (roomId) => {
      const current = userRef.current;
      if (!current) throw new Error('Vui lòng đăng nhập để lưu phòng yêu thích.');
      const wishlist = Array.isArray(current.wishlist) ? current.wishlist : [];
      const exists = wishlist.some((id) => Number(id) === Number(roomId));
      const nextWishlist = exists
        ? wishlist.filter((id) => Number(id) !== Number(roomId))
        : [...wishlist, Number(roomId)];
      const updated = await api.updateUser(current.id, { wishlist: nextWishlist });
      saveUser(updated);
      return !exists;
    },
    [saveUser]
  );

  const value = useMemo(
    () => ({
      user,
      initializing,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      refreshUser,
      updateProfile,
      toggleWishlist
    }),
    [user, initializing, login, register, logout, refreshUser, updateProfile, toggleWishlist]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth phải được dùng bên trong AuthProvider');
  return context;
}
