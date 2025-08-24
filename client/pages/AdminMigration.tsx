import React, { useState, useEffect } from 'react';
import { Database, Server, AlertTriangle, CheckCircle, RefreshCw, Trash2, Upload, Wifi } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { AppwriteMigration } from '@/utils/migrateToAppwrite';
import { AppwriteTest } from '@/utils/appwriteTest';

export function AdminMigration() {
  const { user, isAdmin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [connectionTest, setConnectionTest] = useState<any>(null);
  const [testingConnection, setTestingConnection] = useState(false);

  useEffect(() => {
    if (isAdmin) {
      loadSystemInfo();
    }
  }, [isAdmin]);

  const loadSystemInfo = async () => {
    try {
      const info = await AppwriteMigration.getSystemInfo();
      setSystemInfo(info);
    } catch (error) {
      console.error('Failed to load system info:', error);
    }
  };

  const handleMigration = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      await AppwriteMigration.migrateLocalStorageToAppwrite();
      setMessage({ type: 'success', text: 'Migration completed successfully!' });
      await loadSystemInfo();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Migration failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      const isConnected = await AppwriteMigration.testAppwriteConnection();
      setMessage({ 
        type: isConnected ? 'success' : 'error', 
        text: isConnected ? 'Appwrite connection successful!' : 'Appwrite connection failed' 
      });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Connection test failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleReprocessMatches = async () => {
    setLoading(true);
    setMessage(null);
    
    try {
      await AppwriteMigration.reprocessAllMatches();
      setMessage({ type: 'success', text: 'Matches reprocessed successfully!' });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Reprocessing failed' });
    } finally {
      setLoading(false);
    }
  };

  const handleClearLocalStorage = async () => {
    setLoading(true);
    setMessage(null);

    try {
      await AppwriteMigration.clearLocalStorage();
      setMessage({ type: 'info', text: 'localStorage cleared successfully!' });
      await loadSystemInfo();
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Clear operation failed' });
    } finally {
      setLoading(false);
    }
  };

  const testAppwriteConnection = async () => {
    setTestingConnection(true);
    setConnectionTest(null);

    try {
      const result = await AppwriteTest.testConnection();
      setConnectionTest(result);

      if (result.success) {
        setMessage({ type: 'success', text: 'Appwrite connection successful!' });
      } else {
        setMessage({ type: 'error', text: result.error || 'Connection test failed' });
      }
    } catch (error: any) {
      setConnectionTest({ success: false, error: error.message });
      setMessage({ type: 'error', text: 'Connection test failed: ' + error.message });
    } finally {
      setTestingConnection(false);
    }
  };

  if (!user || !isAdmin) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <AlertTriangle className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Access Denied</h1>
            <p className="text-muted-foreground">Only administrators can access the migration panel.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-10">
            <h1 className="text-4xl font-bold text-foreground mb-3 flex items-center">
              <Database className="h-10 w-10 mr-4" />
              Appwrite Migration
            </h1>
            <p className="text-lg text-muted-foreground">
              Migrate from localStorage to Appwrite database and manage system data
            </p>
          </div>

          {message && (
            <Alert className={`mb-6 ${
              message.type === 'success' ? 'border-green-200 bg-green-50' :
              message.type === 'error' ? 'border-red-200 bg-red-50' :
              'border-blue-200 bg-blue-50'
            }`}>
              <AlertDescription className={
                message.type === 'success' ? 'text-green-800' :
                message.type === 'error' ? 'text-red-800' :
                'text-blue-800'
              }>
                {message.text}
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-8 lg:grid-cols-2">
            {/* System Status */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Server className="h-5 w-5 mr-2" />
                  System Status
                </CardTitle>
                <CardDescription>Current state of localStorage and Appwrite data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {systemInfo ? (
                  <>
                    <div>
                      <h4 className="font-semibold mb-2">localStorage Data</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>Items: <Badge variant="outline">{systemInfo.localStorage.items}</Badge></div>
                        <div>Matches: <Badge variant="outline">{systemInfo.localStorage.matches}</Badge></div>
                        <div>Notifications: <Badge variant="outline">{systemInfo.localStorage.notifications}</Badge></div>
                        <div>Users: <Badge variant="outline">{systemInfo.localStorage.users}</Badge></div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-2 flex items-center">
                        Appwrite Data
                        <Badge className={`ml-2 ${systemInfo.appwrite.connected ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                          {systemInfo.appwrite.connected ? 'Connected' : 'Disconnected'}
                        </Badge>
                      </h4>
                      
                      {systemInfo.appwrite.connected ? (
                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div>Items: <Badge variant="outline">{systemInfo.appwrite.items}</Badge></div>
                          <div>Matches: <Badge variant="outline">{systemInfo.appwrite.matches}</Badge></div>
                          <div>Active Users: <Badge variant="outline">{systemInfo.appwrite.stats?.activeUsers || 0}</Badge></div>
                          <div>Success Rate: <Badge variant="outline">{systemInfo.appwrite.stats?.successfulMatches || 0}</Badge></div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">
                          Appwrite is not connected. Check your configuration.
                        </p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full mx-auto mb-2"></div>
                    <p className="text-sm text-muted-foreground">Loading system status...</p>
                  </div>
                )}

                <Button 
                  variant="outline" 
                  onClick={loadSystemInfo}
                  disabled={loading}
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh Status
                </Button>
              </CardContent>
            </Card>

            {/* Migration Actions */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Upload className="h-5 w-5 mr-2" />
                  Migration Actions
                </CardTitle>
                <CardDescription>Tools to migrate and manage your data</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button
                  onClick={testAppwriteConnection}
                  disabled={testingConnection}
                  variant="outline"
                  className="w-full"
                >
                  <Wifi className="h-4 w-4 mr-2" />
                  {testingConnection ? 'Testing Connection...' : 'Test Appwrite Connection'}
                </Button>

                {connectionTest && (
                  <div className={`p-3 rounded-md text-sm ${
                    connectionTest.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                  }`}>
                    <div className={`font-medium ${connectionTest.success ? 'text-green-800' : 'text-red-800'}`}>
                      {connectionTest.success ? '✅ Connection Successful' : '❌ Connection Failed'}
                    </div>
                    {!connectionTest.success && connectionTest.error && (
                      <div className="text-red-700 mt-1 whitespace-pre-line">
                        {connectionTest.error}
                      </div>
                    )}
                    {connectionTest.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs opacity-75">Technical Details</summary>
                        <pre className="text-xs mt-1 opacity-75 overflow-auto">
                          {JSON.stringify(connectionTest.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                )}

                <Button 
                  onClick={handleMigration}
                  disabled={loading || !systemInfo?.localStorage.items}
                  className="w-full"
                >
                  <Upload className="h-4 w-4 mr-2" />
                  {loading ? 'Migrating...' : 'Migrate to Appwrite'}
                </Button>

                <Button 
                  onClick={handleReprocessMatches}
                  disabled={loading}
                  variant="outline"
                  className="w-full"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reprocess All Matches
                </Button>

                <Button 
                  onClick={handleClearLocalStorage}
                  disabled={loading}
                  variant="destructive"
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear localStorage
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Instructions */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle>Migration Instructions</CardTitle>
              <CardDescription>Step-by-step guide to migrate to Appwrite</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start space-x-3">
                  <Badge className="mt-1">1</Badge>
                  <div>
                    <p className="font-medium">Configure Appwrite</p>
                    <p className="text-sm text-muted-foreground">
                      Set up your Appwrite project, database, and collections as described in APPWRITE_SETUP.md
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Badge className="mt-1">2</Badge>
                  <div>
                    <p className="font-medium">Test Connection</p>
                    <p className="text-sm text-muted-foreground">
                      Use the "Test Appwrite Connection" button to verify your setup is working
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Badge className="mt-1">3</Badge>
                  <div>
                    <p className="font-medium">Migrate Data</p>
                    <p className="text-sm text-muted-foreground">
                      Click "Migrate to Appwrite" to transfer all localStorage data to Appwrite
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Badge className="mt-1">4</Badge>
                  <div>
                    <p className="font-medium">Update Application</p>
                    <p className="text-sm text-muted-foreground">
                      Switch your app to use AppwriteAuthContext and Appwrite services instead of localStorage
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Badge className="mt-1">5</Badge>
                  <div>
                    <p className="font-medium">Clean Up</p>
                    <p className="text-sm text-muted-foreground">
                      After verifying everything works, use "Clear localStorage" to remove old data
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
