import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Plus, ShoppingBasket, Edit, Trash2, Clock, AlertCircle, ClipboardList } from "lucide-react";
import { Header } from "@/components/header";
import { ShoppingList } from "@/components/shopping-list";
import { ShoppingListItem } from "@/components/list-item";
import { useAuth } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  getGuestList, 
  saveGuestList, 
  createGuestList, 
  addItemToGuestList, 
  updateItemInGuestList, 
  deleteItemFromGuestList,
  clearGuestList,
  type GuestList
} from "@/lib/local-storage";
import type { ShoppingListSummary, ListItem } from "@shared/schema";

export default function HomePage() {
  const { user } = useAuth();
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'name' | 'date'>('date');
  const [newListTitle, setNewListTitle] = useState("");
  const [guestList, setGuestList] = useState<GuestList | null>(null);
  const [newItemName, setNewItemName] = useState("");
  const [newItemQuantity, setNewItemQuantity] = useState("");
  const { toast } = useToast();

  // Load guest list on mount
  useEffect(() => {
    if (!user) {
      const stored = getGuestList();
      setGuestList(stored);
    }
  }, [user]);

  // Clear guest list when user logs in
  useEffect(() => {
    if (user && guestList) {
      clearGuestList();
      setGuestList(null);
    }
  }, [user, guestList]);

  const { data: lists, isLoading } = useQuery<ShoppingListSummary[]>({
    queryKey: ["/api/lists", { sortBy }],
    enabled: !!user,
  });

  const createListMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await apiRequest("POST", "/api/lists", { title });
      return await res.json();
    },
    onSuccess: (newList) => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      setSelectedListId(newList.id);
      setNewListTitle("");
      toast({
        title: "List created",
        description: `"${newList.title}" has been created successfully.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error creating list",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (user) {
      if (newListTitle.trim()) {
        createListMutation.mutate(newListTitle.trim());
      }
    } else {
      // Guest mode
      const title = newListTitle.trim() || "My Shopping List";
      const newGuestList = createGuestList(title);
      setGuestList(newGuestList);
      setNewListTitle("");
      toast({
        title: "List created",
        description: `"${title}" has been created in guest mode.`,
      });
    }
  };

  const handleAddItemToGuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItemName.trim()) {
      if (guestList) {
        const updatedList = addItemToGuestList(guestList, newItemName.trim(), newItemQuantity.trim() || "1");
        setGuestList(updatedList);
      } else {
        const newList = createGuestList("My Shopping List");
        const updatedList = addItemToGuestList(newList, newItemName.trim(), newItemQuantity.trim() || "1");
        setGuestList(updatedList);
      }
      setNewItemName("");
      setNewItemQuantity("");
    }
  };

  const handleUpdateGuestItem = (itemId: string, updates: Partial<Pick<ListItem, 'name' | 'quantity' | 'completed'>>) => {
    if (guestList) {
      const updatedList = updateItemInGuestList(guestList, itemId, updates);
      setGuestList(updatedList);
    }
  };

  const handleDeleteGuestItem = (itemId: string) => {
    if (guestList) {
      const updatedList = deleteItemFromGuestList(guestList, itemId);
      setGuestList(updatedList);
    }
  };

  const formatTimeAgo = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 60) {
      return diffInMinutes <= 1 ? "Just now" : `${diffInMinutes} minutes ago`;
    }
    
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) {
      return diffInHours === 1 ? "1 hour ago" : `${diffInHours} hours ago`;
    }
    
    const diffInDays = Math.floor(diffInHours / 24);
    if (diffInDays === 1) {
      return "Yesterday";
    } else if (diffInDays < 7) {
      return `${diffInDays} days ago`;
    }
    
    return date.toLocaleDateString();
  };

  if (!user) {
    // Guest Mode
    return (
      <div className="min-h-screen bg-slate-50">
        <Header />
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center mb-12">
            <h2 className="text-4xl font-bold text-slate-800 mb-4">Create Your Shopping Lists</h2>
            <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
              Organize your grocery shopping with smart lists. Start creating immediately, or sign in to save your lists forever.
            </p>
            
            <Card className="max-w-2xl mx-auto mb-8">
              <CardHeader>
                <h3 className="text-2xl font-semibold text-slate-800">Quick Start</h3>
              </CardHeader>
              <CardContent className="space-y-6">
                <form onSubmit={handleCreateList} className="space-y-4" data-testid="form-create-list">
                  <div className="flex flex-col sm:flex-row gap-4">
                    <div className="flex-1">
                      <Input
                        type="text"
                        placeholder="List name (optional)"
                        value={newListTitle}
                        onChange={(e) => setNewListTitle(e.target.value)}
                        data-testid="input-list-name"
                      />
                    </div>
                    <Button 
                      type="submit" 
                      className="bg-primary text-white hover:bg-blue-700"
                      data-testid="button-create-list"
                    >
                      Create List
                    </Button>
                  </div>
                </form>
                
                <Alert className="bg-blue-50 border-blue-200">
                  <AlertCircle className="h-4 w-4 text-blue-600" />
                  <AlertDescription className="text-slate-700">
                    <p className="font-medium mb-1">Guest Mode Active</p>
                    <p>Your lists are stored locally. Sign in to save them permanently and access from any device.</p>
                  </AlertDescription>
                </Alert>
              </CardContent>
            </Card>
          </div>

          {guestList && (
            <Card className="max-w-4xl mx-auto">
              <CardHeader className="border-b border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex-1">
                    <h2 className="text-2xl font-semibold text-slate-800">{guestList.title}</h2>
                    <p className="text-slate-500 mt-1">
                      {guestList.items.length} items • {guestList.items.filter(item => item.completed).length} completed
                    </p>
                  </div>
                  <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                    <Clock className="h-3 w-3 mr-1" />
                    Guest Mode
                  </Badge>
                </div>
              </CardHeader>
              
              <div className="p-6 border-b border-slate-200 bg-slate-50">
                <form onSubmit={handleAddItemToGuest} className="flex gap-4" data-testid="form-add-guest-item">
                  <div className="flex-1">
                    <Input
                      type="text"
                      placeholder="Add an item to your list..."
                      value={newItemName}
                      onChange={(e) => setNewItemName(e.target.value)}
                      data-testid="input-guest-item-name"
                    />
                  </div>
                  <div className="w-32">
                    <Input
                      type="text"
                      placeholder="Quantity"
                      value={newItemQuantity}
                      onChange={(e) => setNewItemQuantity(e.target.value)}
                      data-testid="input-guest-item-quantity"
                    />
                  </div>
                  <Button 
                    type="submit" 
                    disabled={!newItemName.trim()}
                    data-testid="button-add-guest-item"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </form>
              </div>
              
              <CardContent className="p-6">
                {guestList.items.length === 0 ? (
                  <div className="text-center py-12" data-testid="empty-guest-items">
                    <ClipboardList className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500 mb-2">Your list is empty</p>
                    <p className="text-sm text-slate-400">Add items above to start building your shopping list</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {guestList.items
                      .filter(item => !item.completed)
                      .map((item) => (
                        <ShoppingListItem
                          key={item.id}
                          item={item}
                          onUpdate={handleUpdateGuestItem}
                          onDelete={handleDeleteGuestItem}
                        />
                      ))
                    }
                    
                    {guestList.items.filter(item => item.completed).length > 0 && (
                      <div className="mt-8">
                        <h4 className="text-sm font-medium text-slate-500 mb-3 flex items-center">
                          <ClipboardList className="h-4 w-4 mr-2" />
                          Completed ({guestList.items.filter(item => item.completed).length})
                        </h4>
                        <div className="space-y-3">
                          {guestList.items
                            .filter(item => item.completed)
                            .map((item) => (
                              <ShoppingListItem
                                key={item.id}
                                item={item}
                                onUpdate={handleUpdateGuestItem}
                                onDelete={handleDeleteGuestItem}
                              />
                            ))
                          }
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    );
  }

  // Authenticated Mode
  return (
    <div className="min-h-screen bg-slate-50">
      <Header />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Sidebar */}
          <div className="lg:w-1/3 xl:w-1/4">
            <Card className="sticky top-24">
              <CardHeader>
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-semibold text-slate-800">My Lists</h3>
                  <form onSubmit={handleCreateList}>
                    <Button 
                      type="submit"
                      size="sm"
                      disabled={createListMutation.isPending}
                      data-testid="button-new-list"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </form>
                </div>
                
                <div className="space-y-4">
                  <div className="flex gap-2">
                    <Select value={sortBy} onValueChange={(value: 'name' | 'date') => setSortBy(value)}>
                      <SelectTrigger className="flex-1" data-testid="select-sort">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="name">Sort by Name</SelectItem>
                        <SelectItem value="date">Sort by Date</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <Input
                    type="text"
                    placeholder="New list title..."
                    value={newListTitle}
                    onChange={(e) => setNewListTitle(e.target.value)}
                    disabled={createListMutation.isPending}
                    data-testid="input-new-list-title"
                  />
                </div>
              </CardHeader>
              
              <CardContent>
                {isLoading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => (
                      <Skeleton key={i} className="h-20 w-full" />
                    ))}
                  </div>
                ) : lists && lists.length > 0 ? (
                  <div className="space-y-2" data-testid="lists-container">
                    {lists.map((list) => (
                      <div
                        key={list.id}
                        className={`p-4 border border-slate-200 rounded-lg cursor-pointer transition-colors ${
                          selectedListId === list.id 
                            ? 'border-primary bg-blue-50' 
                            : 'hover:border-primary'
                        }`}
                        onClick={() => setSelectedListId(list.id)}
                        data-testid={`list-item-${list.id}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1">
                            <h4 className="font-medium text-slate-800">{list.title}</h4>
                            <p className="text-sm text-slate-500 mt-1">
                              {list.itemCount} items
                              {list.completedCount > 0 && ` • ${list.completedCount} completed`}
                            </p>
                            <p className="text-xs text-slate-400 mt-1">
                              Updated {formatTimeAgo(list.updatedAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8" data-testid="empty-lists">
                    <ShoppingBasket className="h-12 w-12 text-slate-300 mx-auto mb-4" />
                    <p className="text-slate-500 mb-4">No lists yet</p>
                    <p className="text-sm text-slate-400 mb-4">Create your first shopping list to get started</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          
          {/* Main Content */}
          <div className="lg:w-2/3 xl:w-3/4">
            {selectedListId ? (
              <ShoppingList 
                listId={selectedListId} 
                onDelete={() => setSelectedListId(null)}
              />
            ) : (
              <Card>
                <CardContent className="p-12">
                  <div className="text-center">
                    <ClipboardList className="h-16 w-16 text-slate-300 mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-slate-800 mb-2">Select a List</h3>
                    <p className="text-slate-500 mb-6">
                      Choose a list from the sidebar to start shopping, or create a new one.
                    </p>
                    <form onSubmit={handleCreateList} className="max-w-md mx-auto">
                      <div className="flex gap-2">
                        <Input
                          type="text"
                          placeholder="Enter list title..."
                          value={newListTitle}
                          onChange={(e) => setNewListTitle(e.target.value)}
                          disabled={createListMutation.isPending}
                          data-testid="input-quick-create-title"
                        />
                        <Button 
                          type="submit"
                          disabled={!newListTitle.trim() || createListMutation.isPending}
                          data-testid="button-quick-create"
                        >
                          Create
                        </Button>
                      </div>
                    </form>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
