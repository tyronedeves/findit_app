import { Item, ItemMatch, Notification } from '@shared/types';

export class MatchWorkflowService {
  // Handle the complete workflow when a match is confirmed
  static async confirmMatch(matchId: string, userId: string): Promise<void> {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      const { RealMatchingService } = await import('@/services/realMatchingService');
      
      // Confirm the match
      const confirmedMatch = RealMatchingService.confirmMatch(matchId, userId);
      if (!confirmedMatch) return;

      // Get the items involved
      const lostItem = DataStorage.getItemById(confirmedMatch.lostItemId);
      const foundItem = DataStorage.getItemById(confirmedMatch.foundItemId);
      
      if (!lostItem || !foundItem) return;

      // Update both items to 'matched' status
      DataStorage.updateItem(confirmedMatch.lostItemId, { 
        status: 'matched',
        matchedWith: confirmedMatch.foundItemId 
      });
      DataStorage.updateItem(confirmedMatch.foundItemId, { 
        status: 'matched',
        matchedWith: confirmedMatch.lostItemId 
      });

      // Notify both parties
      await this.notifyMatchConfirmed(lostItem, foundItem, confirmedMatch);

      // Schedule follow-up notifications
      await this.scheduleFollowUpNotifications(lostItem, foundItem, confirmedMatch);
      
    } catch (error) {
      console.error('Error in match confirmation workflow:', error);
      throw error;
    }
  }

  // Handle when an item is marked as returned
  static async markItemReturned(matchId: string, userId: string): Promise<void> {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      
      const allMatches = DataStorage.getMatches();
      const match = allMatches.find(m => m.$id === matchId);
      if (!match) return;

      const lostItem = DataStorage.getItemById(match.lostItemId);
      const foundItem = DataStorage.getItemById(match.foundItemId);
      
      if (!lostItem || !foundItem) return;

      // Update both items to 'returned' status
      DataStorage.updateItem(match.lostItemId, { status: 'returned' });
      DataStorage.updateItem(match.foundItemId, { status: 'returned' });

      // Create success notifications for both parties
      await this.notifyItemReturned(lostItem, foundItem, userId);

      // Add positive feedback prompt
      await this.createFeedbackNotifications(lostItem, foundItem);

    } catch (error) {
      console.error('Error in return workflow:', error);
      throw error;
    }
  }

  // Notify both parties when a match is confirmed
  private static async notifyMatchConfirmed(
    lostItem: Item, 
    foundItem: Item, 
    match: ItemMatch
  ): Promise<void> {
    const { DataStorage } = await import('@/services/dataStorage');

    // Notify the owner of the lost item
    await DataStorage.saveNotification({
      userId: lostItem.userId,
      title: '🎉 Match Confirmed!',
      message: `Great news! Someone confirmed they found your "${lostItem.title}". You can now contact them to arrange pickup.`,
      type: 'match_found',
      isRead: false,
      relatedItemId: lostItem.$id,
      createdAt: new Date().toISOString(),
    });

    // Notify the finder
    await DataStorage.saveNotification({
      userId: foundItem.userId,
      title: '✅ Match Confirmed!',
      message: `The owner confirmed that your found "${foundItem.title}" is their lost item. They may contact you soon!`,
      type: 'match_found',
      isRead: false,
      relatedItemId: foundItem.$id,
      createdAt: new Date().toISOString(),
    });
  }

  // Notify both parties when item is returned
  private static async notifyItemReturned(
    lostItem: Item, 
    foundItem: Item, 
    returnedByUserId: string
  ): Promise<void> {
    const { DataStorage } = await import('@/services/dataStorage');

    const returnedByOwner = lostItem.userId === returnedByUserId;
    const otherUserId = returnedByOwner ? foundItem.userId : lostItem.userId;

    // Notify the person who marked it as returned
    await DataStorage.saveNotification({
      userId: returnedByUserId,
      title: '🎊 Item Successfully Returned!',
      message: `Excellent! You've marked "${lostItem.title}" as returned. Thank you for helping reunite this item with its owner!`,
      type: 'item_claimed',
      isRead: false,
      relatedItemId: lostItem.$id,
      createdAt: new Date().toISOString(),
    });

    // Notify the other party
    await DataStorage.saveNotification({
      userId: otherUserId,
      title: '✨ Item Return Completed!',
      message: `Great news! "${lostItem.title}" has been marked as successfully returned. Thank you for being part of our community!`,
      type: 'item_claimed',
      isRead: false,
      relatedItemId: lostItem.$id,
      createdAt: new Date().toISOString(),
    });
  }

  // Schedule follow-up notifications to check on the return process
  private static async scheduleFollowUpNotifications(
    lostItem: Item, 
    foundItem: Item, 
    match: ItemMatch
  ): Promise<void> {
    // In a real app, you would use a job queue or scheduled tasks
    // For now, we'll create immediate helpful notifications
    
    const { DataStorage } = await import('@/services/dataStorage');

    // Send safety reminder to both parties
    setTimeout(async () => {
      await DataStorage.saveNotification({
        userId: lostItem.userId,
        title: '🛡️ Safety Reminder',
        message: `Remember to meet in a public place when collecting your "${lostItem.title}". Verify the item before marking as returned.`,
        type: 'admin_notice',
        isRead: false,
        relatedItemId: lostItem.$id,
        createdAt: new Date().toISOString(),
      });

      await DataStorage.saveNotification({
        userId: foundItem.userId,
        title: '🛡️ Safety Reminder',
        message: `Remember to meet in a public place when returning "${foundItem.title}". Verify the person's identity before handing over the item.`,
        type: 'admin_notice',
        isRead: false,
        relatedItemId: foundItem.$id,
        createdAt: new Date().toISOString(),
      });
    }, 1000 * 60 * 5); // 5 minutes after confirmation
  }

  // Create feedback notifications after successful return
  private static async createFeedbackNotifications(
    lostItem: Item, 
    foundItem: Item
  ): Promise<void> {
    const { DataStorage } = await import('@/services/dataStorage');

    // Ask for feedback from both parties
    setTimeout(async () => {
      await DataStorage.saveNotification({
        userId: lostItem.userId,
        title: '💫 How was your experience?',
        message: `We're glad you got your "${lostItem.title}" back! Your experience helps us improve our service.`,
        type: 'admin_notice',
        isRead: false,
        relatedItemId: lostItem.$id,
        createdAt: new Date().toISOString(),
      });

      await DataStorage.saveNotification({
        userId: foundItem.userId,
        title: '🌟 Thank you for helping!',
        message: `You're awesome for returning "${foundItem.title}"! Your kindness makes our community stronger.`,
        type: 'admin_notice',
        isRead: false,
        relatedItemId: foundItem.$id,
        createdAt: new Date().toISOString(),
      });
    }, 1000 * 60 * 60 * 24); // 24 hours after return
  }

  // Get match statistics for a user
  static async getUserMatchStats(userId: string): Promise<{
    totalMatches: number;
    confirmedMatches: number;
    returnedItems: number;
    successRate: number;
  }> {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      
      const userItems = DataStorage.getUserItems(userId);
      const allMatches = DataStorage.getMatches();
      
      // Find matches involving user's items
      const userMatches = allMatches.filter(match => {
        const lostItem = DataStorage.getItemById(match.lostItemId);
        const foundItem = DataStorage.getItemById(match.foundItemId);
        return lostItem?.userId === userId || foundItem?.userId === userId;
      });

      const confirmedMatches = userMatches.filter(match => match.isConfirmed);
      const returnedItems = userItems.filter(item => item.status === 'returned');
      
      return {
        totalMatches: userMatches.length,
        confirmedMatches: confirmedMatches.length,
        returnedItems: returnedItems.length,
        successRate: userMatches.length > 0 ? (returnedItems.length / userMatches.length) * 100 : 0,
      };
    } catch (error) {
      console.error('Error getting user match stats:', error);
      return {
        totalMatches: 0,
        confirmedMatches: 0,
        returnedItems: 0,
        successRate: 0,
      };
    }
  }

  // Check for stale matches and send reminders
  static async checkStaleMatches(): Promise<void> {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      
      const allMatches = DataStorage.getMatches();
      const now = new Date();
      
      for (const match of allMatches) {
        if (!match.isConfirmed) continue;
        
        const matchDate = new Date(match.createdAt);
        const daysSinceMatch = (now.getTime() - matchDate.getTime()) / (1000 * 60 * 60 * 24);
        
        // Send reminder after 3 days if not returned
        if (daysSinceMatch > 3) {
          const lostItem = DataStorage.getItemById(match.lostItemId);
          const foundItem = DataStorage.getItemById(match.foundItemId);
          
          if (lostItem && foundItem && lostItem.status !== 'returned') {
            await this.sendReturnReminder(lostItem, foundItem, Math.floor(daysSinceMatch));
          }
        }
      }
    } catch (error) {
      console.error('Error checking stale matches:', error);
    }
  }

  // Send reminder about pending return
  private static async sendReturnReminder(
    lostItem: Item, 
    foundItem: Item, 
    daysSinceMatch: number
  ): Promise<void> {
    const { DataStorage } = await import('@/services/dataStorage');

    await DataStorage.saveNotification({
      userId: lostItem.userId,
      title: '⏰ Return Reminder',
      message: `It's been ${daysSinceMatch} days since your match for "${lostItem.title}" was confirmed. Don't forget to mark it as returned once you receive it!`,
      type: 'admin_notice',
      isRead: false,
      relatedItemId: lostItem.$id,
      createdAt: new Date().toISOString(),
    });
  }
}
