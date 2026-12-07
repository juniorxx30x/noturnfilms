const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

const ProfileContext = createContext(null);
const STORAGE_KEY = "noturn_active_profile";

export function ProfileProvider({ children }) {
  const [profiles, setProfiles] = useState([]);
  const [activeProfile, setActiveProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfiles = useCallback(async () => {
    try {
      const list = await db.entities.Profile.list("-created_date", 50);
      setProfiles(list);
      const storedId = localStorage.getItem(STORAGE_KEY);
      const match = list.find((p) => p.id === storedId);
      if (match) setActiveProfile(match);
    } catch (err) {
      setProfiles([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const selectProfile = (profile) => {
    setActiveProfile(profile);
    if (profile) localStorage.setItem(STORAGE_KEY, profile.id);
    else localStorage.removeItem(STORAGE_KEY);
  };

  const createProfile = async (data) => {
    const created = await db.entities.Profile.create(data);
    await loadProfiles();
    return created;
  };

  const updateProfile = async (id, data) => {
    await db.entities.Profile.update(id, data);
    await loadProfiles();
    if (activeProfile?.id === id) {
      const fresh = await db.entities.Profile.get(id);
      setActiveProfile(fresh);
    }
  };

  const deleteProfile = async (id) => {
    await db.entities.Profile.delete(id);
    if (activeProfile?.id === id) selectProfile(null);
    await loadProfiles();
  };

  const value = {
    profiles,
    activeProfile,
    loading,
    selectProfile,
    createProfile,
    updateProfile,
    deleteProfile,
    reload: loadProfiles,
  };

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const ctx = useContext(ProfileContext);
  if (!ctx) throw new Error("useProfile must be used within ProfileProvider");
  return ctx;
}

export const AVATAR_COLORS = [
  "#ef4444", "#f97316", "#ec4899", "#a855f7", "#6366f1", "#06b6d4", "#10b981", "#f59e0b"
];

export const DEFAULT_AVATARS = [
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=200&h=200&fit=crop",
  "https://images.unsplash.com/photo-1536440136628-849c177e76a7?w=200&h=200&fit=crop",
  "https://images.unsplash.com/photo-1485846234645-a62644f84728?w=200&h=200&fit=crop",
  "https://images.unsplash.com/photo-1574267432553-4d463f1e2cce?w=200&h=200&fit=crop",
];