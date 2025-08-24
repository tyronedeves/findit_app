# Complete Guide: Switching from localStorage to Appwrite

This guide will walk you through the complete process of migrating your Lost & Found system from localStorage to Appwrite database and authentication.

## Prerequisites

1. ✅ Complete Appwrite setup (see APPWRITE_SETUP.md)
2. ✅ Valid Appwrite project with all collections created
3. ✅ Environment variables configured
4. ✅ Admin user created in Appwrite

## Phase 1: Environment Setup

### 1. Create `.env` file
```bash
# Copy the example file
cp .env.example .env

# Edit .env with your Appwrite credentials
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your-actual-project-id
VITE_APPWRITE_DATABASE_ID=lostandfound
VITE_APPWRITE_ITEMS_COLLECTION_ID=items
VITE_APPWRITE_MATCHES_COLLECTION_ID=matches
VITE_APPWRITE_NOTIFICATIONS_COLLECTION_ID=notifications
VITE_APPWRITE_IMAGES_BUCKET_ID=item-images
```

### 2. Verify Setup
1. Go to `/admin/migration` in your application
2. Click "Test Appwrite Connection"
3. Ensure all services are working correctly

## Phase 2: Data Migration

### 1. Access Migration Panel
- Login as admin (admin@findit.com)
- Navigate to `/admin/migration`
- Review system status showing localStorage vs Appwrite data

### 2. Migrate Existing Data
1. Click "Migrate to Appwrite"
2. Wait for migration to complete
3. Verify data was transferred correctly
4. Check that items, matches, and notifications are now in Appwrite

## Phase 3: Switch Authentication

### 1. Update App.tsx
```typescript
// Replace this line:
import { AuthProvider } from "@/contexts/AuthContext";

// With this line:
import { AuthProvider } from "@/contexts/AppwriteAuthContext";
```

### 2. Update All Service Imports

Replace localStorage services with Appwrite services in all components:

**In AdminNew.tsx:**
```typescript
// Replace:
const { DataStorage } = await import('@/services/dataStorage');
const { RealMatchingService } = await import('@/services/realMatchingService');

// With:
const { AppwriteService } = await import('@/services/appwriteService');
const { AppwriteMatchingService } = await import('@/services/appwriteMatchingService');
```

**In ReportItem.tsx:**
```typescript
// Replace:
const { DataStorage } = await import('@/services/dataStorage');
const { RealMatchingService } = await import('@/services/realMatchingService');

// With:
const { AppwriteService } = await import('@/services/appwriteService');
const { AppwriteMatchingService } = await import('@/services/appwriteMatchingService');
```

**In MyItems.tsx:**
```typescript
// Replace:
const { DataStorage } = await import('@/services/dataStorage');

// With:
const { AppwriteService } = await import('@/services/appwriteService');
```

**In Profile.tsx:**
```typescript
// Replace:
const { DataStorage } = await import('@/services/dataStorage');

// With:
const { AppwriteService } = await import('@/services/appwriteService');
```

### 3. Update Service Method Calls

**For Items:**
```typescript
// Replace:
DataStorage.getItems()
DataStorage.saveItem(item)
DataStorage.updateItem(id, updates)
DataStorage.deleteItem(id)
DataStorage.getUserItems(userId)

// With:
AppwriteService.getItems()
AppwriteService.createItem(item)
AppwriteService.updateItem(id, updates)
AppwriteService.deleteItem(id)
AppwriteService.getUserItems(userId)
```

**For Matches:**
```typescript
// Replace:
RealMatchingService.getAllMatches()
RealMatchingService.processNewItem(item)
RealMatchingService.confirmMatch(id, userId)

// With:
AppwriteMatchingService.getAllMatches()
AppwriteMatchingService.processNewItem(item)
AppwriteMatchingService.confirmMatch(id, userId)
```

**For Statistics:**
```typescript
// Replace:
DataStorage.getStats()

// With:
AppwriteService.getStats()
```

## Phase 4: Update Specific Components

### 1. Update useRealtime Hook

**File: `client/hooks/useRealtime.ts`**
```typescript
import { useState, useEffect } from 'react';
import { AppwriteService } from '@/services/appwriteService';
import { Item } from '@shared/types';

export function useRealtimeItems() {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadItems = async () => {
      try {
        const allItems = await AppwriteService.getItems();
        const recentItems = allItems
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 20);
        setItems(recentItems);
      } catch (error) {
        console.error('Error loading items:', error);
        setItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadItems();
    const interval = setInterval(loadItems, 30000);
    return () => clearInterval(interval);
  }, []);

  return { items, loading };
}
```

