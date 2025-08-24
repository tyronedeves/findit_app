import { Item, ItemMatch, Notification, User } from '@shared/types';

// Real data storage using localStorage
export class DataStorage {
  private static ITEMS_KEY = 'findit_items';
  private static MATCHES_KEY = 'findit_matches';
  private static NOTIFICATIONS_KEY = 'findit_notifications';
  private static USERS_KEY = 'findit_users';
  private static STATS_KEY = 'findit_stats';

  // Items
  static getItems(): Item[] {
    const items = localStorage.getItem(this.ITEMS_KEY);
    return items ? JSON.parse(items) : [];
  }

  static saveItem(item: Item): Item {
    const items = this.getItems();
    const newItem: Item = {
      ...item,
      $id: item.$id || 'item_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    
    items.push(newItem);
    localStorage.setItem(this.ITEMS_KEY, JSON.stringify(items));
    
    // Update stats
    this.updateStats();
    
    return newItem;
  }

  static updateItem(itemId: string, updates: Partial<Item>): Item | null {
    const items = this.getItems();
    const index = items.findIndex(item => item.$id === itemId);
    
    if (index === -1) return null;
    
    items[index] = {
      ...items[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    localStorage.setItem(this.ITEMS_KEY, JSON.stringify(items));
    return items[index];
  }

  static deleteItem(itemId: string): boolean {
    const items = this.getItems();
    const filteredItems = items.filter(item => item.$id !== itemId);
    
    if (filteredItems.length === items.length) return false;
    
    localStorage.setItem(this.ITEMS_KEY, JSON.stringify(filteredItems));
    this.updateStats();
    return true;
  }

  static getItemById(itemId: string): Item | null {
    const items = this.getItems();
    return items.find(item => item.$id === itemId) || null;
  }

  static getUserItems(userId: string): Item[] {
    const items = this.getItems();
    return items.filter(item => item.userId === userId);
  }

  static searchItems(query: string): Item[] {
    const items = this.getItems();
    const searchTerm = query.toLowerCase();
    
    return items.filter(item =>
      item.title.toLowerCase().includes(searchTerm) ||
      item.description.toLowerCase().includes(searchTerm) ||
      item.tags.some(tag => tag.toLowerCase().includes(searchTerm)) ||
      item.location.toLowerCase().includes(searchTerm) ||
      item.category.toLowerCase().includes(searchTerm)
    );
  }

  // Matches
  static getMatches(): ItemMatch[] {
    const matches = localStorage.getItem(this.MATCHES_KEY);
    return matches ? JSON.parse(matches) : [];
  }

  static saveMatch(match: Omit<ItemMatch, '$id'>): ItemMatch {
    const matches = this.getMatches();
    const newMatch: ItemMatch = {
      ...match,
      $id: 'match_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
    };
    
    matches.push(newMatch);
    localStorage.setItem(this.MATCHES_KEY, JSON.stringify(matches));
    
    return newMatch;
  }

  static getItemMatches(itemId: string): ItemMatch[] {
    const matches = this.getMatches();
    return matches.filter(match => 
      match.lostItemId === itemId || match.foundItemId === itemId
    );
  }

  // Notifications
  static getNotifications(): Notification[] {
    const notifications = localStorage.getItem(this.NOTIFICATIONS_KEY);
    return notifications ? JSON.parse(notifications) : [];
  }

  static saveNotification(notification: Omit<Notification, '$id'>): Notification {
    const notifications = this.getNotifications();
    const newNotification: Notification = {
      ...notification,
      $id: 'notif_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
      createdAt: new Date().toISOString(),
    };
    
    notifications.push(newNotification);
    localStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
    
    return newNotification;
  }

  static getUserNotifications(userId: string): Notification[] {
    const notifications = this.getNotifications();
    return notifications
      .filter(notif => notif.userId === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  static markNotificationAsRead(notificationId: string): boolean {
    const notifications = this.getNotifications();
    const index = notifications.findIndex(notif => notif.$id === notificationId);
    
    if (index === -1) return false;
    
    notifications[index].isRead = true;
    localStorage.setItem(this.NOTIFICATIONS_KEY, JSON.stringify(notifications));
    return true;
  }

  // Users
  static getUsers(): User[] {
    const users = localStorage.getItem(this.USERS_KEY);
    return users ? JSON.parse(users) : [];
  }

  static saveUser(user: User): User {
    const users = this.getUsers();
    const existingIndex = users.findIndex(u => u.$id === user.$id);
    
    if (existingIndex >= 0) {
      users[existingIndex] = user;
    } else {
      users.push(user);
    }
    
    localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
    return user;
  }

  static getUserByEmail(email: string): User | null {
    const users = this.getUsers();
    return users.find(user => user.email === email) || null;
  }

  // Statistics
  static getStats() {
    const items = this.getItems();
    const matches = this.getMatches();
    const users = this.getUsers();
    const today = new Date().toISOString().split('T')[0];
    
    const todaysItems = items.filter(item => 
      item.createdAt.split('T')[0] === today
    );
    
    const successfulMatches = matches.filter(match => match.isConfirmed);
    
    return {
      totalItems: items.length,
      successfulMatches: successfulMatches.length,
      activeUsers: users.length,
      todaysReports: todaysItems.length,
      totalLost: items.filter(item => item.type === 'lost').length,
      totalFound: items.filter(item => item.type === 'found').length,
      pendingMatches: matches.filter(match => !match.isConfirmed).length,
      verifiedItems: items.filter(item => item.isVerified).length,
    };
  }

  private static updateStats() {
    const stats = this.getStats();
    localStorage.setItem(this.STATS_KEY, JSON.stringify(stats));
  }

  // Clear all data (for testing)
  static clearAllData() {
    localStorage.removeItem(this.ITEMS_KEY);
    localStorage.removeItem(this.MATCHES_KEY);
    localStorage.removeItem(this.NOTIFICATIONS_KEY);
    localStorage.removeItem(this.USERS_KEY);
    localStorage.removeItem(this.STATS_KEY);
  }

  // Initialize basic setup
  static initializeData() {
    // No default users created - users must register
    // This ensures a clean start without demo data
  }
}

// Initialize data on module load
DataStorage.initializeData();
