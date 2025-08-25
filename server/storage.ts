import { 
  users, 
  shoppingLists, 
  listItems,
  type User, 
  type InsertUser,
  type ShoppingList,
  type InsertShoppingList,
  type ListItem,
  type InsertListItem,
  type ShoppingListWithItems,
  type ShoppingListSummary
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, asc, count } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { pool } from "./db";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  deleteUser(id: string): Promise<void>;
  
  createShoppingList(userId: string, list: InsertShoppingList): Promise<ShoppingList>;
  getShoppingLists(userId: string, sortBy?: 'name' | 'date'): Promise<ShoppingListSummary[]>;
  getShoppingList(id: string, userId: string): Promise<ShoppingListWithItems | undefined>;
  updateShoppingList(id: string, userId: string, updates: Partial<InsertShoppingList>): Promise<ShoppingList | undefined>;
  deleteShoppingList(id: string, userId: string): Promise<void>;
  
  addListItem(listId: string, userId: string, item: InsertListItem): Promise<ListItem>;
  updateListItem(id: string, listId: string, userId: string, updates: Partial<InsertListItem & { completed: boolean }>): Promise<ListItem | undefined>;
  deleteListItem(id: string, listId: string, userId: string): Promise<void>;
  
  sessionStore: session.SessionStore;
}

export class DatabaseStorage implements IStorage {
  sessionStore: session.SessionStore;

  constructor() {
    this.sessionStore = new PostgresSessionStore({ 
      pool, 
      createTableIfMissing: true 
    });
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async deleteUser(id: string): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  async createShoppingList(userId: string, list: InsertShoppingList): Promise<ShoppingList> {
    const [shoppingList] = await db
      .insert(shoppingLists)
      .values({ ...list, userId })
      .returning();
    return shoppingList;
  }

  async getShoppingLists(userId: string, sortBy: 'name' | 'date' = 'date'): Promise<ShoppingListSummary[]> {
    const orderBy = sortBy === 'name' ? asc(shoppingLists.title) : desc(shoppingLists.updatedAt);
    
    const lists = await db
      .select({
        id: shoppingLists.id,
        title: shoppingLists.title,
        userId: shoppingLists.userId,
        createdAt: shoppingLists.createdAt,
        updatedAt: shoppingLists.updatedAt,
        itemCount: count(listItems.id),
        completedCount: count(listItems.id).filterWhere(eq(listItems.completed, true)),
      })
      .from(shoppingLists)
      .leftJoin(listItems, eq(shoppingLists.id, listItems.listId))
      .where(eq(shoppingLists.userId, userId))
      .groupBy(shoppingLists.id)
      .orderBy(orderBy);

    return lists.map(list => ({
      ...list,
      itemCount: Number(list.itemCount),
      completedCount: Number(list.completedCount),
    }));
  }

  async getShoppingList(id: string, userId: string): Promise<ShoppingListWithItems | undefined> {
    const [list] = await db
      .select()
      .from(shoppingLists)
      .where(eq(shoppingLists.id, id) && eq(shoppingLists.userId, userId));

    if (!list) return undefined;

    const items = await db
      .select()
      .from(listItems)
      .where(eq(listItems.listId, id))
      .orderBy(asc(listItems.createdAt));

    return { ...list, items };
  }

  async updateShoppingList(id: string, userId: string, updates: Partial<InsertShoppingList>): Promise<ShoppingList | undefined> {
    const [updatedList] = await db
      .update(shoppingLists)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(shoppingLists.id, id) && eq(shoppingLists.userId, userId))
      .returning();
    
    return updatedList || undefined;
  }

  async deleteShoppingList(id: string, userId: string): Promise<void> {
    await db
      .delete(shoppingLists)
      .where(eq(shoppingLists.id, id) && eq(shoppingLists.userId, userId));
  }

  async addListItem(listId: string, userId: string, item: InsertListItem): Promise<ListItem> {
    // Verify the list belongs to the user
    const [list] = await db
      .select()
      .from(shoppingLists)
      .where(eq(shoppingLists.id, listId) && eq(shoppingLists.userId, userId));
    
    if (!list) {
      throw new Error("List not found or access denied");
    }

    const [listItem] = await db
      .insert(listItems)
      .values({ ...item, listId })
      .returning();

    // Update the list's updatedAt timestamp
    await db
      .update(shoppingLists)
      .set({ updatedAt: new Date() })
      .where(eq(shoppingLists.id, listId));

    return listItem;
  }

  async updateListItem(id: string, listId: string, userId: string, updates: Partial<InsertListItem & { completed: boolean }>): Promise<ListItem | undefined> {
    // Verify the list belongs to the user
    const [list] = await db
      .select()
      .from(shoppingLists)
      .where(eq(shoppingLists.id, listId) && eq(shoppingLists.userId, userId));
    
    if (!list) {
      throw new Error("List not found or access denied");
    }

    const [updatedItem] = await db
      .update(listItems)
      .set(updates)
      .where(eq(listItems.id, id) && eq(listItems.listId, listId))
      .returning();

    if (updatedItem) {
      // Update the list's updatedAt timestamp
      await db
        .update(shoppingLists)
        .set({ updatedAt: new Date() })
        .where(eq(shoppingLists.id, listId));
    }

    return updatedItem || undefined;
  }

  async deleteListItem(id: string, listId: string, userId: string): Promise<void> {
    // Verify the list belongs to the user
    const [list] = await db
      .select()
      .from(shoppingLists)
      .where(eq(shoppingLists.id, listId) && eq(shoppingLists.userId, userId));
    
    if (!list) {
      throw new Error("List not found or access denied");
    }

    await db
      .delete(listItems)
      .where(eq(listItems.id, id) && eq(listItems.listId, listId));

    // Update the list's updatedAt timestamp
    await db
      .update(shoppingLists)
      .set({ updatedAt: new Date() })
      .where(eq(shoppingLists.id, listId));
  }
}

export const storage = new DatabaseStorage();
