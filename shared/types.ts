export interface User {
  $id: string;
  name: string;
  email: string;
  isAdmin?: boolean;
  phone?: string;
}

export interface Item {
  $id?: string;
  title: string;
  description: string;
  category: string;
  location: string;
  dateReported: string;
  status: 'lost' | 'found' | 'matched' | 'returned';
  type: 'lost' | 'found';
  contactInfo: {
    name: string;
    email: string;
    phone?: string;
  };
  images?: string[];
  userId: string;
  isVerified: boolean;
  tags: string[];
  matchedWith?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ItemMatch {
  $id?: string;
  lostItemId: string;
  foundItemId: string;
  matchScore: number;
  isConfirmed: boolean;
  confirmedBy?: string;
  createdAt: string;
}

export interface Notification {
  $id?: string;
  userId: string;
  title: string;
  message: string;
  type: 'new_item' | 'match_found' | 'item_claimed' | 'admin_notice';
  isRead: boolean;
  relatedItemId?: string;
  createdAt: string;
}

export interface SearchFilters {
  category?: string;
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  type?: 'lost' | 'found';
}
