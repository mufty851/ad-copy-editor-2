import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

const NavGuardContext = createContext(null);

const LEAVE_MESSAGE = 'Leave page? Data will be lost.';

export function NavGuardProvider({ children }) {
  const [dirty, setDirty] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (!dirty) return;
    const handler = e => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [dirty]);

  const confirmNavigate = useCallback((to) => {
    if (dirty && !window.confirm(LEAVE_MESSAGE)) return false;
    setDirty(false);
    navigate(to);
    return true;
  }, [dirty, navigate]);

  return (
    <NavGuardContext.Provider value={{ dirty, setDirty, confirmNavigate }}>
      {children}
    </NavGuardContext.Provider>
  );
}

export function useNavGuard() {
  const ctx = useContext(NavGuardContext);
  if (!ctx) throw new Error('useNavGuard must be used inside NavGuardProvider');
  return ctx;
}

export function useNavGuardOwner() {
  const { setDirty, confirmNavigate, dirty } = useNavGuard();
  useEffect(() => () => setDirty(false), [setDirty]);
  return { setDirty, confirmNavigate, dirty };
}

export function GuardedLink({ to, className, children, ...rest }) {
  const { confirmNavigate } = useNavGuard();
  return (
    <a
      href={to}
      onClick={e => { e.preventDefault(); confirmNavigate(to); }}
      className={className}
      {...rest}
    >
      {children}
    </a>
  );
}
