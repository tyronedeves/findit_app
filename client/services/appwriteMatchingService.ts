import { AppwriteService } from './appwriteService';
import { Item, ItemMatch } from '@shared/types';

export class AppwriteMatchingService {
  // Enhanced matching algorithm with improved scoring
  static calculateSimilarity(lostItem: Item, foundItem: Item): number {
    let score = 0;
    let maxScore = 100;

    // Category match (35% of total score)
    const categoryWeight = 35;
    if (lostItem.category === foundItem.category) {
      score += categoryWeight;
    }

    // Title similarity (25% of total score)
    const titleWeight = 25;
    const titleSimilarity = this.calculateTextSimilarity(lostItem.title, foundItem.title);
    score += titleSimilarity * titleWeight;

    // Description similarity (20% of total score)
    const descWeight = 20;
    const descSimilarity = this.calculateTextSimilarity(lostItem.description, foundItem.description);
    score += descSimilarity * descWeight;

    // Location proximity (15% of total score)
    const locationWeight = 15;
    const locationSimilarity = this.calculateLocationSimilarity(lostItem.location, foundItem.location);
    score += locationSimilarity * locationWeight;

    // Tags overlap (5% of total score)
    const tagsWeight = 5;
    const tagsSimilarity = this.calculateTagsSimilarity(lostItem.tags, foundItem.tags);
    score += tagsSimilarity * tagsWeight;

    return Math.round(score * 100) / 100;
  }

  private static calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    const words2 = text2.toLowerCase().split(/\s+/).filter(word => word.length > 2);

    if (words1.length === 0 || words2.length === 0) return 0;

    const commonWords = words1.filter(word => words2.includes(word));
    const totalWords = new Set([...words1, ...words2]).size;

