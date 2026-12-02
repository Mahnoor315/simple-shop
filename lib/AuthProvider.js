"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

// A "context" is a shared box of data that every page can read.
// Here it holds: who is logged in (user) and their profile (name + role).
const AuthContext = createContext({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(undefined); // undefined = not loaded yet
  const [authReady, setAuthReady] = useState(false);

  // 1. Find out who is logged in, and listen for login/logout changes.
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setUser(data.session?.user ?? null);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // 2. When the user changes, load their profile row.
  const userId = user?.id;
  useEffect(() => {
    if (!authReady) return;
    if (!userId) {
      setProfile(null);
      return;
    }
    setProfile(undefined);
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => setProfile(data ?? null));
  }, [authReady, userId]);

  const loading = !authReady || (Boolean(userId) && profile === undefined);

  const value = {
    user,
    profile: profile ?? null,
    loading,
    isAdmin: profile?.role === "admin",
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useUser() {
  return useContext(AuthContext);
}
