import React, { createContext, useContext, useMemo } from "react";

const MizuAuthContext = createContext(null);

export function MizuAuthProvider({ eterniaUser, children }) {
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
    <MizuAuthContext.Provider value={value}>
      {children}
    </MizuAuthContext.Provider>
  );
}

export function useMizuAuth() {
  const ctx = useContext(MizuAuthContext);
  if (!ctx) {
    throw new Error("useMizuAuth must be used inside MizuAuthProvider");
  }
  return ctx;
}