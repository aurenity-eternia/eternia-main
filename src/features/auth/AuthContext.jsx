import React, { createContext, useContext, useMemo } from "react";

const SaaraAuthContext = createContext(null);

export function SaaraAuthProvider({ eterniaUser, children }) {
  const value = useMemo(() => {
    if (!eterniaUser?.id) {
      return { user: null, isAuthenticated: false };
    }

    return {
      user: {
        id: String(eterniaUser.id), // public.profiles.id -> public.users.eternia_profile_id
        username: eterniaUser.username || eterniaUser.public_id || "Eternia User",
        display_name: eterniaUser.username || eterniaUser.public_id || "Eternia User",
        public_id: eterniaUser.public_id || "",
      },
      isAuthenticated: true,
    };
  }, [eterniaUser]);

  return (
    <SaaraAuthContext.Provider value={value}>
      {children}
    </SaaraAuthContext.Provider>
  );
}

export function useSaaraAuth() {
  const ctx = useContext(SaaraAuthContext);
  if (!ctx) {
    throw new Error("useSaaraAuth must be used inside SaaraAuthProvider");
  }
  return ctx;
}