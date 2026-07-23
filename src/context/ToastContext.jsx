import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

// Hệ thống toast dùng chung — thay cho showToast() trong app HTML gốc
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const showToast = useCallback((title, message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts(prev => [...prev, { id, title, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-4 right-4 z-[100] space-y-2 max-w-sm">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`
              flex items-start gap-3 p-4 rounded-lg shadow-lg border fade-in
              ${t.type === 'success' ? 'bg-white border-green-200' : ''}
              ${t.type === 'error'   ? 'bg-white border-red-200'   : ''}
              ${t.type === 'info'    ? 'bg-white border-blue-200'  : ''}
            `}
          >
            <i className={`
              fa-solid text-lg mt-0.5
              ${t.type === 'success' ? 'fa-circle-check text-green-600' : ''}
              ${t.type === 'error'   ? 'fa-circle-xmark text-red-600'   : ''}
              ${t.type === 'info'    ? 'fa-circle-info text-blue-600'   : ''}
            `}></i>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">{t.title}</p>
              <p className="text-xs text-slate-600 mt-0.5">{t.message}</p>
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast phải dùng bên trong ToastProvider');
  return ctx;
}
