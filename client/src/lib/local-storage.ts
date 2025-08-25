import type { ShoppingListWithItems, ListItem } from "@shared/schema";

const GUEST_LIST_KEY = "shoplist_guest_list";

export interface GuestList {
  id: string;
  title: string;
  items: ListItem[];
  createdAt: string;
  updatedAt: string;
}

export function getGuestList(): GuestList | null {
  try {
    const stored = localStorage.getItem(GUEST_LIST_KEY);
    return stored ? JSON.parse(stored) : null;
  } catch {
    return null;
  }
}

export function saveGuestList(list: GuestList): void {
  try {
    localStorage.setItem(GUEST_LIST_KEY, JSON.stringify(list));
  } catch (error) {
    console.error("Failed to save guest list:", error);
  }
}

export function clearGuestList(): void {
  try {
    localStorage.removeItem(GUEST_LIST_KEY);
  } catch (error) {
    console.error("Failed to clear guest list:", error);
  }
}

export function createGuestList(title: string = "My Shopping List"): GuestList {
  const now = new Date().toISOString();
  return {
    id: `guest-${Date.now()}`,
    title,
    items: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function addItemToGuestList(list: GuestList, name: string, quantity: string = "1"): GuestList {
  const newItem: ListItem = {
    id: `item-${Date.now()}`,
    name,
    quantity,
    completed: false,
    listId: list.id,
    createdAt: new Date(),
  };

  const updatedList = {
    ...list,
    items: [...list.items, newItem],
    updatedAt: new Date().toISOString(),
  };

  saveGuestList(updatedList);
  return updatedList;
}

export function updateItemInGuestList(
  list: GuestList, 
  itemId: string, 
  updates: Partial<Pick<ListItem, 'name' | 'quantity' | 'completed'>>
): GuestList {
  const updatedList = {
    ...list,
    items: list.items.map(item => 
      item.id === itemId ? { ...item, ...updates } : item
    ),
    updatedAt: new Date().toISOString(),
  };

  saveGuestList(updatedList);
  return updatedList;
}

export function deleteItemFromGuestList(list: GuestList, itemId: string): GuestList {
  const updatedList = {
    ...list,
    items: list.items.filter(item => item.id !== itemId),
    updatedAt: new Date().toISOString(),
  };

  saveGuestList(updatedList);
  return updatedList;
}
