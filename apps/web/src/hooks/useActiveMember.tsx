import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { UserWithStats } from '@taskboard/shared';
import { useUsersLive } from './useTasks';

interface ActiveMemberContextValue {
  activeMemberId: string | null;
  activeMember: UserWithStats | null;
  setActiveMemberId: (id: string | null) => void;
}

const STORAGE_KEY = 'taskboard_active_member_id';

const ActiveMemberContext = createContext<ActiveMemberContextValue>({
  activeMemberId: null,
  activeMember: null,
  setActiveMemberId: () => {},
});

export function ActiveMemberProvider({ children }: { children: ReactNode }) {
  const { users } = useUsersLive();
  const [activeMemberId, setActiveMemberIdState] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (users.length === 0) return;
    if (!activeMemberId || !users.some((u) => u.id === activeMemberId)) {
      const firstId = users[0]?.id ?? null;
      setActiveMemberIdState(firstId);
      if (firstId) {
        try {
          window.localStorage.setItem(STORAGE_KEY, firstId);
        } catch {
          // ignore storage errors
        }
      }
    }
  }, [users, activeMemberId]);

  const setActiveMemberId = (id: string | null) => {
    setActiveMemberIdState(id);
    try {
      if (id) {
        window.localStorage.setItem(STORAGE_KEY, id);
      } else {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  };

  const activeMember = users.find((u) => u.id === activeMemberId) ?? null;

  return (
    <ActiveMemberContext.Provider value={{ activeMemberId, activeMember, setActiveMemberId }}>
      {children}
    </ActiveMemberContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useActiveMember(): ActiveMemberContextValue {
  return useContext(ActiveMemberContext);
}
