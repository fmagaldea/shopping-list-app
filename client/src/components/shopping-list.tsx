import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Share, Trash2, CheckCircle, ClipboardList } from "lucide-react";
import { ShoppingListItem } from "./list-item";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { ShoppingListWithItems, ListItem } from "@shared/schema";

interface ShoppingListProps {
  listId: string;
  onDelete: (listId: string) => void;
}

export function ShoppingList({ listId, onDelete }: ShoppingListProps) {
  const [newItemName, setNewItemName] = useState("");
  const [newItemQuantity, setNewItemQuantity] = useState("");
  const [listTitle, setListTitle] = useState("");
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const { toast } = useToast();

  const { data: list, isLoading, error } = useQuery<ShoppingListWithItems>({
    queryKey: ["/api/lists", listId],
    enabled: !!listId,
  });

  const addItemMutation = useMutation({
    mutationFn: async (item: { name: string; quantity: string }) => {
      const res = await apiRequest("POST", `/api/lists/${listId}/items`, item);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      setNewItemName("");
      setNewItemQuantity("");
    },
    onError: (error) => {
      toast({
        title: "Error adding item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateItemMutation = useMutation({
    mutationFn: async ({ itemId, updates }: { itemId: string; updates: Partial<Pick<ListItem, 'name' | 'quantity' | 'completed'>> }) => {
      const res = await apiRequest("PATCH", `/api/lists/${listId}/items/${itemId}`, updates);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
    },
    onError: (error) => {
      toast({
        title: "Error updating item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteItemMutation = useMutation({
    mutationFn: async (itemId: string) => {
      await apiRequest("DELETE", `/api/lists/${listId}/items/${itemId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
    },
    onError: (error) => {
      toast({
        title: "Error deleting item",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateListMutation = useMutation({
    mutationFn: async (title: string) => {
      const res = await apiRequest("PATCH", `/api/lists/${listId}`, { title });
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists", listId] });
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      setIsEditingTitle(false);
    },
    onError: (error) => {
      toast({
        title: "Error updating list",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteListMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", `/api/lists/${listId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lists"] });
      onDelete(listId);
    },
    onError: (error) => {
      toast({
        title: "Error deleting list",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (newItemName.trim()) {
      addItemMutation.mutate({
        name: newItemName.trim(),
        quantity: newItemQuantity.trim() || "1",
      });
    }
  };

  const handleUpdateItem = (itemId: string, updates: Partial<Pick<ListItem, 'name' | 'quantity' | 'completed'>>) => {
    updateItemMutation.mutate({ itemId, updates });
  };

  const handleDeleteItem = (itemId: string) => {
    deleteItemMutation.mutate(itemId);
  };

  const handleTitleSubmit = () => {
    if (listTitle.trim() && listTitle !== list?.title) {
      updateListMutation.mutate(listTitle.trim());
    } else {
      setListTitle(list?.title || "");
      setIsEditingTitle(false);
    }
  };

  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleTitleSubmit();
    } else if (e.key === "Escape") {
      setListTitle(list?.title || "");
      setIsEditingTitle(false);
    }
  };

  const handleDeleteList = () => {
    if (window.confirm("Are you sure you want to delete this list? This action cannot be undone.")) {
      deleteListMutation.mutate();
    }
  };

  if (isLoading) {
    return (
      <Card className="w-full">
        <CardHeader className="border-b border-slate-200">
          <div className="flex items-center justify-between mb-4">
            <Skeleton className="h-8 w-48" />
            <div className="flex items-center space-x-2">
              <Skeleton className="h-8 w-8" />
              <Skeleton className="h-8 w-8" />
            </div>
          </div>
          <Skeleton className="h-2 w-full" />
        </CardHeader>
        <CardContent className="p-6">
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error || !list) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center py-12">
            <ClipboardList className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 mb-2">Failed to load list</p>
            <p className="text-sm text-slate-400">Please try again later</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Set title state when list loads
  if (listTitle === "" && list.title) {
    setListTitle(list.title);
  }

  const completedItems = list.items.filter(item => item.completed);
  const pendingItems = list.items.filter(item => !item.completed);
  const progress = list.items.length > 0 ? (completedItems.length / list.items.length) * 100 : 0;

  return (
    <Card className="w-full">
      <CardHeader className="border-b border-slate-200">
        <div className="flex items-center justify-between mb-4">
          <div className="flex-1">
            {isEditingTitle ? (
              <Input
                value={listTitle}
                onChange={(e) => setListTitle(e.target.value)}
                onBlur={handleTitleSubmit}
                onKeyDown={handleTitleKeyDown}
                className="text-2xl font-semibold border-none p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                disabled={updateListMutation.isPending}
                autoFocus
                data-testid="input-list-title"
              />
            ) : (
              <h2
                className="text-2xl font-semibold text-slate-800 cursor-pointer hover:bg-slate-50 px-2 py-1 rounded transition-colors"
                onClick={() => setIsEditingTitle(true)}
                data-testid="text-list-title"
              >
                {list.title}
              </h2>
            )}
            <p className="text-slate-500 mt-1 px-2" data-testid="text-list-stats">
              {list.items.length} items • {completedItems.length} completed
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Button variant="ghost" size="sm" data-testid="button-share-list">
              <Share className="h-4 w-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleDeleteList}
              disabled={deleteListMutation.isPending}
              className="text-destructive hover:text-destructive"
              data-testid="button-delete-list"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
        
        <Progress value={progress} className="w-full" data-testid="progress-list" />
      </CardHeader>
      
      <div className="p-6 border-b border-slate-200 bg-slate-50">
        <form onSubmit={handleAddItem} className="flex gap-4" data-testid="form-add-item">
          <div className="flex-1">
            <Input
              type="text"
              placeholder="Add an item to your list..."
              value={newItemName}
              onChange={(e) => setNewItemName(e.target.value)}
              disabled={addItemMutation.isPending}
              data-testid="input-new-item-name"
            />
          </div>
          <div className="w-32">
            <Input
              type="text"
              placeholder="Quantity"
              value={newItemQuantity}
              onChange={(e) => setNewItemQuantity(e.target.value)}
              disabled={addItemMutation.isPending}
              data-testid="input-new-item-quantity"
            />
          </div>
          <Button 
            type="submit" 
            disabled={!newItemName.trim() || addItemMutation.isPending}
            data-testid="button-add-item"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </form>
      </div>
      
      <CardContent className="p-6">
        {list.items.length === 0 ? (
          <div className="text-center py-12" data-testid="empty-items">
            <ClipboardList className="h-12 w-12 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500 mb-2">Your list is empty</p>
            <p className="text-sm text-slate-400">Add items above to start building your shopping list</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pendingItems.length > 0 && (
              <div className="space-y-3" data-testid="pending-items">
                {pendingItems.map((item) => (
                  <ShoppingListItem
                    key={item.id}
                    item={item}
                    onUpdate={handleUpdateItem}
                    onDelete={handleDeleteItem}
                    disabled={updateItemMutation.isPending || deleteItemMutation.isPending}
                  />
                ))}
              </div>
            )}
            
            {completedItems.length > 0 && (
              <div data-testid="completed-items">
                <h4 className="text-sm font-medium text-slate-500 mb-3 flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Completed ({completedItems.length})
                </h4>
                <div className="space-y-3">
                  {completedItems.map((item) => (
                    <ShoppingListItem
                      key={item.id}
                      item={item}
                      onUpdate={handleUpdateItem}
                      onDelete={handleDeleteItem}
                      disabled={updateItemMutation.isPending || deleteItemMutation.isPending}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
