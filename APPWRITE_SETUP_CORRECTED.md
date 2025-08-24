
# Appwrite Setup Guide for Lost & Found System (CORRECTED)

This guide will help you set up Appwrite backend services for the Lost & Found system.

## Step 1: Create Appwrite Project

1. Go to [Appwrite Cloud](https://cloud.appwrite.io) or set up your own Appwrite instance
2. Create a new project
3. Note down your project ID and endpoint
4. Add your domain to the platform settings (e.g., `localhost`, `your-domain.com`)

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
- `dateReported` (String, required, max: 30)
- `status` (String, required, max: 50) - enum: lost, found, matched, returned
- `type` (String, required, max: 10) - enum: lost, found
- `userId` (String, required, max: 50)
- `isVerified` (Boolean, default: false)
- `tags` (String, required, max: 500, default: "")
- `contactInfo` (String, required, max: 1000)

**Optional Attributes:**
- `images` (String, max: 2000, default: "")

**Data Format Notes:**
- `tags`: Store as comma-separated string (e.g., "electronics,phone,black")
- `contactInfo`: Store as JSON string (e.g., '{"name":"John","email":"john@example.com","phone":"123-456-7890"}')
- `images`: Store as JSON string array (e.g., '["url1.jpg","url2.jpg"]')
- `matchedWith` (String, max: 50)

**Indexes:**
- `userId` (key: userId, type: key)
- `type` (key: type, type: key)
- `status` (key: status, type: key)
- `category` (key: category, type: key)
- `title_search` (key: title, type: fulltext)
- `description_search` (key: description, type: fulltext)
- `location_search` (key: location, type: fulltext)
- `tags_search` (key: tags, type: fulltext)

**Permissions:**
- Create: `role:users`
- Read: `role:any`
- Update: `role:users` (add user-level permissions for document owners)
- Delete: `role:users` (add user-level permissions for document owners)

#### 2. Matches Collection (`matches`)
Create a collection with the following attributes:

**Required Attributes:**
- `lostItemId` (String, required, max: 50)
- `foundItemId` (String, required, max: 50)
- `matchScore` (Float, required, min: 0, max: 100)
- `isConfirmed` (Boolean, required, default: false)

**Optional Attributes:**
- `confirmedBy` (String, max: 50)

**Indexes:**
- `lostItemId` (key: lostItemId, type: key)
- `foundItemId` (key: foundItemId, type: key)
- `isConfirmed` (key: isConfirmed, type: key)
- `combined_items` (key: [lostItemId, foundItemId], type: key) - for unique matching

**Permissions:**
- Create: `role:users`
- Read: `role:any`
- Update: `role:users`
- Delete: `role:users`

#### 3. Notifications Collection (`notifications`)
Create a collection with the following attributes:

**Required Attributes:**
- `userId` (String, required, max: 50)
- `title` (String, required, max: 255)
- `message` (String, required, max: 1000)
- `type` (String, required, max: 50) - enum: new_item, match_found, item_claimed, admin_notice
- `isRead` (Boolean, required, default: false)

**Optional Attributes:**
- `relatedItemId` (String, max: 50)

**Indexes:**
- `userId` (key: userId, type: key)
- `isRead` (key: isRead, type: key)
- `type` (key: type, type: key)
- `user_read` (key: [userId, isRead], type: key) - for efficient querying

**Permissions:**
- Create: `role:users`
- Read: `role:users` (add user-level permissions for document owners)
- Update: `role:users` (add user-level permissions for document owners)
- Delete: `role:users` (add user-level permissions for document owners)

## Step 3: Create Storage Bucket

1. Go to Storage in your Appwrite console
2. Create a new bucket called `item-images`
3. Set the following permissions:
   - Create: `role:users`
   - Read: `role:any`
   - Update: `role:users`
   - Delete: `role:users`
4. Configure file settings:
   - Maximum file size: 10MB
   - Allowed file extensions: `jpg,jpeg,png,webp,gif`
   - Enable antivirus scanning (if available)
5. Note down the bucket ID

## Step 4: Platform Configuration

1. In your Appwrite console, go to Settings > Platforms
2. Add a new Web platform
3. Enter your domain (e.g., `localhost` for development, `yourdomain.com` for production)
4. This prevents CORS errors

## Step 5: Setup Admin User

Since Appwrite doesn't have built-in admin roles, we'll use user preferences:

1. **Option A: Via Console (Recommended)**
   - Create a user account with email `admin@findit.com` and a secure password
   - In the Appwrite console, go to Auth > Users
   - Find your admin user and update their preferences to include:
     ```json
     {
       "isAdmin": true,
       "phone": ""
     }
     ```

2. **Option B: Via Registration**
   - Register normally through the app with `admin@findit.com`
   - Manually update preferences in the console afterwards

## Step 6: Environment Configuration

Create a `.env` file in your project root with the following variables:

```env
# Appwrite Configuration
VITE_APPWRITE_ENDPOINT=https://cloud.appwrite.io/v1
VITE_APPWRITE_PROJECT_ID=your-actual-project-id
VITE_APPWRITE_DATABASE_ID=your-database-id
VITE_APPWRITE_ITEMS_COLLECTION_ID=your-items-collection-id
VITE_APPWRITE_MATCHES_COLLECTION_ID=your-matches-collection-id
VITE_APPWRITE_NOTIFICATIONS_COLLECTION_ID=your-notifications-collection-id
VITE_APPWRITE_IMAGES_BUCKET_ID=your-bucket-id
```

**Important:** Replace ALL placeholder values with your actual IDs from the Appwrite console.

## Step 7: Enable Authentication

1. In your Appwrite console, go to Auth
2. Enable **Email/Password** authentication
3. Enable **Phone** authentication
4. Configure password requirements:
   - Minimum length: 8 characters
   - Require uppercase/lowercase/numbers as needed
5. Configure SMS provider for phone authentication:
   - Go to Auth > Settings
   - Configure your SMS provider (Twilio, Telesign, etc.)
   - Add your SMS provider credentials
6. **Optional:** Enable email verification for production
7. **Optional:** Configure password reset emails

### Phone Authentication Setup
For phone authentication to work, you need to:
1. Set up an SMS provider in your Appwrite console
2. Configure the provider credentials (API keys, sender ID, etc.)
3. Test with a valid phone number including country code
4. Make sure your phone number format includes the country code (e.g., +1234567890)

## Step 8: Test the Setup

### 8.1 Connection Test
1. Start your development server: `npm run dev`
2. Go to `/admin/migration` (login as admin first)
3. Click "Test Appwrite Connection"
4. Ensure all services show as working

### 8.2 Authentication Test
1. Try registering a new user account
2. Try logging in with the admin account (`admin@findit.com`)
3. Verify admin panel access

### 8.3 Functionality Test
1. Test creating a lost/found item
2. Verify items appear in the database
3. Test the matching algorithm
4. Check notifications are created

## Step 9: Migration from localStorage

If you have existing localStorage data:

1. Login as admin
2. Go to `/admin/migration`
3. Review system status
4. Click "Migrate to Appwrite" to transfer data
5. Verify migration was successful
6. Update your app to use Appwrite services (see SWITCHING_TO_APPWRITE.md)

## Advanced Configuration

### Real-time Updates
Real-time subscriptions are automatically handled by the Appwrite client. No additional setup required.

### Email Templates (Optional)
Configure custom email templates in Appwrite for:
- Welcome emails
- Password reset emails  
- Email verification

### Webhooks (Optional)
Set up webhooks for external integrations:
- New item notifications to Slack/Discord
- Match confirmations to external systems
- Admin alerts for system events

### Security Headers (Production)
Configure security headers in Appwrite:
- CORS origins
- Content Security Policy
- Rate limiting rules

## Troubleshooting

### Common Issues:

1. **CORS Errors**
   - Ensure your domain is added to Platform settings
   - Check the endpoint URL is correct
   - Verify protocol (http vs https)

2. **Permission Errors**
   - Double-check collection permissions
   - Ensure document-level permissions are set
   - Verify user is authenticated

3. **Index Errors**
   - Create all required indexes listed above
   - Wait for index creation to complete
   - Check index names match exactly

4. **Authentication Issues**
   - Verify Email/Password auth is enabled
   - Check user preferences are set correctly for admin
   - Ensure password meets requirements

5. **Environment Variables**
   - All variables must start with `VITE_`
   - Restart dev server after changing .env
   - Verify all IDs are correct (no placeholder values)

### Debug Steps:

1. **Browser Console:** Check for detailed error messages
2. **Appwrite Console:** Review API calls and errors in the console
3. **Network Tab:** Inspect failed requests for specific error codes
4. **Migration Panel:** Use `/admin/migration` to test individual services

### Error Codes:
- **401:** Authentication required or invalid session
- **403:** Permission denied - check collection/document permissions  
- **404:** Collection/database not found - verify IDs
- **429:** Rate limit exceeded - wait or increase limits

## Security Best Practices

1. **API Keys:** Never expose server-side API keys in frontend code
2. **Permissions:** Use least-privilege principle for all permissions
3. **Validation:** Implement proper data validation
4. **Rate Limiting:** Configure appropriate limits in production
5. **HTTPS:** Always use HTTPS in production environments
6. **Admin Access:** Secure admin credentials and limit admin users

## Production Deployment

### Before going live:
1. Update environment variables for production
2. Configure proper domain in platform settings
3. Enable email verification
4. Set up proper backup procedures
5. Configure monitoring and alerts
6. Test all functionality thoroughly

### Recommended production settings:
- Enable antivirus scanning for file uploads
- Set appropriate rate limits
- Configure email templates
- Enable 2FA for admin accounts (if available)
- Set up proper logging and monitoring

## Support Resources

- [Appwrite Documentation](https://appwrite.io/docs)
- [Appwrite Community Discord](https://discord.com/invite/GSeTUeA)
- [Appwrite GitHub Issues](https://github.com/appwrite/appwrite/issues)

For project-specific issues:
1. Check this setup guide thoroughly
2. Verify all collection attributes and permissions
3. Test with the migration panel tools
4. Review browser console for specific error messages
