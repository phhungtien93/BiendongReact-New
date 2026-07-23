import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

// Hook load danh mục tuyến (RLS tự lọc theo đơn vị) và thiết bị (dùng chung)
export default function useDanhMuc() {
  const [tuyens, setTuyens] = useState([]);
  const [thietBis, setThietBis] = useState([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const [{ data: tuyenData }, { data: tbData }] = await Promise.all([
      supabase.from('dm_tuyen').select('id, ten_tuyen').order('ten_tuyen'),
      supabase.from('dm_thiet_bi').select('id, ten_thiet_bi').order('ten_thiet_bi'),
    ]);
    setTuyens(tuyenData || []);
    setThietBis(tbData || []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  return { tuyens, thietBis, loading, reload: load };
}
