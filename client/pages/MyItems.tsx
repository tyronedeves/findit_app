import React, { useState, useEffect } from 'react';
import { Package2, Filter, Search, Eye, Edit, Trash2, MapPin, Calendar, Star, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { Item, ItemMatch } from '@shared/types';

export function MyItems() {
  const { user } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [matches, setMatches] = useState<ItemMatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedItem, setSelectedItem] = useState<Item | null>(null);

  useEffect(() => {
    const loadUserItems = async () => {
      if (!user) return;
      
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const { RealMatchingService } = await import('@/services/realMatchingService');
        
        const userItems = DataStorage.getUserItems(user.$id);
        const allMatches = RealMatchingService.getAllMatches();
        
        setItems(userItems);
        setMatches(allMatches);
      } catch (error) {
        console.error('Error loading user items:', error?.message || error);
      } finally {
        setLoading(false);
      }
    };

    loadUserItems();
  }, [user]);

  const handleDeleteItem = async (itemId: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      const success = DataStorage.deleteItem(itemId);
      
      if (success) {
        setItems(prev => prev.filter(item => item.$id !== itemId));
      }
    } catch (error) {
      console.error('Error deleting item:', error?.message || error);
    }
  };

  const handleMarkReturned = async (itemId: string) => {
    try {
      const { DataStorage } = await import('@/services/dataStorage');
      const updatedItem = DataStorage.updateItem(itemId, { status: 'returned' });
      
      if (updatedItem) {
        setItems(prev => prev.map(item => 
          item.$id === itemId ? updatedItem : item
        ));
      }
    } catch (error) {
      console.error('Error updating item:', error?.message || error);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'lost': return 'bg-red-100 text-red-800 border-red-200';
      case 'found': return 'bg-green-100 text-green-800 border-green-200';
      case 'matched': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'returned': return 'bg-purple-100 text-purple-800 border-purple-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getTypeColor = (type: string) => {
    return type === 'lost' 
      ? 'bg-orange-100 text-orange-800 border-orange-200'
      : 'bg-emerald-100 text-emerald-800 border-emerald-200';
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getItemMatches = (itemId: string) => {
    return matches.filter(match => 
      match.lostItemId === itemId || match.foundItemId === itemId
    );
  };

  const filteredItems = items.filter(item => {
    const matchesSearch = searchQuery === '' || 
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.location.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    const matchesType = typeFilter === 'all' || item.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const groupedItems = {
    all: filteredItems,
    lost: filteredItems.filter(item => item.type === 'lost'),
    found: filteredItems.filter(item => item.type === 'found'),
    matched: filteredItems.filter(item => item.status === 'matched'),
    returned: filteredItems.filter(item => item.status === 'returned')
  };

  if (!user) {
    return (
      <Layout>
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground mb-2">Please Log In</h1>
            <p className="text-muted-foreground">You need to be logged in to view your items.</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background via-accent/5 to-background">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
          {/* Header */}
          <div className="text-center space-y-3">
            <h1 className="text-4xl font-bold text-foreground flex items-center justify-center space-x-3">
              <Package2 className="h-10 w-10" />
              <span>My Items</span>
            </h1>
            <p className="text-lg text-muted-foreground">Manage your reported lost and found items</p>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Search & Filter</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search your items..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="lost">Lost</SelectItem>
                    <SelectItem value="found">Found</SelectItem>
                    <SelectItem value="matched">Matched</SelectItem>
                    <SelectItem value="returned">Returned</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={typeFilter} onValueChange={setTypeFilter}>
                  <SelectTrigger className="w-full md:w-48">
                    <SelectValue placeholder="Filter by type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Types</SelectItem>
                    <SelectItem value="lost">Lost Items</SelectItem>
                    <SelectItem value="found">Found Items</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Items Tabs */}
          <Tabs defaultValue="all" className="space-y-6">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="all">All ({groupedItems.all.length})</TabsTrigger>
              <TabsTrigger value="lost">Lost ({groupedItems.lost.length})</TabsTrigger>
              <TabsTrigger value="found">Found ({groupedItems.found.length})</TabsTrigger>
              <TabsTrigger value="matched">Matched ({groupedItems.matched.length})</TabsTrigger>
              <TabsTrigger value="returned">Returned ({groupedItems.returned.length})</TabsTrigger>
            </TabsList>

            {Object.entries(groupedItems).map(([key, itemsList]) => (
              <TabsContent key={key} value={key} className="space-y-4">
                {loading ? (
                  <div className="text-center py-8">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-2 text-muted-foreground">Loading your items...</p>
                  </div>
                ) : itemsList.length === 0 ? (
                  <Card>
                    <CardContent className="text-center py-12">
                      <Package2 className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
                      <h3 className="text-lg font-medium mb-2">No Items Found</h3>
                      <p className="text-muted-foreground mb-4">
                        {key === 'all' 
                          ? "You haven't reported any items yet." 
                          : `No ${key} items found.`}
                      </p>
                      <Button asChild>
                        <a href="/report">Report an Item</a>
                      </Button>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {itemsList.map((item) => {
                      const itemMatches = getItemMatches(item.$id!);
                      return (
                        <Card key={item.$id} className="hover:shadow-md transition-shadow">
                          <CardHeader className="pb-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <CardTitle className="text-lg line-clamp-1">{item.title}</CardTitle>
                                <CardDescription className="line-clamp-2 mt-1">
                                  {item.description}
                                </CardDescription>
                              </div>
                              <div className="flex flex-col space-y-1 ml-2">
                                <Badge className={getStatusColor(item.status)}>
                                  {item.status}
                                </Badge>
                                <Badge className={getTypeColor(item.type)}>
                                  {item.type}
                                </Badge>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="space-y-2 text-sm text-muted-foreground">
                              <div className="flex items-center space-x-2">
                                <MapPin className="h-4 w-4" />
                                <span>{item.location}</span>
                              </div>
                              <div className="flex items-center space-x-2">
                                <Calendar className="h-4 w-4" />
                                <span>Reported {formatDate(item.createdAt)}</span>
                              </div>
                              {itemMatches.length > 0 && (
                                <div className="flex items-center space-x-2 text-blue-600">
                                  <Star className="h-4 w-4" />
                                  <span>{itemMatches.length} potential match(es)</span>
                                </div>
                              )}
                            </div>

                            <div className="flex space-x-2">
                              <Dialog>
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm" onClick={() => setSelectedItem(item)}>
                                    <Eye className="h-4 w-4 mr-1" />
                                    View
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-2xl">
                                  <DialogHeader>
                                    <DialogTitle>{selectedItem?.title}</DialogTitle>
                                    <DialogDescription>Item details and information</DialogDescription>
                                  </DialogHeader>
                                  {selectedItem && (
                                    <div className="space-y-4">
                                      <div className="flex space-x-2">
                                        <Badge className={getStatusColor(selectedItem.status)}>
                                          {selectedItem.status}
                                        </Badge>
                                        <Badge className={getTypeColor(selectedItem.type)}>
                                          {selectedItem.type}
                                        </Badge>
                                      </div>
                                      <div>
                                        <h4 className="font-medium mb-2">Description</h4>
                                        <p className="text-sm text-muted-foreground">{selectedItem.description}</p>
                                      </div>
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <h4 className="font-medium mb-1">Location</h4>
                                          <p className="text-sm text-muted-foreground">{selectedItem.location}</p>
                                        </div>
                                        <div>
                                          <h4 className="font-medium mb-1">Category</h4>
                                          <p className="text-sm text-muted-foreground">{selectedItem.category}</p>
                                        </div>
                                        <div>
                                          <h4 className="font-medium mb-1">Date Reported</h4>
                                          <p className="text-sm text-muted-foreground">{formatDate(selectedItem.createdAt)}</p>
                                        </div>
                                        <div>
                                          <h4 className="font-medium mb-1">Contact</h4>
                                          <p className="text-sm text-muted-foreground">{selectedItem.contactInfo.email}</p>
                                        </div>
                                      </div>
                                      {selectedItem.tags.length > 0 && (
                                        <div>
                                          <h4 className="font-medium mb-2">Tags</h4>
                                          <div className="flex flex-wrap gap-1">
                                            {selectedItem.tags.map((tag, index) => (
                                              <Badge key={index} variant="secondary" className="text-xs">
                                                {tag}
                                              </Badge>
                                            ))}
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </DialogContent>
                              </Dialog>

                              {item.status === 'matched' && (
                                <Button 
                                  variant="outline" 
                                  size="sm"
                                  onClick={() => handleMarkReturned(item.$id!)}
                                  className="text-green-600 hover:text-green-700"
                                >
                                  Mark Returned
                                </Button>
                              )}

                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700">
                                    <Trash2 className="h-4 w-4 mr-1" />
                                    Delete
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Item</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{item.title}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction 
                                      onClick={() => handleDeleteItem(item.$id!)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      </div>
    </Layout>
  );
}
