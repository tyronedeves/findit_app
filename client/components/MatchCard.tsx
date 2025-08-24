import React, { useState } from 'react';
import { Star, MessageCircle, Check, X, MapPin, Calendar, User, Phone, Mail, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Item, ItemMatch } from '@shared/types';

interface MatchCardProps {
  match: ItemMatch;
  lostItem: Item;
  foundItem: Item;
  currentUserId: string;
  onConfirm: (matchId: string) => Promise<void>;
  onReject: (matchId: string) => Promise<void>;
  onMarkReturned: (matchId: string) => Promise<void>;
}

export function MatchCard({ 
  match, 
  lostItem, 
  foundItem, 
  currentUserId, 
  onConfirm, 
  onReject,
  onMarkReturned 
}: MatchCardProps) {
  const [showContactDialog, setShowContactDialog] = useState(false);
  
  const isOwner = lostItem.userId === currentUserId;
  const isFinder = foundItem.userId === currentUserId;
  const isMyMatch = isOwner || isFinder;
  
  const otherItem = isOwner ? foundItem : lostItem;
  const myItem = isOwner ? lostItem : foundItem;
  const otherPerson = otherItem.contactInfo;

  const getMatchScoreColor = (score: number) => {
    if (score >= 80) return 'text-green-600 bg-green-100';
    if (score >= 60) return 'text-yellow-600 bg-yellow-100';
    return 'text-orange-600 bg-orange-100';
  };

  const getStatusBadge = () => {
    if (match.isConfirmed && lostItem.status === 'returned') {
      return <Badge className="bg-purple-100 text-purple-800">Item Returned</Badge>;
    }
    if (match.isConfirmed) {
      return <Badge className="bg-green-100 text-green-800">Match Confirmed</Badge>;
    }
    return <Badge className="bg-blue-100 text-blue-800">Pending Confirmation</Badge>;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg flex items-center space-x-2">
              <Star className="h-5 w-5 text-yellow-500" />
              <span>Potential Match Found!</span>
            </CardTitle>
            <CardDescription>
              {isOwner ? 'Someone may have found your item' : 'This item might match someone\'s lost item'}
            </CardDescription>
          </div>
          <div className="flex flex-col items-end space-y-2">
            <Badge className={`${getMatchScoreColor(match.matchScore)} font-semibold`}>
              {match.matchScore.toFixed(1)}% Match
            </Badge>
            {getStatusBadge()}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Items Comparison */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Lost Item */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Badge variant="destructive">Lost</Badge>
              {lostItem.userId === currentUserId && <Badge variant="outline">Your Item</Badge>}
            </div>
            <h4 className="font-semibold mb-2">{lostItem.title}</h4>
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{lostItem.description}</p>
            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center space-x-1">
                <MapPin className="h-3 w-3" />
                <span>{lostItem.location}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span>Lost on {formatDate(lostItem.dateReported)}</span>
              </div>
            </div>
          </div>

          {/* Found Item */}
          <div className="border rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-3">
              <Badge className="bg-green-100 text-green-800">Found</Badge>
              {foundItem.userId === currentUserId && <Badge variant="outline">Your Item</Badge>}
            </div>
            <h4 className="font-semibold mb-2">{foundItem.title}</h4>
            <p className="text-sm text-muted-foreground mb-3 line-clamp-2">{foundItem.description}</p>
            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center space-x-1">
                <MapPin className="h-3 w-3" />
                <span>{foundItem.location}</span>
              </div>
              <div className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span>Found on {formatDate(foundItem.dateReported)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Match Details */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h5 className="font-medium text-blue-800 mb-2">Why this is a potential match:</h5>
          <div className="space-y-1 text-sm text-blue-700">
            <div>• Same category: {lostItem.category}</div>
            <div>• Similar location: {lostItem.location} ↔ {foundItem.location}</div>
            <div>• {match.matchScore.toFixed(1)}% overall similarity</div>
          </div>
        </div>

        {/* Actions */}
        {isMyMatch && (
          <div className="space-y-4">
            {!match.isConfirmed ? (
              <div className="flex space-x-3">
                <Button 
                  onClick={() => onConfirm(match.$id!)}
                  className="flex-1"
                >
                  <Check className="h-4 w-4 mr-2" />
                  Confirm Match
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => onReject(match.$id!)}
                  className="flex-1"
                >
                  <X className="h-4 w-4 mr-2" />
                  Not a Match
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <Alert>
                  <Check className="h-4 w-4" />
                  <AlertDescription>
                    Match confirmed! You can now contact the other person to arrange the return.
                  </AlertDescription>
                </Alert>

                <div className="flex space-x-3">
                  <Dialog open={showContactDialog} onOpenChange={setShowContactDialog}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="flex-1">
                        <MessageCircle className="h-4 w-4 mr-2" />
                        Contact {isOwner ? 'Finder' : 'Owner'}
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Contact Information</DialogTitle>
                        <DialogDescription>
                          Here's how to contact the {isOwner ? 'finder' : 'owner'} of this item
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="flex items-center space-x-3 p-3 bg-muted rounded-lg">
                          <User className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{otherPerson.name}</p>
                            <p className="text-sm text-muted-foreground">
                              {isOwner ? 'Found your item' : 'Lost this item'}
                            </p>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div className="flex items-center space-x-3">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">Email</p>
                              <p className="text-sm text-muted-foreground">{otherPerson.email}</p>
                            </div>
                            <Button size="sm" variant="outline" asChild>
                              <a href={`mailto:${otherPerson.email}?subject=FindIt Match: ${myItem.title}`}>
                                <ExternalLink className="h-3 w-3 mr-1" />
                                Email
                              </a>
                            </Button>
                          </div>

                          {otherPerson.phone && (
                            <div className="flex items-center space-x-3">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              <div className="flex-1">
                                <p className="text-sm font-medium">Phone</p>
                                <p className="text-sm text-muted-foreground">{otherPerson.phone}</p>
                              </div>
                              <Button size="sm" variant="outline" asChild>
                                <a href={`tel:${otherPerson.phone}`}>
                                  <ExternalLink className="h-3 w-3 mr-1" />
                                  Call
                                </a>
                              </Button>
                            </div>
                          )}
                        </div>

                        <Alert>
                          <AlertDescription>
                            <strong>Safety tip:</strong> Meet in a public place for the item exchange and verify the item details before completing the return.
                          </AlertDescription>
                        </Alert>
                      </div>
                    </DialogContent>
                  </Dialog>

                  {lostItem.status !== 'returned' && (
                    <Button
                      onClick={async () => {
                        await onMarkReturned(match.$id!);
                        // Redirect to success page
                        window.location.href = `/success?item=${encodeURIComponent(myItem.title)}&type=${myItem.type}`;
                      }}
                      className="flex-1"
                    >
                      <Check className="h-4 w-4 mr-2" />
                      Mark as Returned
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {!isMyMatch && (
          <Alert>
            <AlertDescription>
              This match involves other users. They will be notified to confirm the match.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
