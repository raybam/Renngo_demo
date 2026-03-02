import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("renngo.db");

// Initialize DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT,
    role TEXT,
    wallet_balance REAL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    customer_id TEXT,
    rider_id TEXT,
    pickup_address TEXT,
    dropoff_address TEXT,
    status TEXT,
    price REAL,
    otp TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS bids (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    rider_id TEXT,
    amount REAL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS config (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  INSERT OR IGNORE INTO config (key, value) VALUES ('commission_rate', '0.1');
`);

// Seed users if empty
const userCount = db.prepare("SELECT count(*) as count FROM users").get() as { count: number };
if (userCount.count === 0) {
  const insertUser = db.prepare("INSERT INTO users (id, name, email, role, wallet_balance) VALUES (?, ?, ?, ?, ?)");
  insertUser.run("c1", "Alice Customer", "alice@example.com", "customer", 0);
  insertUser.run("r1", "Bob Rider", "bob@example.com", "rider", 1000);
  insertUser.run("r2", "Charlie Rider", "charlie@example.com", "rider", 500);
  insertUser.run("a1", "Admin User", "admin@example.com", "admin", 0);
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer);
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT * FROM users").all();
    res.json(users);
  });

  app.get("/api/orders", (req, res) => {
    const orders = db.prepare("SELECT * FROM orders ORDER BY created_at DESC").all();
    res.json(orders);
  });

  app.post("/api/orders", (req, res) => {
    const { id, customer_id, pickup_address, dropoff_address, price } = req.body;
    const otp = Math.floor(1000 + Math.random() * 9000).toString();
    db.prepare("INSERT INTO orders (id, customer_id, pickup_address, dropoff_address, status, price, otp) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(id, customer_id, pickup_address, dropoff_address, 'pending', price, otp);
    
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
    io.emit("order:created", order);
    res.json(order);
  });

  app.post("/api/bids", (req, res) => {
    const { id, order_id, rider_id, amount } = req.body;
    db.prepare("INSERT INTO bids (id, order_id, rider_id, amount) VALUES (?, ?, ?, ?)")
      .run(id, order_id, rider_id, amount);
    
    const bid = db.prepare("SELECT b.*, u.name as rider_name FROM bids b JOIN users u ON b.rider_id = u.id WHERE b.id = ?").get(id);
    io.emit("bid:created", bid);
    res.json(bid);
  });

  app.get("/api/orders/:id/bids", (req, res) => {
    const bids = db.prepare("SELECT b.*, u.name as rider_name FROM bids b JOIN users u ON b.rider_id = u.id WHERE b.order_id = ?").all(req.params.id);
    res.json(bids);
  });

  app.post("/api/orders/:id/accept", (req, res) => {
    const { rider_id, price } = req.body;
    db.prepare("UPDATE orders SET rider_id = ?, price = ?, status = 'in-transit' WHERE id = ?")
      .run(rider_id, price, req.params.id);
    
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
    io.emit("order:updated", order);
    res.json(order);
  });

  app.post("/api/orders/:id/complete", (req, res) => {
    const { otp } = req.body;
    const order = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id) as any;
    
    if (order.otp !== otp) {
      return res.status(400).json({ error: "Invalid OTP" });
    }

    db.prepare("UPDATE orders SET status = 'delivered' WHERE id = ?").run(req.params.id);
    
    // Deduct commission from rider wallet
    const commissionRate = parseFloat((db.prepare("SELECT value FROM config WHERE key = 'commission_rate'").get() as any).value);
    const commission = order.price * commissionRate;
    db.prepare("UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?").run(commission, order.rider_id);

    const updatedOrder = db.prepare("SELECT * FROM orders WHERE id = ?").get(req.params.id);
    io.emit("order:updated", updatedOrder);
    res.json(updatedOrder);
  });

  app.get("/api/config", (req, res) => {
    const config = db.prepare("SELECT * FROM config").all();
    res.json(config);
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

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
