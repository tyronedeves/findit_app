# Appwrite Setup Guide for Lost & Found System

This guide will help you set up Appwrite backend services for the Lost & Found system.

## Step 1: Create Appwrite Project

1. Go to [Appwrite Cloud](https://cloud.appwrite.io) or set up your own Appwrite instance
2. Create a new project
3. Note down your project ID and endpoint

## Step 2: Create Database and Collections

### Database Setup
1. Create a new database called `lostandfound`
2. Note down the database ID

### Collections Setup

#### 1. Items Collection (`items`)
Create a collection with the following attributes:

**Required Attributes:**
- `title` (String, required, max: 255)
- `description` (String, required, max: 2000)  
- `category` (String, required, max: 100)
- `location` (String, required, max: 255)
- `dateReported` (String, required)
- `status` (String, required, max: 50) - enum: lost, found, matched, returned
- `type` (String, required, max: 10) - enum: lost, found
- `userId` (String, required, max: 50)
- `isVerified` (Boolean, default: false)

**Optional Attributes:**
- `contactInfo` (JSON)
- `images` (JSON array)
- `tags` (JSON array)
- `matchedWith` (String, max: 50)

**Indexes:**
- `userId` (key: userId, type: key)
- `type` (key: type, type: key)
- `status` (key: status, type: key)
- `category` (key: category, type: key)
- `title_search` (key: title, type: fulltext)
- `description_search` (key: description, type: fulltext)
- `location_search` (key: location, type: fulltext)

**Permissions:**
- Create: Users
- Read: Any
- Update: Users (only their own documents)
- Delete: Users (only their own documents)

#### 2. Matches Collection (`matches`)
Create a collection with the following attributes:

**Required Attributes:**
- `lostItemId` (String, required, max: 50)
- `foundItemId` (String, required, max: 50)
- `matchScore` (Double, required, min: 0, max: 100)
- `isConfirmed` (Boolean, default: false)

**Optional Attributes:**
- `confirmedBy` (String, max: 50)

**Indexes:**
- `lostItemId` (key: lostItemId, type: key)
- `foundItemId` (key: foundItemId, type: key)
- `isConfirmed` (key: isConfirmed, type: key)

**Permissions:**
- Create: Users
- Read: Any
- Update: Users
- Delete: Users

#### 3. Notifications Collection (`notifications`)
Create a collection with the following attributes:

**Required Attributes:**
- `userId` (String, required, max: 50)
- `title` (String, required, max: 255)
- `message` (String, required, max: 1000)
- `type` (String, required, max: 50) - enum: new_item, match_found, item_claimed, admin_notice
- `isRead` (Boolean, default: false)

**Optional Attributes:**
- `relatedItemId` (String, max: 50)

**Indexes:**
- `userId` (key: userId, type: key)
- `isRead` (key: isRead, type: key)
- `type` (key: type, type: key)

**Permissions:**
- Create: Users
- Read: Users (only their own documents)
- Update: Users (only their own documents)
- Delete: Users (only their own documents)

## Step 3: Create Storage Bucket

1. Go to Storage in your Appwrite console
2. Create a new bucket called `item-images`
3. Set the following permissions:
   - Create: Users
   - Read: Any
   - Update: Users
   - Delete: Users
4. Configure file size limits and allowed file types (jpg, jpeg, png, webp)
5. Note down the bucket ID

## Step 4: Setup Admin User

Since Appwrite doesn't have built-in admin roles, we'll use user preferences:

1. Create a user account with email `admin@findit.com`
2. In the Appwrite console, go to Auth > Users
3. Find your admin user and update their preferences to include:
   ```json
   {
     "isAdmin": true
   }
   ```

## Step 5: Environment Configuration

Create a `.env` file in your project root with the following variables:

```env
# Appwrite Configuration
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your-project-id-here
VITE_APPWRITE_DATABASE_ID=lostandfound
VITE_APPWRITE_ITEMS_COLLECTION_ID=items
VITE_APPWRITE_MATCHES_COLLECTION_ID=matches
VITE_APPWRITE_NOTIFICATIONS_COLLECTION_ID=notifications
VITE_APPWRITE_IMAGES_BUCKET_ID=item-images
```

Replace `your-project-id-here` with your actual Appwrite project ID.

## Step 6: Enable Authentication

1. In your Appwrite console, go to Auth
2. Enable Email/Password authentication
3. Configure password requirements as needed
4. Optionally enable email verification

## Step 7: Test the Setup

1. Start your development server: `npm run dev`
2. Try registering a new user account
3. Try logging in with the admin account
4. Test creating a lost/found item
5. Verify that matches are generated automatically

## Optional: Advanced Configuration

### Real-time Updates
The app will automatically use Appwrite's real-time capabilities for live updates.

### Email Templates
Configure email templates in Appwrite for:
- Welcome emails
- Password reset emails
- Match notifications

### Webhooks
Set up webhooks for:
- New item notifications
- Match confirmations
- Admin alerts

## Troubleshooting

### Common Issues:

1. **Permission Errors**: Check collection permissions are set correctly
2. **CORS Errors**: Ensure your domain is added to the platform settings
3. **Index Errors**: Make sure all required indexes are created
4. **Environment Variables**: Verify all VITE_ prefixed variables are set

### Debug Tips:

1. Check browser console for detailed error messages
2. Verify Appwrite console for API calls and errors
3. Test API endpoints directly using Appwrite's built-in API tester

## Migration from localStorage

The system includes both localStorage and Appwrite services. To migrate:

1. Complete the Appwrite setup above
2. Update the imports in your components to use Appwrite services
3. Test thoroughly before removing localStorage fallbacks

## Security Considerations

1. **API Keys**: Never expose server-side API keys in frontend code
2. **Permissions**: Use least-privilege principle for all collection permissions
3. **Validation**: Implement proper data validation on both client and server
4. **Rate Limiting**: Configure appropriate rate limits in Appwrite
5. **HTTPS**: Always use HTTPS in production

## Support

For issues with this setup:
1. Check Appwrite documentation: https://appwrite.io/docs
2. Review collection permissions and indexes
3. Verify environment variables are correct
4. Test with Appwrite's built-in tools first
