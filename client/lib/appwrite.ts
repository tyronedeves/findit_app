import { Client, Account, Databases, Storage, Functions } from 'appwrite';

export const client = new Client();

// Configure your Appwrite endpoint and project ID
const endpoint = import.meta.env.VITE_APPWRITE_ENDPOINT || 'https://cloud.appwrite.io/v1';
const projectId = import.meta.env.VITE_APPWRITE_PROJECT_ID || 'your-project-id';

console.log('Appwrite Configuration:', { endpoint, projectId });

client
  .setEndpoint(endpoint)
  .setProject(projectId);

// Test connection on startup
client.setEndpoint(endpoint).setProject(projectId);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);
export const functions = new Functions(client);

// In Appwrite v18+, realtime is handled through the client directly
export const realtime = client;

// Database and Collection IDs
export const DATABASE_ID = import.meta.env.VITE_APPWRITE_DATABASE_ID || 'lostandfound';
export const ITEMS_COLLECTION_ID = import.meta.env.VITE_APPWRITE_ITEMS_COLLECTION_ID || 'items';
export const MATCHES_COLLECTION_ID = import.meta.env.VITE_APPWRITE_MATCHES_COLLECTION_ID || 'matches';
export const NOTIFICATIONS_COLLECTION_ID = import.meta.env.VITE_APPWRITE_NOTIFICATIONS_COLLECTION_ID || 'notifications';

// Storage Bucket ID
export const IMAGES_BUCKET_ID = import.meta.env.VITE_APPWRITE_IMAGES_BUCKET_ID || 'item-images';
