import React from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { CheckCircle, Heart, Share2, Star, ArrowLeft, Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Layout } from '@/components/Layout';

export function SuccessStory() {
  const [searchParams] = useSearchParams();
  const itemTitle = searchParams.get('item') || 'your item';
  const returnType = searchParams.get('type') || 'found'; // found or lost

  const isOwner = returnType === 'lost';

  const shareText = `Just successfully ${isOwner ? 'got my lost item back' : 'returned a found item'} using FindIt! 🎉 #LostAndFound #Community`;

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'FindIt Success Story',
          text: shareText,
          url: window.location.origin,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      // Fallback to copy to clipboard
      navigator.clipboard.writeText(`${shareText} ${window.location.origin}`);
      alert('Success story copied to clipboard!');
    }
  };

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-background to-blue-50">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          
          {/* Success Animation */}
          <div className="text-center mb-8">
            <div className="relative">
              <div className="animate-pulse absolute inset-0 bg-green-400 rounded-full opacity-20 scale-110"></div>
              <div className="relative bg-green-500 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
                <CheckCircle className="h-12 w-12 text-white" />
              </div>
            </div>
            
            <h1 className="text-4xl font-bold text-foreground mb-2">
              🎉 Success!
            </h1>
            <p className="text-xl text-muted-foreground">
              {isOwner 
                ? `You've got your "${itemTitle}" back!`
                : `You've successfully returned "${itemTitle}"!`
              }
            </p>
          </div>

          {/* Success Details */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Heart className="h-5 w-5 text-red-500" />
                <span>Community Win!</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">✅</div>
                  <p className="text-sm font-medium">Item Reunited</p>
                  <p className="text-xs text-muted-foreground">
                    {isOwner ? 'Back in your hands' : 'Returned to owner'}
                  </p>
                </div>
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">🤝</div>
                  <p className="text-sm font-medium">Community Helper</p>
                  <p className="text-xs text-muted-foreground">
                    {isOwner ? 'Someone helped you' : 'You helped someone'}
                  </p>
                </div>
              </div>

              <div className="text-center space-y-3">
                <p className="text-sm text-muted-foreground">
                  {isOwner 
                    ? "Thanks to our amazing community, your lost item found its way back to you! Don't forget to thank the person who found it."
                    : "You're awesome! Your kindness in returning this item makes our community stronger and helps restore faith in humanity."
                  }
                </p>
                
                <div className="flex justify-center space-x-2">
                  <Badge className="bg-yellow-100 text-yellow-800">
                    <Star className="h-3 w-3 mr-1" />
                    Community Hero
                  </Badge>
                  <Badge className="bg-green-100 text-green-800">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Mission Complete
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Share Success */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Share2 className="h-5 w-5" />
                <span>Share Your Success</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Help spread the word about our amazing community! Your success story might inspire others to help too.
              </p>
              
              <div className="bg-muted p-3 rounded-lg text-sm">
                <p className="italic">"{shareText}"</p>
              </div>
              
              <Button onClick={handleShare} className="w-full">
                <Share2 className="h-4 w-4 mr-2" />
                Share Success Story
              </Button>
            </CardContent>
          </Card>

          {/* What's Next */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>What's Next?</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <p className="text-sm font-medium">Keep the momentum going:</p>
                <ul className="text-sm text-muted-foreground space-y-1 ml-4">
                  <li>• Keep an eye out for other lost items in your area</li>
                  <li>• Report any new items you find</li>
                  <li>• Tell friends and family about FindIt</li>
                  <li>• Leave feedback to help us improve</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <Button variant="outline" asChild>
                <Link to="/matches">
                  <Star className="h-4 w-4 mr-2" />
                  View All Matches
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/my-items">
                  <Package className="h-4 w-4 mr-2" />
                  My Items
                </Link>
              </Button>
            </div>
            
            <Button asChild className="w-full">
              <Link to="/">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Home
              </Link>
            </Button>
          </div>

          {/* Testimonial */}
          <div className="text-center mt-12 space-y-4">
            <div className="bg-gradient-to-r from-primary/10 to-accent/10 p-6 rounded-lg">
              <p className="text-lg font-medium text-foreground mb-2">
                "FindIt brings out the best in people"
              </p>
              <p className="text-sm text-muted-foreground">
                Every successful return makes our community stronger and more connected.
              </p>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
