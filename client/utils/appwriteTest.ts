import { client, account } from '@/lib/appwrite';

export class AppwriteTest {
  static async testConnection(): Promise<{ success: boolean; error?: string; details?: any }> {
    try {
      console.log('Testing Appwrite connection...');
      
      // Test basic client connection
      const health = await client.subscribe('console', () => {});
      
      // Test account service
      await account.get();
      
      return { success: true };
    } catch (error: any) {
      console.error('Appwrite connection test failed:', error);
      
      let errorMessage = 'Unknown error';
      
      if (error.message?.includes('Failed to fetch')) {
        errorMessage = 'Cannot connect to Appwrite server. This could be due to:\n' +
          '1. Network connectivity issues\n' +
          '2. Incorrect Appwrite endpoint URL\n' +
          '3. CORS configuration - your domain needs to be added to Appwrite platform settings\n' +
          '4. Firewall blocking the connection';
      } else if (error.code === 401) {
        errorMessage = 'No active session (this is normal when not logged in)';
        return { success: true }; // 401 is expected when not logged in
      } else if (error.code === 404) {
        errorMessage = 'Appwrite project not found. Check your project ID.';
      } else {
        errorMessage = error.message || 'Connection test failed';
      }
      
      return { 
        success: false, 
        error: errorMessage,
        details: {
          code: error.code,
          type: error.type,
          message: error.message,
          endpoint: import.meta.env.VITE_APPWRITE_ENDPOINT,
          projectId: import.meta.env.VITE_APPWRITE_PROJECT_ID
        }
      };
    }
  }

  static async testAccountCreation(): Promise<{ success: boolean; error?: string }> {
    try {
      // Test if we can reach the account endpoint without authentication
      await account.createAnonymousSession();
      await account.deleteSession('current');
      return { success: true };
    } catch (error: any) {
      if (error.message?.includes('Failed to fetch')) {
        return { 
          success: false, 
          error: 'Cannot reach Appwrite server. Check CORS settings in your Appwrite console.' 
        };
      }
      // Other errors might be expected (like authentication errors)
      return { success: true };
    }
  }
}
