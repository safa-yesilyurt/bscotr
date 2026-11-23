import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getFavorites, toggleFavorite as toggleFavoriteApi } from '../api/customer';
import { useAuth } from './AuthContext';

const FavoritesContext = createContext(null);

export function FavoritesProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(false);

  const refreshFavorites = useCallback(async () => {
    if (!isAuthenticated) {
      setFavorites([]);
      return [];
    }
    setLoading(true);
    try {
      const data = await getFavorites();
      setFavorites(Array.isArray(data) ? data : []);
      return data;
    } catch {
      return [];
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshFavorites();
  }, [refreshFavorites]);

  const favoriteIds = useMemo(
    () => new Set(favorites.map((p) => p.id)),
    [favorites]
  );

  const toggleFavorite = useCallback(
    async (productId) => {
      const result = await toggleFavoriteApi(productId);
      await refreshFavorites();
      return Boolean(result?.favorited ?? result?.favorite);
    },
    [refreshFavorites]
  );

  const value = useMemo(
    () => ({
      favorites,
      favoriteIds,
      loading,
      refreshFavorites,
      toggleFavorite,
      isFavorite: (productId) => favoriteIds.has(productId),
    }),
    [favorites, favoriteIds, loading, refreshFavorites, toggleFavorite]
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites() {
  const ctx = useContext(FavoritesContext);
  if (!ctx) throw new Error('useFavorites must be used within FavoritesProvider');
  return ctx;
}