### 2. Update NotificationCenter

**File: `client/components/NotificationCenter.tsx`**
```typescript
// Add these imports at the top:
import { AppwriteService } from '@/services/appwriteService';

// Update the loadNotifications function:
const loadNotifications = async () => {
  if (!user) return;
  
  try {
    const userNotifications = await AppwriteService.getUserNotifications(user.$id);
    setNotifications(userNotifications);
    setUnreadCount(userNotifications.filter(n => !n.isRead).length);
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
};

// Update the markAsRead function:
const markAsRead = async (notificationId: string) => {
  try {
    await AppwriteService.markNotificationAsRead(notificationId);
    await loadNotifications(); // Refresh notifications
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
};
```

### 3. Update Search Page

**File: `client/pages/Search.tsx`**
```typescript
// Replace search functionality:
const handleSearch = async () => {
  setLoading(true);
  try {
    const { AppwriteService } = await import('@/services/appwriteService');
    const results = await AppwriteService.searchItems(searchQuery);
    setSearchResults(results);
  } catch (error) {
    console.error('Search error:', error);
    setSearchResults([]);
  } finally {
    setLoading(false);
  }
};
```

## Phase 5: Authentication Updates

### 1. Remove Demo Credentials

**In Login.tsx, remove the demo credentials section:**
```typescript
// Remove this entire section:
<div className="mt-6">
  <div className="relative">
    <div className="absolute inset-0 flex items-center">
      <div className="w-full border-t border-muted" />
    </div>
    <div className="relative flex justify-center text-xs uppercase">
      <span className="bg-background px-2 text-muted-foreground">Demo Mode</span>
    </div>
  </div>

  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
    <p className="text-sm text-blue-700 text-center">
      <strong>Demo credentials:</strong><br />
      <strong>User:</strong> demo@findit.com / demo123<br />
      <strong>Admin:</strong> admin@findit.com / admin123
    </p>
  </div>
</div>
```

### 2. Update Admin Access

Admin users are now determined by:
1. Email `admin@findit.com` (automatic admin)
2. User preferences with `isAdmin: true` set in Appwrite console

## Phase 6: Testing and Verification

### 1. Test User Registration
1. Create a new user account
2. Verify user can login/logout
3. Test item reporting and searching

### 2. Test Admin Functions
1. Login with admin account
2. Test item verification and deletion
3. Test match confirmation
4. Verify analytics and statistics

### 3. Test Matching Algorithm
1. Report a lost item
2. Report a corresponding found item
3. Verify automatic match generation
4. Test match confirmation process

### 4. Test Real-time Features
1. Open multiple browser tabs
2. Report items in one tab
3. Verify updates appear in other tabs
4. Test notification system

## Phase 7: Cleanup and Final Steps

### 1. Clear localStorage (Optional)
- After verifying everything works correctly
- Use "Clear localStorage" button in migration panel
- Remove localStorage service files if desired

### 2. Remove Demo Services (Optional)
Once confident in Appwrite migration:
```bash
# Remove old localStorage services
rm client/services/dataStorage.ts
rm client/services/realMatchingService.ts
rm client/contexts/AuthContext.tsx
```

### 3. Update Environment for Production
```env
# Use your production Appwrite instance
VITE_APPWRITE_ENDPOINT=https://your-production-appwrite.com/v1
VITE_APPWRITE_PROJECT_ID=production-project-id
```

## Troubleshooting Common Issues

### Authentication Issues
- Verify Appwrite project settings
- Check email/password authentication is enabled
- Ensure admin user has correct preferences

### Permission Errors
- Check collection permissions in Appwrite console
- Verify document-level permissions are correct
- Ensure users can read/write their own documents

### Data Migration Issues
- Verify all collections exist with correct attributes
- Check collection IDs match environment variables
- Ensure indexes are created properly

### Real-time Issues
- Check Appwrite real-time is enabled
- Verify subscription permissions
- Test with browser developer tools network tab

## Benefits After Migration

✅ **Real Database**: Persistent, scalable data storage
✅ **Multi-user Support**: True multi-user functionality
✅ **Real-time Updates**: Live data synchronization
✅ **Image Upload**: Proper file storage and management
✅ **Security**: Built-in authentication and permissions
✅ **Scalability**: Production-ready backend
✅ **Admin Management**: Proper user role management

## Support

If you encounter issues during migration:
1. Check the browser console for detailed errors
2. Verify Appwrite console for API calls and permissions
3. Test individual services using the migration panel
4. Refer to Appwrite documentation for specific issues

The migration panel (`/admin/migration`) provides tools to test, migrate, and manage the transition process.
