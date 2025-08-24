import React, { useState, useEffect } from 'react';
import { Shield, Users, Package, TrendingUp, Check, X, Eye, Trash2, AlertCircle, Target, Clock, Award, Database } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { Item, ItemMatch } from '@shared/types';

export function AdminNew() {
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
    activeUsers: 0,
    todaysReports: 0,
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
        setStats({
          totalItems: realStats.totalItems,
          pendingVerification: realStats.verifiedItems ? realStats.totalItems - realStats.verifiedItems : realStats.totalItems,
          totalUsers: realStats.activeUsers,
          successfulMatches: realStats.successfulMatches,
          totalLost: realStats.totalLost,
          totalFound: realStats.totalFound,
          pendingMatches: realStats.pendingMatches,
          verifiedItems: realStats.verifiedItems,
          activeUsers: realStats.activeUsers,
          todaysReports: realStats.todaysReports,
        });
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
      const refreshedStats = DataStorage.getStats();
      setStats({
        totalItems: refreshedStats.totalItems,
        pendingVerification: refreshedStats.verifiedItems ? refreshedStats.totalItems - refreshedStats.verifiedItems : refreshedStats.totalItems,
        totalUsers: refreshedStats.activeUsers,
        successfulMatches: refreshedStats.successfulMatches,
        totalLost: refreshedStats.totalLost,
        totalFound: refreshedStats.totalFound,
        pendingMatches: refreshedStats.pendingMatches,
        verifiedItems: refreshedStats.verifiedItems,
        activeUsers: refreshedStats.activeUsers,
        todaysReports: refreshedStats.todaysReports,
      });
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
      const refreshedStats = DataStorage.getStats();
      setStats({
        totalItems: refreshedStats.totalItems,
        pendingVerification: refreshedStats.verifiedItems ? refreshedStats.totalItems - refreshedStats.verifiedItems : refreshedStats.totalItems,
        totalUsers: refreshedStats.activeUsers,
        successfulMatches: refreshedStats.successfulMatches,
        totalLost: refreshedStats.totalLost,
        totalFound: refreshedStats.totalFound,
        pendingMatches: refreshedStats.pendingMatches,
        verifiedItems: refreshedStats.verifiedItems,
        activeUsers: refreshedStats.activeUsers,
        todaysReports: refreshedStats.todaysReports,
      });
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
            <p className="text-sm text-muted-foreground mt-4">
              Admin credentials: admin@findit.com / admin123
            </p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-10">
            <h1 className="text-4xl font-bold text-foreground flex items-center mb-3">
              <Shield className="h-10 w-10 mr-4" />
              Admin Dashboard
            </h1>
            <p className="text-lg text-muted-foreground">Manage items, users, and view system analytics</p>
          </div>

          {/* Primary Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
          <Card>
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Total Items</p>
                  <p className="text-3xl font-bold">{stats.totalItems}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.totalLost} lost • {stats.totalFound} found
                  </p>
                </div>
                <Package className="h-8 w-8 text-primary" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Match Success Rate</p>
                  <p className="text-3xl font-bold">{(matchStats.successRate || 0).toFixed(1)}%</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {matchStats.confirmedMatches} of {matchStats.totalMatches} matches
                  </p>
                </div>
                <Target className="h-8 w-8 text-success" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Pending Actions</p>
                  <p className="text-3xl font-bold">{(stats.pendingVerification || 0) + (matchStats.pendingMatches || 0)}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.pendingVerification || 0} verifications • {matchStats.pendingMatches || 0} matches
                  </p>
                </div>
                <AlertCircle className="h-8 w-8 text-warning" />
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                  <p className="text-3xl font-bold">{stats.totalUsers}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.todaysReports || 0} reports today
                  </p>
                </div>
                <Users className="h-8 w-8 text-accent" />
              </div>
            </CardContent>
          </Card>
        </div>

          {/* Detailed Analytics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Award className="h-5 w-5 mr-2" />
                Match Quality
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>Average Match Score</span>
                    <span>{(matchStats.averageMatchScore || 0).toFixed(1)}%</span>
                  </div>
                  <Progress value={matchStats.averageMatchScore || 0} className="h-2" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span>High Confidence Matches</span>
                    <span>{matchStats.highConfidenceMatches}</span>
                  </div>
                  <p className="text-xs text-muted-foreground">Matches with &gt;70% confidence</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center">
                <Clock className="h-5 w-5 mr-2" />
                System Health
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-sm">Verification Rate</span>
                  <span className="text-sm font-semibold">
                    {stats.totalItems > 0 ? ((stats.verifiedItems / stats.totalItems) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Items Matched</span>
                  <span className="text-sm font-semibold">
                    {stats.totalItems > 0 ? ((stats.successfulMatches / stats.totalItems) * 100).toFixed(1) : 0}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm">Active Matches</span>
                  <span className="text-sm font-semibold">{matchStats.pendingMatches}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Quick Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <Button 
                  variant="outline" 
                  className="w-full justify-start"
                  onClick={() => {
                    const tab = document.querySelector('[data-value="matches"]') as HTMLElement;
                    tab?.click();
                  }}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Review {matchStats.pendingMatches} Pending Matches
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={() => {
                    const tab = document.querySelector('[data-value="items"]') as HTMLElement;
                    tab?.click();
                  }}
                >
                  <Check className="h-4 w-4 mr-2" />
                  Verify {stats.pendingVerification} Items
                </Button>
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  asChild
                >
                  <a href="/admin/migration">
                    <Database className="h-4 w-4 mr-2" />
                    Appwrite Migration
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

          {/* Main Content Tabs */}
          <Tabs defaultValue="items" className="space-y-8">
          <TabsList>
            <TabsTrigger value="items">Item Management</TabsTrigger>
            <TabsTrigger value="matches">Match Review</TabsTrigger>
            <TabsTrigger value="analytics">Analytics</TabsTrigger>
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
                ) : items.length === 0 ? (
                  <div className="text-center py-8">
                    <Package className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No items yet</h3>
                    <p className="text-muted-foreground">Items will appear here when users report lost or found items.</p>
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

          <TabsContent value="matches">
            <Card>
              <CardHeader>
                <CardTitle>Match Review</CardTitle>
                <CardDescription>
                  Review and confirm potential item matches
                </CardDescription>
              </CardHeader>
              <CardContent>
                {matches.length === 0 ? (
                  <div className="text-center py-8">
                    <TrendingUp className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-foreground mb-2">No matches yet</h3>
                    <p className="text-muted-foreground">Matches will appear here when the algorithm finds potential connections.</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Lost Item</TableHead>
                        <TableHead>Found Item</TableHead>
                        <TableHead>Confidence</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {matches.slice(0, 20).map((match) => {
                        const lostItem = items.find(item => item.$id === match.lostItemId);
                        const foundItem = items.find(item => item.$id === match.foundItemId);
                        
                        return (
                          <TableRow key={match.$id}>
                            <TableCell>
                              <div>
                                <p className="font-medium">{lostItem?.title || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">{lostItem?.location}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <p className="font-medium">{foundItem?.title || 'Unknown'}</p>
                                <p className="text-sm text-muted-foreground">{foundItem?.location}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center space-x-2">
                                <Progress value={match.matchScore} className="w-20 h-2" />
                                <span className="text-sm font-medium">{match.matchScore.toFixed(1)}%</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              {match.isConfirmed ? (
                                <Badge className="bg-success text-success-foreground">
                                  Confirmed
                                </Badge>
                              ) : (
                                <Badge variant="outline" className="bg-warning/10 text-warning">
                                  Pending
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell>
                              {!match.isConfirmed && (
                                <Button
                                  size="sm"
                                  onClick={() => handleConfirmMatch(match.$id!)}
                                >
                                  <Check className="h-4 w-4 mr-1" />
                                  Confirm
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>System Analytics</CardTitle>
                  <CardDescription>
                    Detailed insights into system performance and usage
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-lg font-semibold mb-4">Item Statistics</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span>Total Lost Items</span>
                          <span className="font-semibold">{stats.totalLost}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Found Items</span>
                          <span className="font-semibold">{stats.totalFound}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Verified Items</span>
                          <span className="font-semibold">{stats.verifiedItems}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Successful Matches</span>
                          <span className="font-semibold">{stats.successfulMatches}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="text-lg font-semibold mb-4">Match Statistics</h4>
                      <div className="space-y-3">
                        <div className="flex justify-between">
                          <span>Total Matches Generated</span>
                          <span className="font-semibold">{matchStats.totalMatches}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Confirmed Matches</span>
                          <span className="font-semibold">{matchStats.confirmedMatches}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>High Confidence Matches</span>
                          <span className="font-semibold">{matchStats.highConfidenceMatches}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Average Match Score</span>
                          <span className="font-semibold">{matchStats.averageMatchScore.toFixed(2)}%</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
        </div>
      </div>
    </Layout>
  );
}
