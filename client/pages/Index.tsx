import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Plus, MapPin, Clock, Users, TrendingUp, ArrowRight, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/Layout';
import { useAuth } from '@/contexts/AppwriteAuthContext';
import { useRealtimeItems } from '@/hooks/useRealtime';

export function Index() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const { items: recentItems, loading } = useRealtimeItems();
  const [stats, setStats] = useState({
    totalItems: 0,
    successfulMatches: 0,
    activeUsers: 0,
    todaysReports: 0,
  });

  // Load real stats
  useEffect(() => {
    const loadStats = async () => {
      try {
        const { DataStorage } = await import('@/services/dataStorage');
        const realStats = DataStorage.getStats();
        setStats(realStats);
      } catch (error) {
        console.error('Error loading stats:', error);
      }
    };

    loadStats();

    // Refresh stats every 30 seconds
    const interval = setInterval(loadStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/search?q=${encodeURIComponent(searchQuery)}`;
    }
  };

  return (
    <Layout>
      <div className="bg-gradient-to-br from-primary/10 via-background to-accent/5">
        {/* Hero Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center space-y-10">
            <div className="space-y-4">
              <h1 className="text-4xl md:text-6xl font-bold text-foreground">
                Find What You've
                <span className="text-primary"> Lost</span>
              </h1>
              <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                Connect with your community to reunite lost items with their owners. 
                Report, search, and recover with our smart matching system.
              </p>
            </div>

            {/* Search Bar */}
            <form onSubmit={handleSearch} className="max-w-2xl mx-auto">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search for lost or found items..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-14 pl-12 pr-32 text-lg rounded-xl border-2 focus:border-primary"
                />
                <Button 
                  type="submit"
                  className="absolute right-2 top-1/2 transform -translate-y-1/2 h-10 px-6"
                >
                  Search
                </Button>
              </div>
            </form>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Button size="lg" className="h-12 px-8 text-lg" asChild>
                <Link to="/report">
                  <Plus className="h-5 w-5 mr-2" />
                  Report Lost Item
                </Link>
              </Button>
              <Button size="lg" variant="outline" className="h-12 px-8 text-lg" asChild>
                <Link to="/report?type=found">
                  <MapPin className="h-5 w-5 mr-2" />
                  Report Found Item
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-primary">{stats.totalItems}</div>
              <div className="text-sm text-muted-foreground">Total Items</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-success">{stats.successfulMatches}</div>
              <div className="text-sm text-muted-foreground">Successful Matches</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-accent">{stats.activeUsers}</div>
              <div className="text-sm text-muted-foreground">Active Users</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6 text-center">
              <div className="text-3xl font-bold text-warning">{stats.todaysReports}</div>
              <div className="text-sm text-muted-foreground">Today's Reports</div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Items */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Recent Reports</h2>
            <p className="text-muted-foreground">Latest lost and found items in your area</p>
          </div>
          <Button variant="outline" asChild>
            <Link to="/search">
              View All <ArrowRight className="h-4 w-4 ml-2" />
            </Link>
          </Button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {loading ? (
            // Loading skeleton
            Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader>
                  <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </CardHeader>
                <CardContent>
                  <div className="h-3 bg-muted rounded w-full mb-2"></div>
                  <div className="h-3 bg-muted rounded w-2/3"></div>
                </CardContent>
              </Card>
            ))
          ) : recentItems.length > 0 ? (
            recentItems.slice(0, 6).map((item) => (
              <Card key={item.$id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{item.title}</CardTitle>
                      <CardDescription className="text-sm text-muted-foreground">
                        {item.category} • {item.location}
                      </CardDescription>
                    </div>
                    <Badge
                      variant={item.type === 'lost' ? 'destructive' : 'default'}
                      className={item.type === 'found' ? 'bg-success text-success-foreground' : ''}
                    >
                      {item.type}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{item.description}</p>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1" />
                      {new Date(item.dateReported).toLocaleDateString()}
                    </div>
                    {item.isVerified && (
                      <Badge variant="outline" className="text-xs">
                        Verified
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center py-12">
              <Package className="h-16 w-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Items Reported Yet</h3>
              <p className="text-muted-foreground mb-6">
                Be the first to report a lost or found item in your community
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button asChild>
                  <Link to="/report">
                    <Plus className="h-4 w-4 mr-2" />
                    Report Lost Item
                  </Link>
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/report?type=found">
                    <MapPin className="h-4 w-4 mr-2" />
                    Report Found Item
                  </Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* How It Works */}
      <div className="bg-muted/50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground mb-4">How FindIt Works</h2>
            <p className="text-xl text-muted-foreground">Simple steps to reunite items with their owners</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="h-16 w-16 bg-primary rounded-full flex items-center justify-center mx-auto mb-4">
                <Plus className="h-8 w-8 text-primary-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Report an Item</h3>
              <p className="text-muted-foreground">Lost something? Found something? Report it with details and photos.</p>
            </div>
            <div className="text-center">
              <div className="h-16 w-16 bg-accent rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="h-8 w-8 text-accent-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Smart Matching</h3>
              <p className="text-muted-foreground">Our algorithm finds potential matches and notifies both parties.</p>
            </div>
            <div className="text-center">
              <div className="h-16 w-16 bg-success rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="h-8 w-8 text-success-foreground" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Get Connected</h3>
              <p className="text-muted-foreground">Connect safely with the other person to arrange the return.</p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
