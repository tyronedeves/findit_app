import React, { useState, useEffect } from 'react';
import { Shield, Users, Package, TrendingUp, Check, X, Eye, Trash2, AlertCircle, Target, Clock, Award } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { Item, ItemMatch } from '@shared/types';
import { Progress } from '@/components/ui/progress';

export function Admin() {
  const { user, isAdmin } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalItems: 0,
    pendingVerification: 0,
    totalUsers: 0,
    successfulMatches: 0,
    totalLost: 0,
    totalFound: 0,
    pendingMatches: 0,
    verifiedItems: 0,
  });
  const [matchStats, setMatchStats] = useState({
    totalMatches: 0,
    confirmedMatches: 0,
    pendingMatches: 0,
    highConfidenceMatches: 0,
    averageMatchScore: 0,
    successRate: 0,
  });

  useEffect(() => {
    const loadAdminData = async () => {
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const { RealMatchingService } = await import('@/services/realMatchingService');

        const allItems = DataStorage.getItems();
        const allMatches = RealMatchingService.getAllMatches();
        const realStats = DataStorage.getStats();
        const realMatchStats = RealMatchingService.getMatchStatistics();

        setItems(allItems);
        setMatches(allMatches);
        setStats(realStats);
        setMatchStats(realMatchStats);
      } catch (error) {
        console.error('Error loading admin data:', error?.message || error);
      } finally {
        setLoading(false);
      }
    };

    loadAdminData();

    // Refresh every 30 seconds
    const interval = setInterval(loadAdminData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleVerifyItem = async (itemId: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      DataStorage.updateItem(itemId, { isVerified: true });

      // Refresh data
      const allItems = DataStorage.getItems();
      setItems(allItems);
      setStats(DataStorage.getStats());
    } catch (error) {
      console.error('Error verifying item:', error?.message || error);
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      DataStorage.deleteItem(itemId);

      // Refresh data
      const allItems = DataStorage.getItems();
      setItems(allItems);
      setStats(DataStorage.getStats());
    } catch (error) {
      console.error('Error deleting item:', error?.message || error);
    }
  };

  const handleConfirmMatch = async (matchId: string) => {
    try {
      const { RealMatchingService } = await import('@/services/realMatchingService');
      RealMatchingService.confirmMatch(matchId, user?.$id || 'admin');

      // Refresh data
      const allMatches = RealMatchingService.getAllMatches();
      setMatches(allMatches);
      setMatchStats(RealMatchingService.getMatchStatistics());
    } catch (error) {
      console.error('Error confirming match:', error?.message || error);
    }
  };

  if (!user || !isAdmin) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <Shield className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Access Denied</h1>
            <p className="text-muted-foreground">You don't have permission to access the admin panel.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center">
            <Shield className="h-8 w-8 mr-3" />
            Admin Panel
          </h1>
          <p className="text-muted-foreground">Manage items, users, and system settings</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Items</p>
                  <p className="text-2xl font-bold">{stats.totalItems}</p>
                </div>
                <Package className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pending Verification</p>
                  <p className="text-2xl font-bold">{stats.pendingVerification}</p>
                </div>
                <Eye className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                  <p className="text-2xl font-bold">{stats.totalUsers}</p>
                </div>
                <Users className="h-8 w-8 text-accent" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Successful Matches</p>
                  <p className="text-2xl font-bold">{stats.successfulMatches}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="items" className="space-y-6">
          <TabsList>
            <TabsTrigger value="items">Item Management</TabsTrigger>
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="matches">Match Review</TabsTrigger>
          </TabsList>

          <TabsContent value="items">
            <Card>
              <CardHeader>
                <CardTitle>Recent Items</CardTitle>
                <CardDescription>
                  Review and manage reported items
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8">
                    <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto"></div>
                    <p className="text-muted-foreground mt-2">Loading items...</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Item</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Verified</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {items.slice(0, 20).map((item) => (
                        <TableRow key={item.$id}>
                          <TableCell>
                            <div>
                              <p className="font-medium">{item.title}</p>
                              <p className="text-sm text-muted-foreground">{item.category}</p>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge 
                              variant={item.type === 'lost' ? 'destructive' : 'default'}
                              className={item.type === 'found' ? 'bg-success text-success-foreground' : ''}
                            >
                              {item.type}
                            </Badge>
                          </TableCell>
                          <TableCell>{item.location}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{item.status}</Badge>
                          </TableCell>
                          <TableCell>
                            {item.isVerified ? (
                              <Badge variant="outline" className="bg-success/10 text-success">
                                Verified
                              </Badge>
                            ) : (
                              <Badge variant="outline" className="bg-warning/10 text-warning">
                                Pending
                              </Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center space-x-2">
                              {!item.isVerified && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleVerifyItem(item.$id!)}
                                >
                                  <Check className="h-4 w-4" />
                                </Button>
                              )}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteItem(item.$id!)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>
                  Manage user accounts and permissions
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Users className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">User management features coming soon...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="matches">
            <Card>
              <CardHeader>
                <CardTitle>Match Review</CardTitle>
                <CardDescription>
                  Review and approve potential item matches
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <TrendingUp className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">Match review features coming soon...</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
