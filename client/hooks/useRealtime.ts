import { useState, useEffect } from 'react';
import { Item } from '@shared/types';

export function useRealtimeItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Load items from real storage
    const loadItems = async () => {
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const allItems = DataStorage.getItems();

        // Sort by creation date (newest first) and limit to recent items
        const recentItems = allItems
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 20);

        setItems(recentItems);
        console.log('Loaded real items from storage:', recentItems.length);
      } catch (error) {
        console.error('Error loading items:', error?.message || error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadItems();

    // Set up polling to refresh items every 30 seconds for real-time effect
    const interval = setInterval(loadItems, 30000);

    // Listen for storage changes from other tabs
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'findit_items') {
        loadItems();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  return { items, loading };
}

export function useItemSearch(query: string, filters?: any) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setItems([]);
      return;
    }

    const searchItems = async () => {
      setLoading(true);
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const results = DataStorage.searchItems(query);
        setItems(results);
      } catch (error) {
        console.error('Error searching items:', error?.message || error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    const debounceTimer = setTimeout(searchItems, 300);
    return () => clearTimeout(debounceTimer);
  }, [query, filters]);

  return { items, loading };
}

export function useUserItems(userId: string) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) {
      setItems([]);
      setLoading(false);
      return;
    }

    const loadUserItems = async () => {
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const userItems = DataStorage.getUserItems(userId);
        setItems(userItems);
      } catch (error) {
        console.error('Error loading user items:', error?.message || error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadUserItems();

    // Listen for storage changes
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'findit_items') {
        loadUserItems();
      }
    };

    window.addEventListener('storage', handleStorageChange);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, [userId]);

  return { items, loading };
}
