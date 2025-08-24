import { databases, realtime, DATABASE_ID, NOTIFICATIONS_COLLECTION_ID } from '@/lib/appwrite';
import { ID, Query } from 'appwrite';
import { Notification, Item, ItemMatch } from '@shared/types';

export class NotificationService {
  static async createNotification(notification: Omit<Notification, '$id' | 'createdAt'>): Promise<Notification> {
    try {
      const savedNotification = await databases.createDocument(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        ID.unique(),
        {
          ...notification,
          createdAt: new Date().toISOString(),
        }
      );
      return savedNotification as unknown as Notification;
    } catch (error) {
      console.error('Error creating notification:', error?.message || error);
      throw error;
    }
  }

  static async getUserNotifications(userId: string): Promise<Notification[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        [
          Query.equal('userId', userId),
          Query.orderDesc('createdAt'),
          Query.limit(50)
        ]
      );
      
      return response.documents as unknown as Notification[];
    } catch (error) {
      console.error('Error getting user notifications:', error?.message || error);
      throw error;
    }
  }

  static async markAsRead(notificationId: string): Promise<Notification> {
    try {
      const notification = await databases.updateDocument(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        notificationId,
        { isRead: true }
      );
      return notification as unknown as Notification;
    } catch (error) {
      console.error('Error marking notification as read:', error?.message || error);
      throw error;
    }
  }

  static async getUnreadCount(userId: string): Promise<number> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        [
          Query.equal('userId', userId),
          Query.equal('isRead', false)
        ]
      );
      
      return response.total;
    } catch (error) {
      console.error('Error getting unread count:', error?.message || error);
      return 0;
    }
  }

  // Specific notification creators
  static async notifyNewItem(item: Item, affectedUserIds: string[]): Promise<void> {
    try {
      const notifications = affectedUserIds.map(userId => ({
        userId,
        title: `New ${item.type} item reported`,
        message: `A new ${item.type} item "${item.title}" was reported in ${item.location}`,
        type: 'new_item' as const,
        isRead: false,
        relatedItemId: item.$id,
      }));

      for (const notification of notifications) {
        await this.createNotification(notification);
      }
    } catch (error) {
      console.error('Error notifying new item:', error?.message || error);
    }
  }

  static async notifyMatch(match: ItemMatch, lostItem: Item, foundItem: Item): Promise<void> {
    try {
      // Notify the owner of the lost item
      await this.createNotification({
        userId: lostItem.userId,
        title: 'Potential match found!',
        message: `We found a potential match for your lost item "${lostItem.title}" with ${Math.round(match.matchScore)}% confidence.`,
        type: 'match_found',
        isRead: false,
        relatedItemId: lostItem.$id,
      });

      // Notify the finder of the found item
      await this.createNotification({
        userId: foundItem.userId,
        title: 'Potential match found!',
        message: `Your found item "${foundItem.title}" may match a lost item with ${Math.round(match.matchScore)}% confidence.`,
        type: 'match_found',
        isRead: false,
        relatedItemId: foundItem.$id,
      });
    } catch (error) {
      console.error('Error notifying match:', error?.message || error);
    }
  }

  static async notifyItemClaimed(item: Item, claimedBy: string): Promise<void> {
    try {
      await this.createNotification({
        userId: item.userId,
        title: 'Item claimed',
        message: `Your ${item.type} item "${item.title}" has been marked as claimed.`,
        type: 'item_claimed',
        isRead: false,
        relatedItemId: item.$id,
      });
    } catch (error) {
      console.error('Error notifying item claimed:', error?.message || error);
    }
  }

  static async notifyAdminAction(userIds: string[], title: string, message: string): Promise<void> {
    try {
      for (const userId of userIds) {
        await this.createNotification({
          userId,
          title,
          message,
          type: 'admin_notice',
          isRead: false,
        });
      }
    } catch (error) {
      console.error('Error notifying admin action:', error?.message || error);
    }
  }

  // Real-time subscription for notifications
  static subscribeToUserNotifications(userId: string, callback: (notification: Notification) => void) {
    return realtime.subscribe(
      `databases.${DATABASE_ID}.collections.${NOTIFICATIONS_COLLECTION_ID}.documents`,
      (response) => {
        if (response.events.includes('databases.*.collections.*.documents.*.create')) {
          const notification = response.payload as Notification;
          if (notification.userId === userId) {
            callback(notification);
          }
        }
      }
    );
  }

  static async deleteNotification(notificationId: string): Promise<void> {
    try {
      await databases.deleteDocument(
        DATABASE_ID,
        NOTIFICATIONS_COLLECTION_ID,
        notificationId
      );
    } catch (error) {
      console.error('Error deleting notification:', error?.message || error);
      throw error;
    }
  }
}
