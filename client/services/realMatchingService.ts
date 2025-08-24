import { DataStorage } from './dataStorage';
import { Item, ItemMatch } from '@shared/types';

export class RealMatchingService {
  private static calculateSimilarity(lostItem: Item, foundItem: Item): number {
    let score = 0;
    const maxScore = 100;

    // Category match (35% weight) - most important
    if (lostItem.category.toLowerCase() === foundItem.category.toLowerCase()) {
      score += 35;
    }

    // Title similarity (25% weight)
    const titleSimilarity = this.calculateTextSimilarity(lostItem.title, foundItem.title);
    score += titleSimilarity * 0.25;

    // Description similarity (20% weight)
    const descSimilarity = this.calculateTextSimilarity(lostItem.description, foundItem.description);
    score += descSimilarity * 0.20;

    // Location proximity (15% weight)
    const locationSimilarity = this.calculateLocationSimilarity(lostItem.location, foundItem.location);
    score += locationSimilarity * 0.15;

    // Tags overlap (5% weight)
    const tagSimilarity = this.calculateTagSimilarity(lostItem.tags, foundItem.tags);
    score += tagSimilarity * 0.05;

    return Math.min(score, maxScore);
  }

  private static calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = this.extractKeywords(text1);
    const words2 = this.extractKeywords(text2);
    
    if (words1.length === 0 || words2.length === 0) return 0;

    const commonWords = words1.filter(word => words2.includes(word));
    const totalWords = Math.max(words1.length, words2.length);
    
    return (commonWords.length / totalWords) * 100;
  }

  private static extractKeywords(text: string): string[] {
    const stopWords = ['the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'was', 'are', 'were'];
    
    return text.toLowerCase()
      .replace(/[^\w\s]/g, '') // Remove punctuation
      .split(/\s+/)
      .filter(word => word.length > 2 && !stopWords.includes(word));
  }

  private static calculateLocationSimilarity(location1: string, location2: string): number {
    const loc1Parts = location1.toLowerCase().split(',').map(s => s.trim());
    const loc2Parts = location2.toLowerCase().split(',').map(s => s.trim());
    
    let commonParts = 0;
    const maxParts = Math.max(loc1Parts.length, loc2Parts.length);
    
    for (const part1 of loc1Parts) {
      for (const part2 of loc2Parts) {
        if (part1.includes(part2) || part2.includes(part1)) {
          commonParts++;
          break;
        }
      }
    }
    
    return maxParts > 0 ? (commonParts / maxParts) * 100 : 0;
  }

  private static calculateTagSimilarity(tags1: string[], tags2: string[]): number {
    if (tags1.length === 0 || tags2.length === 0) return 0;

    const commonTags = tags1.filter(tag => 
      tags2.some(tag2 => tag2.toLowerCase() === tag.toLowerCase())
    );
    
    const totalTags = Math.max(tags1.length, tags2.length);
    return (commonTags.length / totalTags) * 100;
  }

  static findMatches(item: Item): ItemMatch[] {
    const allItems = DataStorage.getItems();
    
    // Get items of opposite type (lost items match with found items and vice versa)
    const oppositeType = item.type === 'lost' ? 'found' : 'lost';
    const candidateItems = allItems.filter(candidate => 
      candidate.type === oppositeType &&
      candidate.status === oppositeType && // Only match active items
      candidate.userId !== item.userId && // Don't match with same user
      candidate.$id !== item.$id // Don't match with self
    );

    const matches: ItemMatch[] = [];

    for (const candidate of candidateItems) {
      const score = this.calculateSimilarity(
        item.type === 'lost' ? item : candidate,
        item.type === 'found' ? item : candidate
      );

      // Only consider matches with score > 25%
      if (score > 25) {
        const match: ItemMatch = {
          $id: `match_${item.$id}_${candidate.$id}_${Date.now()}`,
          lostItemId: item.type === 'lost' ? item.$id! : candidate.$id!,
          foundItemId: item.type === 'found' ? item.$id! : candidate.$id!,
          matchScore: Math.round(score * 100) / 100, // Round to 2 decimal places
          isConfirmed: false,
          createdAt: new Date().toISOString(),
        };

        matches.push(match);
      }
    }

    // Sort by match score (highest first)
    matches.sort((a, b) => b.matchScore - a.matchScore);

    // Return top 10 matches
    return matches.slice(0, 10);
  }

  static processNewItem(item: Item): ItemMatch[] {
    const potentialMatches = this.findMatches(item);
    const savedMatches: ItemMatch[] = [];
    
    // Save all matches with score > 40% to storage
    for (const match of potentialMatches) {
      if (match.matchScore > 40) {
        const savedMatch = DataStorage.saveMatch(match);
        savedMatches.push(savedMatch);
        
        // Create notifications for both users
        this.createMatchNotifications(savedMatch);
      }
    }

    return savedMatches;
  }

  private static createMatchNotifications(match: ItemMatch) {
    const lostItem = DataStorage.getItemById(match.lostItemId);
    const foundItem = DataStorage.getItemById(match.foundItemId);
    
    if (!lostItem || !foundItem) return;

    // Notify the owner of the lost item
    DataStorage.saveNotification({
      userId: lostItem.userId,
      title: 'Potential match found!',
      message: `We found a potential match for your lost "${lostItem.title}" with ${match.matchScore.toFixed(1)}% confidence.`,
      type: 'match_found',
      isRead: false,
      relatedItemId: lostItem.$id,
      createdAt: new Date().toISOString(),
    });

    // Notify the finder of the found item
    DataStorage.saveNotification({
      userId: foundItem.userId,
      title: 'Potential match found!',
      message: `Your found "${foundItem.title}" may match a lost item with ${match.matchScore.toFixed(1)}% confidence.`,
      type: 'match_found',
      isRead: false,
      relatedItemId: foundItem.$id,
      createdAt: new Date().toISOString(),
    });
  }

  static confirmMatch(matchId: string, confirmedBy: string): ItemMatch | null {
    const matches = DataStorage.getMatches();
    const matchIndex = matches.findIndex(m => m.$id === matchId);
    
    if (matchIndex === -1) return null;
    
    matches[matchIndex].isConfirmed = true;
    matches[matchIndex].confirmedBy = confirmedBy;
    
    localStorage.setItem('findit_matches', JSON.stringify(matches));
    
    // Update item statuses to 'matched'
    DataStorage.updateItem(matches[matchIndex].lostItemId, { status: 'matched' });
    DataStorage.updateItem(matches[matchIndex].foundItemId, { status: 'matched' });
    
    return matches[matchIndex];
  }

  static getItemMatches(itemId: string): ItemMatch[] {
    return DataStorage.getItemMatches(itemId)
      .sort((a, b) => b.matchScore - a.matchScore);
  }

  static getAllMatches(): ItemMatch[] {
    return DataStorage.getMatches()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Get match statistics for admin dashboard
  static getMatchStatistics() {
    const matches = DataStorage.getMatches();
    const items = DataStorage.getItems();
    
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
  }
}
