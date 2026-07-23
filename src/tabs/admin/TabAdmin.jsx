import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useToast } from '../../context/ToastContext';
import AdminStats from './AdminStats';
import BackupCard from './BackupCard';
import CreateUserForm from './CreateUserForm';
import UserTable from './UserTable';
import ChangeRoleModal from './ChangeRoleModal';

// Tab Quan Tri - chi Admin don vi thay
export default function TabAdmin() {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingRoleUser, setEditingRoleUser] = useState(null);

  async function load() {
    setLoading(true);
    // RLS da loc: admin don vi chi thay profiles cung don vi
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('full_name', { ascending: true });
    if (error) showToast('Lỗi', 'Không tải được danh sách: ' + error.message, 'error');
    setUsers(data || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-7xl mx-auto p-4 space-y-6 fade-in">
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
          <i className="fa-solid fa-spinner fa-spin text-blue-500 text-2xl"></i>
        </div>
      ) : (
        <>
          <AdminStats users={users} />
          <BackupCard />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <CreateUserForm onCreated={load} />
            <UserTable
              users={users}
              onReload={load}
              onOpenChangeRole={(u) => setEditingRoleUser(u)}
            />
          </div>
        </>
      )}

      {editingRoleUser && (
        <ChangeRoleModal
          user={editingRoleUser}
          onClose={() => setEditingRoleUser(null)}
          onUpdated={() => { setEditingRoleUser(null); load(); }}
        />
      )}
    </div>
  );
}
