import { AppwriteService } from '@/services/appwriteService';
import { AppwriteMatchingService } from '@/services/appwriteMatchingService';
import { DataStorage } from '@/services/dataStorage';

export class AppwriteMigration {
  static async migrateLocalStorageToAppwrite(): Promise<void> {
    try {
      console.log('Starting migration from localStorage to Appwrite...');

      // Check if user is authenticated
      const currentUser = await AppwriteService.getCurrentUser();
      if (!currentUser) {
        throw new Error('User must be authenticated to perform migration');
      }

      // Get data from localStorage
      const localItems = DataStorage.getItems();
      const localMatches = DataStorage.getMatches();
      const localNotifications = DataStorage.getNotifications();

      console.log(`Found ${localItems.length} items, ${localMatches.length} matches, ${localNotifications.length} notifications in localStorage`);

      // Migrate items
      let migratedItemsCount = 0;
      for (const item of localItems) {
        try {
          await AppwriteService.createItem({
            title: item.title,
            description: item.description,
            category: item.category,
            location: item.location,
            dateReported: item.dateReported,
            status: item.status,
            type: item.type,
            contactInfo: item.contactInfo,
            images: item.images || [],
            userId: item.userId,
            isVerified: item.isVerified,
            tags: item.tags,
            matchedWith: item.matchedWith,
          });
          migratedItemsCount++;
        } catch (error) {
          console.error(`Failed to migrate item: ${item.title}`, error);
        }
      }

      // Migrate matches
      let migratedMatchesCount = 0;
      for (const match of localMatches) {
        try {
          await AppwriteService.createMatch({
            lostItemId: match.lostItemId,
            foundItemId: match.foundItemId,
            matchScore: match.matchScore,
            isConfirmed: match.isConfirmed,
            confirmedBy: match.confirmedBy,
            createdAt: match.createdAt,
          });
          migratedMatchesCount++;
        } catch (error) {
          console.error(`Failed to migrate match: ${match.$id}`, error);
        }
      }

      // Migrate notifications for current user
      let migratedNotificationsCount = 0;
      const userNotifications = localNotifications.filter(notif => notif.userId === currentUser.$id);
      for (const notification of userNotifications) {
        try {
          await AppwriteService.createNotification({
            userId: notification.userId,
            title: notification.title,
            message: notification.message,
            type: notification.type,
            isRead: notification.isRead,
            relatedItemId: notification.relatedItemId,
            createdAt: notification.createdAt,
          });
          migratedNotificationsCount++;
        } catch (error) {
          console.error(`Failed to migrate notification: ${notification.$id}`, error);
        }
      }

      console.log(`Migration completed successfully!`);
      console.log(`- Migrated ${migratedItemsCount} items`);
      console.log(`- Migrated ${migratedMatchesCount} matches`);
      console.log(`- Migrated ${migratedNotificationsCount} notifications`);

      // Optionally clear localStorage after successful migration
      // DataStorage.clearAllData();

    } catch (error) {
      console.error('Migration failed:', error);
      throw error;
    }
  }

  static async clearLocalStorage(): Promise<void> {
    if (confirm('Are you sure you want to clear all localStorage data? This action cannot be undone.')) {
      DataStorage.clearAllData();
      console.log('localStorage data cleared');
    }
  }

  static async testAppwriteConnection(): Promise<boolean> {
    try {
      console.log('Testing Appwrite connection...');
      
      // Test authentication
      const user = await AppwriteService.getCurrentUser();
      console.log('✅ Authentication working:', user ? 'Yes' : 'No');

      // Test database read
      const items = await AppwriteService.getItems();
      console.log('✅ Database read working:', items !== null);

      // Test statistics
      const stats = await AppwriteService.getStats();
      console.log('✅ Statistics working:', stats !== null);

      console.log('All Appwrite services are working correctly!');
      return true;
    } catch (error) {
      console.error('❌ Appwrite connection test failed:', error);
      return false;
    }
  }

  static async reprocessAllMatches(): Promise<void> {
    try {
      console.log('Reprocessing all matches with Appwrite...');
      await AppwriteMatchingService.reprocessAllMatches();
      console.log('Match reprocessing completed!');
    } catch (error) {
      console.error('Failed to reprocess matches:', error);
      throw error;
    }
  }

  static async getSystemInfo(): Promise<{
    localStorage: {
      items: number;
      matches: number;
      notifications: number;
      users: number;
    };
    appwrite: {
      connected: boolean;
      items: number;
      matches: number;
      stats: any;
    };
  }> {
    // Get localStorage info
    const localItems = DataStorage.getItems();
    const localMatches = DataStorage.getMatches();
    const localNotifications = DataStorage.getNotifications();
    const localUsers = DataStorage.getUsers();

    // Get Appwrite info
    let appwriteInfo = {
      connected: false,
      items: 0,
      matches: 0,
      stats: null,
    };

    try {
      const appwriteItems = await AppwriteService.getItems();
      const appwriteMatches = await AppwriteService.getMatches();
      const appwriteStats = await AppwriteService.getStats();

      appwriteInfo = {
        connected: true,
        items: appwriteItems.length,
        matches: appwriteMatches.length,
        stats: appwriteStats,
      };
    } catch (error) {
      console.log('Appwrite not connected or configured');
    }

    return {
      localStorage: {
        items: localItems.length,
        matches: localMatches.length,
        notifications: localNotifications.length,
        users: localUsers.length,
      },
      appwrite: appwriteInfo,
    };
  }
}
