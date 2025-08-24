import { databases, DATABASE_ID, MATCHES_COLLECTION_ID } from '@/lib/appwrite';
import { ID, Query } from 'appwrite';
import { Item, ItemMatch } from '@shared/types';
import { ItemService } from './itemService';

export class MatchingService {
  private static calculateSimilarity(lostItem: Item, foundItem: Item): number {
    let score = 0;
    const maxScore = 100;

    // Category match (30% weight)
    if (lostItem.category.toLowerCase() === foundItem.category.toLowerCase()) {
      score += 30;
    }

    // Title similarity (25% weight)
    const titleSimilarity = this.calculateTextSimilarity(lostItem.title, foundItem.title);
    score += titleSimilarity * 0.25;

    // Description similarity (20% weight)
    const descSimilarity = this.calculateTextSimilarity(lostItem.description, foundItem.description);
    score += descSimilarity * 0.20;

    // Location proximity (15% weight)
    const locationSimilarity = this.calculateTextSimilarity(lostItem.location, foundItem.location);
    score += locationSimilarity * 0.15;

    // Tags overlap (10% weight)
    const tagSimilarity = this.calculateTagSimilarity(lostItem.tags, foundItem.tags);
    score += tagSimilarity * 0.10;

    return Math.min(score, maxScore);
  }

  private static calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = text1.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    const words2 = text2.toLowerCase().split(/\s+/).filter(word => word.length > 2);
    
    if (words1.length === 0 || words2.length === 0) return 0;

    const commonWords = words1.filter(word => words2.includes(word));
    const totalWords = Math.max(words1.length, words2.length);
    
    return (commonWords.length / totalWords) * 100;
  }

  private static calculateTagSimilarity(tags1: string[], tags2: string[]): number {
    if (tags1.length === 0 || tags2.length === 0) return 0;

    const commonTags = tags1.filter(tag => 
      tags2.some(tag2 => tag2.toLowerCase() === tag.toLowerCase())
    );
    
    const totalTags = Math.max(tags1.length, tags2.length);
    return (commonTags.length / totalTags) * 100;
  }

  static async findMatches(item: Item): Promise<ItemMatch[]> {
    try {
      // Get items of opposite type (lost items match with found items and vice versa)
      const oppositeType = item.type === 'lost' ? 'found' : 'lost';
      const candidateItems = await ItemService.getItems({ 
        type: oppositeType,
        status: oppositeType // Only match items that are still active
      });

      const matches: ItemMatch[] = [];

      for (const candidate of candidateItems) {
        // Skip if items are from the same user
        if (candidate.userId === item.userId) continue;

        const score = this.calculateSimilarity(
          item.type === 'lost' ? item : candidate,
          item.type === 'found' ? item : candidate
        );

        // Only consider matches with score > 30%
        if (score > 30) {
          const match: Omit<ItemMatch, '$id'> = {
            lostItemId: item.type === 'lost' ? item.$id! : candidate.$id!,
            foundItemId: item.type === 'found' ? item.$id! : candidate.$id!,
            matchScore: score,
            isConfirmed: false,
            createdAt: new Date().toISOString(),
          };

          matches.push(match as ItemMatch);
        }
      }

      // Sort by match score (highest first)
      matches.sort((a, b) => b.matchScore - a.matchScore);

      // Return top 5 matches
      return matches.slice(0, 5);
    } catch (error) {
      console.error('Error finding matches:', error?.message || error);
      throw error;
    }
  }

  static async saveMatch(match: Omit<ItemMatch, '$id'>): Promise<ItemMatch> {
    try {
      const savedMatch = await databases.createDocument(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        ID.unique(),
        match
      );
      return savedMatch as unknown as ItemMatch;
    } catch (error) {
      console.error('Error saving match:', error?.message || error);
      throw error;
    }
  }

  static async getMatches(itemId: string): Promise<ItemMatch[]> {
    try {
      const response = await databases.listDocuments(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        [
          Query.or([
            Query.equal('lostItemId', itemId),
            Query.equal('foundItemId', itemId)
          ]),
          Query.orderDesc('matchScore')
        ]
      );
      
      return response.documents as unknown as ItemMatch[];
    } catch (error) {
      console.error('Error getting matches:', error?.message || error);
      throw error;
    }
  }

  static async confirmMatch(matchId: string, confirmedBy: string): Promise<ItemMatch> {
    try {
      const match = await databases.updateDocument(
        DATABASE_ID,
        MATCHES_COLLECTION_ID,
        matchId,
        {
          isConfirmed: true,
          confirmedBy,
        }
      );
      return match as unknown as ItemMatch;
    } catch (error) {
      console.error('Error confirming match:', error?.message || error);
      throw error;
    }
  }

  static async processNewItem(item: Item): Promise<ItemMatch[]> {
    try {
      // Find potential matches for the new item
      const potentialMatches = await this.findMatches(item);
      
      // Save all matches with score > 50% to the database
      const savedMatches: ItemMatch[] = [];
      for (const match of potentialMatches) {
        if (match.matchScore > 50) {
          const savedMatch = await this.saveMatch(match);
          savedMatches.push(savedMatch);
        }
      }

      return savedMatches;
    } catch (error) {
      console.error('Error processing new item for matches:', error?.message || error);
      throw error;
    }
  }
}
