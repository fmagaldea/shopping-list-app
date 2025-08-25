import type { Express } from "express";
import { createServer, type Server } from "http";
import { setupAuth } from "./auth";
import { storage } from "./storage";
import { insertShoppingListSchema, insertListItemSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup authentication routes
  setupAuth(app);

  // Shopping Lists Routes
  app.get("/api/lists", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const sortBy = req.query.sortBy as 'name' | 'date' || 'date';
      const lists = await storage.getShoppingLists(req.user!.id, sortBy);
      res.json(lists);
    } catch (error) {
      console.error("Error fetching lists:", error);
      res.status(500).json({ error: "Failed to fetch lists" });
    }
  });

  app.post("/api/lists", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const validatedData = insertShoppingListSchema.parse(req.body);
      const list = await storage.createShoppingList(req.user!.id, validatedData);
      res.status(201).json(list);
    } catch (error) {
      console.error("Error creating list:", error);
      res.status(400).json({ error: "Failed to create list" });
    }
  });

  app.get("/api/lists/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const list = await storage.getShoppingList(req.params.id, req.user!.id);
      if (!list) {
        return res.status(404).json({ error: "List not found" });
      }
      res.json(list);
    } catch (error) {
      console.error("Error fetching list:", error);
      res.status(500).json({ error: "Failed to fetch list" });
    }
  });

  app.patch("/api/lists/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const updates = insertShoppingListSchema.partial().parse(req.body);
      const list = await storage.updateShoppingList(req.params.id, req.user!.id, updates);
      if (!list) {
        return res.status(404).json({ error: "List not found" });
      }
      res.json(list);
    } catch (error) {
      console.error("Error updating list:", error);
      res.status(400).json({ error: "Failed to update list" });
    }
  });

  app.delete("/api/lists/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      await storage.deleteShoppingList(req.params.id, req.user!.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting list:", error);
      res.status(500).json({ error: "Failed to delete list" });
    }
  });

  // List Items Routes
  app.post("/api/lists/:listId/items", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const validatedData = insertListItemSchema.parse(req.body);
      const item = await storage.addListItem(req.params.listId, req.user!.id, validatedData);
      res.status(201).json(item);
    } catch (error) {
      console.error("Error adding item:", error);
      res.status(400).json({ error: "Failed to add item" });
    }
  });

  app.patch("/api/lists/:listId/items/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      const updates = insertListItemSchema.extend({ completed: insertListItemSchema.shape.name.optional() }).partial().parse(req.body);
      const item = await storage.updateListItem(req.params.id, req.params.listId, req.user!.id, updates);
      if (!item) {
        return res.status(404).json({ error: "Item not found" });
      }
      res.json(item);
    } catch (error) {
      console.error("Error updating item:", error);
      res.status(400).json({ error: "Failed to update item" });
    }
  });

  app.delete("/api/lists/:listId/items/:id", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      await storage.deleteListItem(req.params.id, req.params.listId, req.user!.id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting item:", error);
      res.status(500).json({ error: "Failed to delete item" });
    }
  });

  // Account deletion route
  app.delete("/api/user", async (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ error: "Authentication required" });
    }

    try {
      await storage.deleteUser(req.user!.id);
      req.logout((err) => {
        if (err) {
          console.error("Error during logout:", err);
        }
        res.status(204).send();
      });
    } catch (error) {
      console.error("Error deleting account:", error);
      res.status(500).json({ error: "Failed to delete account" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
