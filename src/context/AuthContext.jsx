import { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [donVi, setDonVi] = useState(null);   // Thông tin đơn vị (ten_day_du, la_cong_ty...)
  const [loading, setLoading] = useState(true);

  async function loadProfileAndDonVi(authUser) {
    // Lấy profile của user
    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (!prof) {
      setUser(authUser);
      setProfile(null);
      setDonVi(null);
      return;
    }

    // Lấy thông tin đơn vị của user
    const { data: dv } = await supabase
      .from('don_vi')
      .select('*')
      .eq('id', prof.don_vi_id)
      .single();

    setUser(authUser);
    setProfile(prof);
    setDonVi(dv);
  }

  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await loadProfileAndDonVi(session.user);
      }
      setLoading(false);
    }
    checkSession();
  }, []);

  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    await loadProfileAndDonVi(data.user);
  }

  async function logout() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setDonVi(null);
  }

  // Các cờ tiện dụng — mọi component dùng thay vì kiểm tra role thủ công
  const isCompanyLevel = profile?.role === 'company_viewer' || profile?.role === 'company_admin';
  const isCompanyAdmin = profile?.role === 'company_admin';
  const isCompanyViewer = profile?.role === 'company_viewer';
  const isAdmin = profile?.role === 'admin';
  const isUser = profile?.role === 'user';
  const isViewer = profile?.role === 'viewer';

  const value = {
    user, profile, donVi, loading,
    login, logout,
    reloadProfile: () => user && loadProfileAndDonVi(user),
    // Các cờ vai trò để component dùng
    isCompanyLevel, isCompanyAdmin, isCompanyViewer,
    isAdmin, isUser, isViewer,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải dùng bên trong AuthProvider');
  return ctx;
}
