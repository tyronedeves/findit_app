import React, { useState, useEffect } from 'react';
import { Star, AlertCircle, CheckCircle, Clock, Package } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Layout } from '@/components/Layout';
import { MatchCard } from '@/components/MatchCard';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { Item, ItemMatch } from '@shared/types';

export function Matches() {
  const { user } = useAuth();
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (user) {
      loadMatches();
    }
  }, [user]);

  const loadMatches = async () => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      const { RealMatchingService } = await import('@/services/realMatchingService');
      
      const allMatches = RealMatchingService.getAllMatches();
      const allItems = DataStorage.getItems();
      
      // Filter matches that involve the current user
      const userMatches = allMatches.filter(match => {
        const lostItem = allItems.find(item => item.$id === match.lostItemId);
        const foundItem = allItems.find(item => item.$id === match.foundItemId);
        return lostItem?.userId === user?.$id || foundItem?.userId === user?.$id;
      });
      
      setMatches(userMatches);
      setItems(allItems);
    } catch (error) {
      console.error('Error loading matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmMatch = async (matchId: string) => {
    setActionLoading(true);
    try {
      const { MatchWorkflowService } = await import('@/services/matchWorkflowService');
      await MatchWorkflowService.confirmMatch(matchId, user?.$id || '');
      await loadMatches();
    } catch (error) {
      console.error('Error confirming match:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectMatch = async (matchId: string) => {
    setActionLoading(true);
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      
      // Remove the match
      const allMatches = DataStorage.getMatches();
      const filteredMatches = allMatches.filter(match => match.$id !== matchId);
      localStorage.setItem('findit_matches', JSON.stringify(filteredMatches));
      
      await loadMatches();
    } catch (error) {
      console.error('Error rejecting match:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const handleMarkReturned = async (matchId: string) => {
    setActionLoading(true);
    try {
      const { MatchWorkflowService } = await import('@/services/matchWorkflowService');
      await MatchWorkflowService.markItemReturned(matchId, user?.$id || '');
      await loadMatches();
    } catch (error) {
      console.error('Error marking as returned:', error);
    } finally {
      setActionLoading(false);
    }
  };

  const getMatchesForTab = (type: string) => {
    return matches.filter(match => {
      switch (type) {
        case 'pending':
          return !match.isConfirmed;
        case 'confirmed':
          return match.isConfirmed && !isMatchReturned(match);
        case 'returned':
          return isMatchReturned(match);
        default:
          return true;
      }
    });
  };

  const isMatchReturned = (match: ItemMatch) => {
    const lostItem = items.find(item => item.$id === match.lostItemId);
    return lostItem?.status === 'returned';
  };

  const getMatchWithItems = (match: ItemMatch) => {
    const lostItem = items.find(item => item.$id === match.lostItemId);
    const foundItem = items.find(item => item.$id === match.foundItemId);
    return { match, lostItem, foundItem };
  };

  if (!user) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-2">Please Log In</h1>
            <p className="text-muted-foreground">You need to be logged in to view your matches.</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (loading) {
    return (
      <Layout>
        <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading your matches...</p>
            </div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header */}
          <div className="text-center space-y-3">
            <h1 className="text-4xl font-bold text-foreground flex items-center justify-center space-x-3">
              <Star className="h-10 w-10 text-yellow-500" />
              <span>Your Matches</span>
            </h1>
            <p className="text-lg text-muted-foreground">
              Potential matches for your lost and found items
            </p>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardContent className="p-6 text-center">
                <Clock className="h-8 w-8 text-yellow-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{getMatchesForTab('pending').length}</div>
                <div className="text-sm text-muted-foreground">Pending</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <CheckCircle className="h-8 w-8 text-green-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{getMatchesForTab('confirmed').length}</div>
                <div className="text-sm text-muted-foreground">Confirmed</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-6 text-center">
                <Package className="h-8 w-8 text-purple-500 mx-auto mb-2" />
                <div className="text-2xl font-bold">{getMatchesForTab('returned').length}</div>
                <div className="text-sm text-muted-foreground">Returned</div>
              </CardContent>
            </Card>
          </div>

          {/* Matches Tabs */}
          <Tabs defaultValue="pending" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="all">All ({matches.length})</TabsTrigger>
              <TabsTrigger value="pending">Pending ({getMatchesForTab('pending').length})</TabsTrigger>
              <TabsTrigger value="confirmed">Confirmed ({getMatchesForTab('confirmed').length})</TabsTrigger>
              <TabsTrigger value="returned">Returned ({getMatchesForTab('returned').length})</TabsTrigger>
            </TabsList>

            {['all', 'pending', 'confirmed', 'returned'].map((tabType) => (
              <TabsContent key={tabType} value={tabType} className="space-y-6">
                {matches.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-12">
                      <Star className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No Matches Yet</h3>
                      <p className="text-muted-foreground mb-4">
                        When potential matches are found for your items, they'll appear here.
                      </p>
                    </CardContent>
                  </Card>
                ) : getMatchesForTab(tabType).length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-8">
                      <AlertCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No {tabType} matches</h3>
                      <p className="text-muted-foreground">
                        No matches in this category at the moment.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-6">
                    {getMatchesForTab(tabType).map((match) => {
                      const { lostItem, foundItem } = getMatchWithItems(match);
                      if (!lostItem || !foundItem) return null;

                      return (
                        <MatchCard
                          key={match.$id}
                          match={match}
                          lostItem={lostItem}
                          foundItem={foundItem}
                          currentUserId={user.$id}
                          onConfirm={handleConfirmMatch}
                          onReject={handleRejectMatch}
                          onMarkReturned={handleMarkReturned}
                        />
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>

          {/* Help Information */}
          <Card className="mt-8">
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertCircle className="h-5 w-5 mr-2" />
                How Matches Work
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid md:grid-cols-2 gap-4 text-sm">
                <div>
                  <h4 className="font-semibold mb-2">Finding Matches</h4>
                  <p className="text-muted-foreground">
                    Our system automatically compares lost and found items based on category, 
                    description, location, and other factors to find potential matches.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Confirming Matches</h4>
                  <p className="text-muted-foreground">
                    When you confirm a match, contact information becomes available so you 
                    can arrange to meet and verify the item.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Safety First</h4>
                  <p className="text-muted-foreground">
                    Always meet in public places for item exchanges and verify item details 
                    before completing the return.
                  </p>
                </div>
                <div>
                  <h4 className="font-semibold mb-2">Mark as Returned</h4>
                  <p className="text-muted-foreground">
                    Once you've successfully returned or received an item, mark it as returned 
                    to help keep our system accurate.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
