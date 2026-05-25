import { useEffect, useState, useCallback } from "react";
import {
  loadEntries,
  loadGoals,
  loadFavorites,
  saveEntries,
  saveGoals,
  saveFavorites,
  type FoodEntry,
  type Goals,
} from "@/lib/storage";

export function useTracker() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [goals, setGoals] = useState<Goals>(loadGoals());
  const [favorites, setFavorites] = useState<FoodEntry[]>([]);
  const [mounted, setMounted] = useState(false);

  const refresh = useCallback(() => {
    setEntries(loadEntries());
    setGoals(loadGoals());
    setFavorites(loadFavorites());
  }, []);

  useEffect(() => {
    setMounted(true);
    refresh();
    const handler = () => refresh();
    window.addEventListener("ct:update", handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener("ct:update", handler);
      window.removeEventListener("storage", handler);
    };
  }, [refresh]);

  const addEntry = (e: Omit<FoodEntry, "id" | "timestamp"> & { timestamp?: number }) => {
    const entry: FoodEntry = {
      ...e,
      id: crypto.randomUUID(),
      timestamp: e.timestamp ?? Date.now(),
    };
    saveEntries([entry, ...loadEntries()]);
  };
  const removeEntry = (id: string) => {
    saveEntries(loadEntries().filter((e) => e.id !== id));
  };
  const updateGoals = (g: Goals) => saveGoals(g);
  const addFavorite = (e: FoodEntry) => {
    const favs = loadFavorites();
    if (favs.some((f) => f.name.toLowerCase() === e.name.toLowerCase())) return;
    saveFavorites([{ ...e, id: crypto.randomUUID() }, ...favs].slice(0, 30));
  };
  const removeFavorite = (id: string) => {
    saveFavorites(loadFavorites().filter((f) => f.id !== id));
  };

  return { entries, goals, favorites, addEntry, removeEntry, updateGoals, addFavorite, removeFavorite, mounted };
}
