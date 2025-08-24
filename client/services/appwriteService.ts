import { ID, Query, Permission, Role } from 'appwrite';
import { account, databases, storage, DATABASE_ID, ITEMS_COLLECTION_ID, MATCHES_COLLECTION_ID, NOTIFICATIONS_COLLECTION_ID, IMAGES_BUCKET_ID } from '@/lib/appwrite';
import { Item, ItemMatch, Notification, User } from '@shared/types';

export class AppwriteService {
  // Helper methods for data conversion
  private static parseContactInfo(contactInfoString: string): { name: string; email: string; phone?: string } {
    try {
      return JSON.parse(contactInfoString || '{}');
    } catch {
      return { name: '', email: '' };
    }
  }

  private static stringifyContactInfo(contactInfo: { name: string; email: string; phone?: string }): string {
    return JSON.stringify(contactInfo);
  }

  private static parseStringArray(arrayString: string): string[] {
    try {
      return JSON.parse(arrayString || '[]');
    } catch {
      return [];
    }
  }

  private static stringifyArray(array: string[]): string {
    return JSON.stringify(array || []);
  }

  private static parseTags(tagsString: string): string[] {
    if (!tagsString) return [];
    return tagsString.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
  }

  private static stringifyTags(tags: string[]): string {
    return (tags || []).join(',');
  }

  // Authentication methods
  static async getCurrentUser(): Promise<User | null> {
    try {
      const session = await account.get();
      const prefs = await account.getPrefs();
      
      return {
        $id: session.$id,
        name: session.name,
        email: session.email,
        isAdmin: prefs.isAdmin === true || session.email === 'admin@findit.com',
        phone: prefs.phone || '',
      };
    } catch (error) {
      return null;
    }
  }

