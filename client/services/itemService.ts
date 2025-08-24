import { ID, Query } from 'appwrite';
import { databases, storage, DATABASE_ID, ITEMS_COLLECTION_ID, IMAGES_BUCKET_ID } from '@/lib/appwrite';
import { Item, SearchFilters } from '@shared/types';

export class ItemService {
  static async createItem(itemData: Omit<Item, '$id' | 'createdAt' | 'updatedAt'>): Promise<Item> {
    try {
      const now = new Date().toISOString();
      const item = await databases.createDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        ID.unique(),
        {
          ...itemData,
          createdAt: now,
          updatedAt: now,
        }
      );
      return item as unknown as Item;
    } catch (error) {
      console.error('Error creating item:', error?.message || error);
      throw error;
    }
  }

  static async getItems(filters?: SearchFilters): Promise<Item[]> {
    try {
      const queries = [Query.orderDesc('createdAt')];
      
      if (filters?.category) {
        queries.push(Query.equal('category', filters.category));
      }
      
      if (filters?.type) {
        queries.push(Query.equal('type', filters.type));
      }
      
      if (filters?.status) {
        queries.push(Query.equal('status', filters.status));
      }
      
      if (filters?.location) {
        queries.push(Query.search('location', filters.location));
      }

      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        queries
      );
      
      return response.documents as unknown as Item[];
    } catch (error) {
      console.error('Error getting items:', error?.message || error);
      throw error;
    }
  }

  static async getItemById(itemId: string): Promise<Item> {
    try {
      const item = await databases.getDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        itemId
      );
      return item as unknown as Item;
    } catch (error) {
      console.error('Error getting item:', error?.message || error);
      throw error;
    }
  }

  static async updateItem(itemId: string, updates: Partial<Item>): Promise<Item> {
    try {
      const { $id, ...updateData } = updates;
      const item = await databases.updateDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        itemId,
        {
          ...updateData,
          updatedAt: new Date().toISOString(),
        }
      );
      return item as unknown as Item;
    } catch (error) {
      console.error('Error updating item:', error?.message || error);
      throw error;
    }
  }

  static async deleteItem(itemId: string): Promise<void> {
    try {
      await databases.deleteDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        itemId
      );
    } catch (error) {
      console.error('Error deleting item:', error?.message || error);
      throw error;
    }
  }

  static async uploadImage(file: File): Promise<string> {
    try {
      const response = await storage.createFile(
        IMAGES_BUCKET_ID,
        ID.unique(),
        file
      );
      return response.$id;
    } catch (error) {
      console.error('Error uploading image:', error?.message || error);
      throw error;
    }
  }

  static getImageUrl(imageId: string): string {
    return storage.getFileView(IMAGES_BUCKET_ID, imageId).toString();
  }

  static async searchItems(query: string): Promise<Item[]> {
    try {
      const queries = [
        Query.orderDesc('createdAt'),
        Query.or([
          Query.search('title', query),
          Query.search('description', query),
          Query.search('tags', query),
          Query.search('location', query),
        ])
      ];

      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        queries
      );
      
      return response.documents as unknown as Item[];
    } catch (error) {
      console.error('Error searching items:', error?.message || error);
      throw error;
    }
  }

  static async getRecentItems(limit: number = 10): Promise<Item[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        [
          Query.orderDesc('createdAt'),
          Query.limit(limit)
        ]
      );
      
      return response.documents as unknown as Item[];
    } catch (error) {
      console.error('Error getting recent items:', error?.message || error);
      throw error;
    }
  }

  static async getUserItems(userId: string): Promise<Item[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        [
          Query.equal('userId', userId),
          Query.orderDesc('createdAt')
        ]
      );
      
      return response.documents as unknown as Item[];
    } catch (error) {
      console.error('Error getting user items:', error?.message || error);
      throw error;
    }
  }
}
