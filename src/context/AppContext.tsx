import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";

import type { Session } from "@supabase/supabase-js";
import type { AppUser } from "../lib/types";
import { supabase } from "../lib/supabase";

interface AppContextValue {
  currentUser: AppUser | null;
  setCurrentUser: (u: AppUser | null) => void;

  users: AppUser[];
  loadUsers: () => Promise<void>;

  unreadCount: number;
  refreshUnread: () => Promise<void>;

  session: Session | null;
  authLoading: boolean;

  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [currentUser, setCurrentUser] =
    useState<AppUser | null>(null);

  const [users, setUsers] = useState<AppUser[]>([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const [session, setSession] =
    useState<Session | null>(null);

  const [authLoading, setAuthLoading] =
    useState(true);

  // ===========================
  // Load Logged User Profile
  // ===========================

  const loadProfile = async (authId: string) => {
  console.log("========== LOGIN ==========");
  console.log("Auth ID:", authId);

  const { data, error } = await supabase
    .from("app_users")
    .select("*")
    .eq("auth_id", authId)
    .maybeSingle();

  console.log("Query Error:", error);
  console.log("Profile:", data);

  if (data) {
    setCurrentUser(data);
  } else {
    setCurrentUser(null);
  }
};

  // ===========================
  // Users
  // ===========================

  const loadUsers = useCallback(async () => {
    const { data } = await supabase
      .from("app_users")
      .select("*")
      .order("full_name");

    if (data) {
      setUsers(data);
    }
  }, []);

  // ===========================
  // Notifications
  // ===========================

  const refreshUnread = useCallback(async () => {
    const { count } = await supabase
      .from("notifications")
      .select("id", {
        head: true,
        count: "exact",
      })
      .eq("is_read", false);

    setUnreadCount(count ?? 0);
  }, []);

  // ===========================
  // Sign Out
  // ===========================

  const signOut = async () => {
    await supabase.auth.signOut();

    setSession(null);
    setCurrentUser(null);
  };

  // ===========================
  // Authentication
  // ===========================

  useEffect(() => {
    async function initializeAuth() {
      setAuthLoading(true);

      try {
        const url = new URL(window.location.href);

        const code = url.searchParams.get("code");

        if (code) {
          console.log("Exchange auth code...");

          const { error } =
            await supabase.auth.exchangeCodeForSession(code);

          if (error) {
            console.error(error);
          }
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();

        setSession(session);

        if (session?.user) {
          await loadProfile(session.user.id);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setAuthLoading(false);
      }
    }

    initializeAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        setSession(session);

        if (session?.user) {
          await loadProfile(session.user.id);
        } else {
          setCurrentUser(null);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // ===========================
  // Load App Data
  // ===========================

  useEffect(() => {
    if (!currentUser) return;

    loadUsers();
    refreshUnread();
  }, [
    currentUser,
    loadUsers,
    refreshUnread,
  ]);

  return (
    <AppContext.Provider
      value={{
        currentUser,
        setCurrentUser,

        users,
        loadUsers,

        unreadCount,
        refreshUnread,

        session,
        authLoading,

        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);

  if (!context) {
    throw new Error(
      "useApp must be used inside AppProvider"
    );
  }

  return context;
}