  static async login(email: string, password: string): Promise<User> {
    try {
      await account.createEmailPasswordSession(email, password);
      const user = await this.getCurrentUser();
      if (!user) throw new Error('Failed to get user after login');
      return user;
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  }

  static async register(email: string, password: string, name: string): Promise<User> {
    try {
      console.log('Attempting to register user:', { email, name });
      const response = await account.create(ID.unique(), email, password, name);
      console.log('User created successfully:', response.$id);

      await account.createEmailPasswordSession(email, password);
      console.log('Session created successfully');

      // Set user preferences
      await account.updatePrefs({
        isAdmin: false,
        phone: '',
      });

      const user = await this.getCurrentUser();
      if (!user) throw new Error('Failed to get user after registration');
      return user;
    } catch (error: any) {
      console.error('Registration error:', error);

      // Provide more specific error messages
      if (error.message?.includes('Failed to fetch')) {
        throw new Error('Cannot connect to Appwrite server. Please check your internet connection and Appwrite configuration.');
      } else if (error.code === 409) {
        throw new Error('A user with this email already exists.');
      } else if (error.code === 400) {
        throw new Error('Invalid email or password format.');
      } else {
        throw new Error(error.message || 'Registration failed. Please try again.');
      }
    }
  }

  static async createPhoneSession(phone: string): Promise<string> {
    try {
      console.log('Attempting to create phone session for:', phone);
      const response = await account.createPhoneToken(ID.unique(), phone);
      console.log('Phone session created:', response.userId);
      return response.userId;
    } catch (error: any) {
      console.error('Phone session error:', error);

      if (error.message?.includes('Failed to fetch')) {
        throw new Error('Cannot connect to Appwrite server. Please check your internet connection and Appwrite configuration.');
      } else if (error.code === 400) {
        throw new Error('Invalid phone number format. Please include country code (e.g., +1234567890).');
      } else if (error.code === 401) {
        throw new Error('Phone authentication is not configured. Please contact support.');
      } else {
        throw new Error(error.message || 'Failed to send OTP. Please try again.');
      }
    }
  }

  static async verifyPhoneOTP(userId: string, secret: string, otp: string): Promise<User> {
    try {
      await account.createSession(userId, secret);
      const user = await this.getCurrentUser();
      if (!user) throw new Error('Failed to get user after OTP verification');
      return user;
    } catch (error: any) {
      throw new Error(error.message || 'OTP verification failed');
    }
  }

  static async registerWithPhone(phone: string, name: string): Promise<string> {
    try {
      // Create phone token for new user registration
      const response = await account.createPhoneToken(ID.unique(), phone);

      // Store name in user preferences after verification
      // Note: We'll set preferences after OTP verification
      return response.userId;
    } catch (error: any) {
      throw new Error(error.message || 'Failed to start phone registration');
    }
  }

  static async logout(): Promise<void> {
    try {
      await account.deleteSession('current');
    } catch (error: any) {
      throw new Error(error.message || 'Logout failed');
    }
  }

  static async updateUserPrefs(updates: Partial<{ phone: string; isAdmin: boolean }>): Promise<void> {
    try {
      const currentPrefs = await account.getPrefs();
      await account.updatePrefs({
        ...currentPrefs,
        ...updates,
      });
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update preferences');
    }
  }

  // Items methods
  static async getItems(limit: number = 100): Promise<Item[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        [
          Query.orderDesc('$createdAt'),
          Query.limit(limit)
        ]
      );
      
      return response.documents.map(doc => ({
        $id: doc.$id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        location: doc.location,
        dateReported: doc.dateReported,
        status: doc.status,
        type: doc.type,
        contactInfo: this.parseContactInfo(doc.contactInfo),
        images: this.parseStringArray(doc.images),
        userId: doc.userId,
        isVerified: doc.isVerified || false,
        tags: this.parseTags(doc.tags),
        matchedWith: doc.matchedWith,
        createdAt: doc.$createdAt,
        updatedAt: doc.$updatedAt,
      }));
    } catch (error: any) {
      console.error('Error getting items:', error);
      return [];
    }
  }

  static async getUserItems(userId: string): Promise<Item[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        [
          Query.equal('userId', userId),
          Query.orderDesc('$createdAt')
        ]
      );
      
      return response.documents.map(doc => ({
        $id: doc.$id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        location: doc.location,
        dateReported: doc.dateReported,
        status: doc.status,
        type: doc.type,
        contactInfo: this.parseContactInfo(doc.contactInfo),
        images: this.parseStringArray(doc.images),
        userId: doc.userId,
        isVerified: doc.isVerified || false,
        tags: this.parseTags(doc.tags),
        matchedWith: doc.matchedWith,
        createdAt: doc.$createdAt,
        updatedAt: doc.$updatedAt,
      }));
    } catch (error: any) {
      console.error('Error getting user items:', error);
      return [];
    }
  }

  static async createItem(item: Omit<Item, '$id' | 'createdAt' | 'updatedAt'>): Promise<Item> {
    try {
      const response = await databases.createDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        ID.unique(),
        {
          title: item.title,
          description: item.description,
          category: item.category,
          location: item.location,
          dateReported: item.dateReported,
          status: item.status,
          type: item.type,
          contactInfo: this.stringifyContactInfo(item.contactInfo),
          images: this.stringifyArray(item.images || []),
          userId: item.userId,
          isVerified: item.isVerified || false,
          tags: this.stringifyTags(item.tags || []),
          matchedWith: item.matchedWith,
        },
        [
          Permission.read(Role.any()),
          Permission.update(Role.user(item.userId)),
          Permission.delete(Role.user(item.userId)),
        ]
      );

      return {
        $id: response.$id,
        title: response.title,
        description: response.description,
        category: response.category,
        location: response.location,
        dateReported: response.dateReported,
        status: response.status,
        type: response.type,
        contactInfo: this.parseContactInfo(response.contactInfo),
        images: this.parseStringArray(response.images),
        userId: response.userId,
        isVerified: response.isVerified || false,
        tags: this.parseTags(response.tags),
        matchedWith: response.matchedWith,
        createdAt: response.$createdAt,
        updatedAt: response.$updatedAt,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to create item');
    }
  }

  static async updateItem(itemId: string, updates: Partial<Item>): Promise<Item> {
    try {
      // Remove $id from updates since it's not updatable
      const { $id, createdAt, updatedAt, ...updateData } = updates;

      const response = await databases.updateDocument(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        itemId,
        updateData
      );

      return {
        $id: response.$id,
        title: response.title,
        description: response.description,
        category: response.category,
        location: response.location,
        dateReported: response.dateReported,
        status: response.status,
        type: response.type,
        contactInfo: this.parseContactInfo(response.contactInfo),
        images: this.parseStringArray(response.images),
        userId: response.userId,
        isVerified: response.isVerified || false,
        tags: this.parseTags(response.tags),
        matchedWith: response.matchedWith,
        createdAt: response.$createdAt,
        updatedAt: response.$updatedAt,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update item');
    }
  }

  static async deleteItem(itemId: string): Promise<void> {
    try {
      await databases.deleteDocument(DATABASE_ID, ITEMS_COLLECTION_ID, itemId);
    } catch (error: any) {
      throw new Error(error.message || 'Failed to delete item');
    }
  }

  static async searchItems(query: string): Promise<Item[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        ITEMS_COLLECTION_ID,
        [
          Query.or([
            Query.search('title', query),
            Query.search('description', query),
            Query.search('location', query),
            Query.search('category', query),
          ]),
          Query.orderDesc('$createdAt')
        ]
      );
      
      return response.documents.map(doc => ({
        $id: doc.$id,
        title: doc.title,
        description: doc.description,
        category: doc.category,
        location: doc.location,
        dateReported: doc.dateReported,
        status: doc.status,
        type: doc.type,
        contactInfo: this.parseContactInfo(doc.contactInfo),
        images: this.parseStringArray(doc.images),
        userId: doc.userId,
        isVerified: doc.isVerified || false,
        tags: this.parseTags(doc.tags),
        matchedWith: doc.matchedWith,
        createdAt: doc.$createdAt,
        updatedAt: doc.$updatedAt,
      }));
    } catch (error: any) {
      console.error('Error searching items:', error);
      return [];
    }
  }

  // Matches methods
  static async getMatches(): Promise<ItemMatch[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        [Query.orderDesc('$createdAt')]
      );
      
      return response.documents.map(doc => ({
        $id: doc.$id,
        lostItemId: doc.lostItemId,
        foundItemId: doc.foundItemId,
        matchScore: doc.matchScore,
        isConfirmed: doc.isConfirmed || false,
        confirmedBy: doc.confirmedBy,
        createdAt: doc.$createdAt,
      }));
    } catch (error: any) {
      console.error('Error getting matches:', error);
      return [];
    }
  }

  static async createMatch(match: Omit<ItemMatch, '$id'>): Promise<ItemMatch> {
    try {
      const response = await databases.createDocument(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        ID.unique(),
        {
          lostItemId: match.lostItemId,
          foundItemId: match.foundItemId,
          matchScore: match.matchScore,
          isConfirmed: match.isConfirmed || false,
          confirmedBy: match.confirmedBy,
        },
        [Permission.read(Role.any())]
      );

      return {
        $id: response.$id,
        lostItemId: response.lostItemId,
        foundItemId: response.foundItemId,
        matchScore: response.matchScore,
        isConfirmed: response.isConfirmed || false,
        confirmedBy: response.confirmedBy,
        createdAt: response.$createdAt,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to create match');
    }
  }

  static async updateMatch(matchId: string, updates: Partial<ItemMatch>): Promise<ItemMatch> {
    try {
      // Remove $id and createdAt from updates since they're not updatable
      const { $id, createdAt, ...updateData } = updates;

      const response = await databases.updateDocument(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        matchId,
        updateData
      );

      return {
        $id: response.$id,
        lostItemId: response.lostItemId,
        foundItemId: response.foundItemId,
        matchScore: response.matchScore,
        isConfirmed: response.isConfirmed || false,
        confirmedBy: response.confirmedBy,
        createdAt: response.$createdAt,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to update match');
    }
  }

  // Notifications methods
  static async getUserNotifications(userId: string): Promise<Notification[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        [
          Query.equal('userId', userId),
          Query.orderDesc('$createdAt'),
          Query.limit(50)
        ]
      );
      
      return response.documents.map(doc => ({
        $id: doc.$id,
        userId: doc.userId,
        title: doc.title,
        message: doc.message,
        type: doc.type,
        isRead: doc.isRead || false,
        relatedItemId: doc.relatedItemId,
        createdAt: doc.$createdAt,
      }));
    } catch (error: any) {
      console.error('Error getting notifications:', error);
      return [];
    }
  }

  static async createNotification(notification: Omit<Notification, '$id'>): Promise<Notification> {
    try {
      const response = await databases.createDocument(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        ID.unique(),
        {
          userId: notification.userId,
          title: notification.title,
          message: notification.message,
          type: notification.type,
          isRead: notification.isRead || false,
          relatedItemId: notification.relatedItemId,
        },
        [
          Permission.read(Role.user(notification.userId)),
          Permission.update(Role.user(notification.userId)),
        ]
      );

      return {
        $id: response.$id,
        userId: response.userId,
        title: response.title,
        message: response.message,
        type: response.type,
        isRead: response.isRead || false,
        relatedItemId: response.relatedItemId,
        createdAt: response.$createdAt,
      };
    } catch (error: any) {
      throw new Error(error.message || 'Failed to create notification');
    }
  }

  static async markNotificationAsRead(notificationId: string): Promise<void> {
    try {
      await databases.updateDocument(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        notificationId,
        { isRead: true }
      );
    } catch (error: any) {
      throw new Error(error.message || 'Failed to mark notification as read');
    }
  }

  // Statistics methods
  static async getStats() {
    try {
      const [itemsResponse, matchesResponse] = await Promise.all([
        databases.listDocuments(DATABASE_ID, ITEMS_COLLECTION_ID, [Query.limit(1000)]),
        databases.listDocuments(DATABASE_ID, MATCHES_COLLECTION_ID, [Query.limit(1000)]),
      ]);

      const items = itemsResponse.documents;
      const matches = matchesResponse.documents;
      const today = new Date().toISOString().split('T')[0];

      const todaysItems = items.filter(item => 
        item.$createdAt.split('T')[0] === today
      );

      const successfulMatches = matches.filter(match => match.isConfirmed);

      return {
        totalItems: items.length,
        successfulMatches: successfulMatches.length,
        activeUsers: new Set(items.map(item => item.userId)).size,
        todaysReports: todaysItems.length,
        totalLost: items.filter(item => item.type === 'lost').length,
        totalFound: items.filter(item => item.type === 'found').length,
        pendingMatches: matches.filter(match => !match.isConfirmed).length,
        verifiedItems: items.filter(item => item.isVerified).length,
      };
    } catch (error: any) {
      console.error('Error getting stats:', error);
      return {
        totalItems: 0,
        successfulMatches: 0,
        activeUsers: 0,
        todaysReports: 0,
        totalLost: 0,
        totalFound: 0,
        pendingMatches: 0,
        verifiedItems: 0,
      };
    }
  }

  // Image upload methods
  static async uploadImage(file: File): Promise<string> {
    try {
      const response = await storage.createFile(
        IMAGES_BUCKET_ID,
        ID.unique(),
        file,
        [Permission.read(Role.any())]
      );
      
      const fileView = storage.getFileView(IMAGES_BUCKET_ID, response.$id);
      return fileView.toString();
    } catch (error: any) {
      throw new Error(error.message || 'Failed to upload image');
    }
  }

  static async deleteImage(fileId: string): Promise<void> {
    try {
      await storage.deleteFile(IMAGES_BUCKET_ID, fileId);
    } catch (error: any) {
      throw new Error(error.message || 'Failed to delete image');
    }
  }
}