    return commonWords.length / totalWords;
  }

  private static calculateLocationSimilarity(location1: string, location2: string): number {
    const loc1Parts = location1.toLowerCase().split(/[,\s]+/).filter(part => part.length > 0);
    const loc2Parts = location2.toLowerCase().split(/[,\s]+/).filter(part => part.length > 0);

    if (loc1Parts.length === 0 || loc2Parts.length === 0) return 0;

    const commonParts = loc1Parts.filter(part => 
      loc2Parts.some(loc2Part => loc2Part.includes(part) || part.includes(loc2Part))
    );

    return commonParts.length / Math.max(loc1Parts.length, loc2Parts.length);
  }

  private static calculateTagsSimilarity(tags1: string[], tags2: string[]): number {
    if (tags1.length === 0 || tags2.length === 0) return 0;

    const commonTags = tags1.filter(tag => tags2.includes(tag));
    const totalTags = new Set([...tags1, ...tags2]).size;

    return commonTags.length / totalTags;
  }

  // Process a new item and find potential matches
  static async processNewItem(item: Item): Promise<ItemMatch[]> {
    try {
      console.log(`Processing new ${item.type} item: ${item.title}`);

      // Get all items of the opposite type
      const allItems = await AppwriteService.getItems();
      const oppositeType = item.type === 'lost' ? 'found' : 'lost';
      const candidateItems = allItems.filter(candidateItem => 
        candidateItem.type === oppositeType && 
        candidateItem.status !== 'matched' &&
        candidateItem.status !== 'returned'
      );

      console.log(`Found ${candidateItems.length} candidate ${oppositeType} items`);

      const matches: ItemMatch[] = [];
      const MINIMUM_MATCH_SCORE = 30; // Only create matches with 30%+ confidence

      for (const candidateItem of candidateItems) {
        const matchScore = item.type === 'lost' 
          ? this.calculateSimilarity(item, candidateItem)
          : this.calculateSimilarity(candidateItem, item);

        console.log(`Match score between "${item.title}" and "${candidateItem.title}": ${matchScore.toFixed(1)}%`);

        if (matchScore >= MINIMUM_MATCH_SCORE) {
          const lostItemId = item.type === 'lost' ? item.$id! : candidateItem.$id!;
          const foundItemId = item.type === 'found' ? item.$id! : candidateItem.$id!;

          // Check if match already exists
          const existingMatches = await AppwriteService.getMatches();
          const matchExists = existingMatches.some(match => 
            match.lostItemId === lostItemId && match.foundItemId === foundItemId
          );

          if (!matchExists) {
            const newMatch = await AppwriteService.createMatch({
              lostItemId,
              foundItemId,
              matchScore,
              isConfirmed: false,
              createdAt: new Date().toISOString(),
            });

            matches.push(newMatch);

            // Create notifications for both users
            await this.createMatchNotifications(newMatch);
            console.log(`Created match with ${matchScore.toFixed(1)}% confidence`);
          }
        }
      }

      console.log(`Created ${matches.length} new matches for item: ${item.title}`);
      return matches;
    } catch (error) {
      console.error('Error processing new item:', error);
      return [];
    }
  }

  private static async createMatchNotifications(match: ItemMatch) {
    try {
      const [lostItem, foundItem] = await Promise.all([
        AppwriteService.getItems().then(items => items.find(item => item.$id === match.lostItemId)),
        AppwriteService.getItems().then(items => items.find(item => item.$id === match.foundItemId))
      ]);
      
      if (!lostItem || !foundItem) return;

      // Notify the owner of the lost item
      await AppwriteService.createNotification({
        userId: lostItem.userId,
        title: 'Potential match found!',
        message: `We found a potential match for your lost "${lostItem.title}" with ${match.matchScore.toFixed(1)}% confidence.`,
        type: 'match_found',
        isRead: false,
        relatedItemId: lostItem.$id,
        createdAt: new Date().toISOString(),
      });

      // Notify the finder of the found item
      await AppwriteService.createNotification({
        userId: foundItem.userId,
        title: 'Potential match found!',
        message: `Your found "${foundItem.title}" may match a lost item with ${match.matchScore.toFixed(1)}% confidence.`,
        type: 'match_found',
        isRead: false,
        relatedItemId: foundItem.$id,
        createdAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error creating match notifications:', error);
    }
  }

  static async confirmMatch(matchId: string, confirmedBy: string): Promise<ItemMatch | null> {
    try {
      const updatedMatch = await AppwriteService.updateMatch(matchId, {
        isConfirmed: true,
        confirmedBy: confirmedBy,
      });

      // Update item statuses to 'matched'
      await Promise.all([
        AppwriteService.updateItem(updatedMatch.lostItemId, { status: 'matched' }),
        AppwriteService.updateItem(updatedMatch.foundItemId, { status: 'matched' })
      ]);

      return updatedMatch;
    } catch (error) {
      console.error('Error confirming match:', error);
      return null;
    }
  }

  static async getItemMatches(itemId: string): Promise<ItemMatch[]> {
    try {
      const allMatches = await AppwriteService.getMatches();
      return allMatches
        .filter(match => match.lostItemId === itemId || match.foundItemId === itemId)
        .sort((a, b) => b.matchScore - a.matchScore);
    } catch (error) {
      console.error('Error getting item matches:', error);
      return [];
    }
  }

  static async getAllMatches(): Promise<ItemMatch[]> {
    try {
      const matches = await AppwriteService.getMatches();
      return matches.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } catch (error) {
      console.error('Error getting all matches:', error);
      return [];
    }
  }

  // Get match statistics for admin dashboard
  static async getMatchStatistics() {
    try {
      const matches = await AppwriteService.getMatches();
      
      const confirmedMatches = matches.filter(m => m.isConfirmed);
      const pendingMatches = matches.filter(m => !m.isConfirmed);
      const highConfidenceMatches = matches.filter(m => m.matchScore > 70);
      
      const avgMatchScore = matches.length > 0 
        ? matches.reduce((sum, m) => sum + m.matchScore, 0) / matches.length 
        : 0;
      
      return {
        totalMatches: matches.length,
        confirmedMatches: confirmedMatches.length,
        pendingMatches: pendingMatches.length,
        highConfidenceMatches: highConfidenceMatches.length,
        averageMatchScore: Math.round(avgMatchScore * 100) / 100,
        successRate: matches.length > 0 ? (confirmedMatches.length / matches.length) * 100 : 0,
      };
    } catch (error) {
      console.error('Error getting match statistics:', error);
      return {
        totalMatches: 0,
        confirmedMatches: 0,
        pendingMatches: 0,
        highConfidenceMatches: 0,
        averageMatchScore: 0,
        successRate: 0,
      };
    }
  }

  // Admin function to reprocess all items for matches
  static async reprocessAllMatches(): Promise<void> {
    try {
      console.log('Starting reprocessing of all items for matches...');
      
      const allItems = await AppwriteService.getItems();
      const lostItems = allItems.filter(item => item.type === 'lost' && item.status !== 'matched');
      
      let totalNewMatches = 0;
      
      for (const lostItem of lostItems) {
        const matches = await this.processNewItem(lostItem);
        totalNewMatches += matches.length;
      }
      
      console.log(`Reprocessing complete. Created ${totalNewMatches} new potential matches.`);
    } catch (error) {
      console.error('Error reprocessing matches:', error);
    }
  }
}
