import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import fs from "fs";

const db = new Database("products.db");

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS product_templates (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    expiryDate TEXT NOT NULL
  );
`);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.use("/api", (req, res, next) => {
    console.log(`[API] ${req.method} ${req.url}`);
    next();
  });

  app.get("/api/products", (req, res) => {
    try {
      const products = db.prepare("SELECT * FROM products ORDER BY expiryDate ASC").all();
      res.json(products);
    } catch (error) {
      console.error("Error fetching products:", error);
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  app.post("/api/products", (req, res) => {
    const { code, name, quantity, expiryDate } = req.body;
    if (!code || !name || quantity === undefined || !expiryDate) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    try {
      const info = db.prepare(
        "INSERT INTO products (code, name, quantity, expiryDate) VALUES (?, ?, ?, ?)"
      ).run(code, name, quantity, expiryDate);
      res.status(201).json({ id: info.lastInsertRowid, ...req.body });
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.status(400).json({ error: "Šifra proizvoda već postoji" });
      } else {
        console.error("Error creating product:", error);
        res.status(500).json({ error: "Failed to create product" });
      }
    }
  });

  app.put("/api/products/:id", (req, res) => {
    const { id } = req.params;
    const { code, name, quantity, expiryDate } = req.body;
    try {
      db.prepare(
        "UPDATE products SET code = ?, name = ?, quantity = ?, expiryDate = ? WHERE id = ?"
      ).run(code, name, quantity, expiryDate, id);
      res.json({ id, ...req.body });
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.status(400).json({ error: "Šifra proizvoda već postoji" });
      } else {
        console.error("Error updating product:", error);
        res.status(500).json({ error: "Failed to update product" });
      }
    }
  });

  app.delete("/api/products/:id", (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM products WHERE id = ?").run(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting product:", error);
      res.status(500).json({ error: "Failed to delete product" });
    }
  });

  // Product Templates API
  app.get("/api/templates", (req, res) => {
    try {
      const templates = db.prepare("SELECT * FROM product_templates ORDER BY name ASC").all();
      res.json(templates);
    } catch (error) {
      console.error("Error fetching templates:", error);
      res.status(500).json({ error: "Failed to fetch templates" });
    }
  });

  app.post("/api/templates", (req, res) => {
    const { code, name } = req.body;
    if (!code || !name) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    try {
      const info = db.prepare(
        "INSERT INTO product_templates (code, name) VALUES (?, ?)"
      ).run(code, name);
      res.status(201).json({ id: info.lastInsertRowid, ...req.body });
    } catch (error: any) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        res.status(400).json({ error: "Šifra proizvoda već postoji u katalogu" });
      } else {
        console.error("Error creating template:", error);
        res.status(500).json({ error: "Failed to create template" });
      }
    }
  });

  app.delete("/api/templates/:id", (req, res) => {
    const { id } = req.params;
    try {
      db.prepare("DELETE FROM product_templates WHERE id = ?").run(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting template:", error);
      res.status(500).json({ error: "Failed to delete template" });
    }
  });

  // API 404 Handler - prevent falling through to Vite for missing API routes
  app.all("/api/*", (req, res) => {
    res.status(404).json({ error: `API endpoint ${req.method} ${req.url} not found` });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
