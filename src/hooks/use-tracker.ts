import { useEffect, useState, useCallback } from "react";
import {
  loadEntries,
  loadGoals,
  loadFavorites,
  loadWeights,
  saveEntries,
  saveGoals,
  saveFavorites,
  saveWeights,
  type FoodEntry,
  type Goals,
  type WeightEntry,
} from "@/lib/storage";

export function useTracker() {
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [goals, setGoals] = useState<Goals>(loadGoals());
  const [favorites, setFavorites] = useState<FoodEntry[]>([]);
  const [weights, setWeights] = useState<WeightEntry[]>([]);
  const [mounted, setMounted] = useState(false);

  const refresh = useCallback(() => {
    setEntries(loadEntries());
    setGoals(loadGoals());
    setFavorites(loadFavorites());
    setWeights(loadWeights());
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
  const updateEntry = (id: string, patch: Partial<Omit<FoodEntry, "id">>) => {
    saveEntries(loadEntries().map((e) => (e.id === id ? { ...e, ...patch } : e)));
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
  const updateFavorite = (id: string, patch: Partial<Omit<FoodEntry, "id">>) => {
    saveFavorites(loadFavorites().map((f) => (f.id === id ? { ...f, ...patch } : f)));
  };
  const addWeight = (w: Omit<WeightEntry, "id" | "timestamp"> & { timestamp?: number }) => {
    const entry: WeightEntry = { ...w, id: crypto.randomUUID(), timestamp: w.timestamp ?? Date.now() };
    saveWeights([entry, ...loadWeights()]);
  };
  const removeWeight = (id: string) => {
    saveWeights(loadWeights().filter((w) => w.id !== id));
  };

  return {
    entries,
    goals,
    favorites,
    weights,
    addEntry,
    updateEntry,
    removeEntry,
    updateGoals,
    addFavorite,
    removeFavorite,
    updateFavorite,
    addWeight,
    removeWeight,
    mounted,
  };
}
