import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { createServer } from "http";
import { Server } from "socket.io";
import fs from "fs";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.join(__dirname, "data.json");

// Load initial data
let appData = {
  users: [],
  matches: [],
  appConfig: {
    isMaintenanceMode: false,
    maintenanceMessage: "Site is currently under maintenance. Please check back later.",
    referralBonus: 5,
    minWithdraw: 100,
    featureMaintenance: {
      spin: false,
      topup: false,
      withdraw: false,
      shop: false,
      support: false,
      results: false,
      leaderboard: false,
      notifications: false,
      report: false,
      achievements: false,
    }
  },
  missions: [],
  topupPackages: [],
  topupRequests: [],
  withdrawRequests: [],
  notifications: [],
  messages: [],
  banners: [],
  matchResults: [],
  userReports: [],
  payments: [],
  shopItems: [],
  matchTemplates: [],
  transactionLogs: [],
  promoCodes: [],
  matchComments: [],
};

if (fs.existsSync(DATA_FILE)) {
  try {
    const data = fs.readFileSync(DATA_FILE, "utf-8");
    appData = JSON.parse(data);
  } catch (e) {
    console.error("Error loading data.json", e);
  }
}

function saveData() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(appData, null, 2));
  } catch (e) {
    console.error("Error saving data.json", e);
  }
}

async function startServer() {
  const app = express();
  const httpServer = createServer(app);
  const io = new Server(httpServer, {
    cors: {
      origin: "*",
    },
  });

  const PORT = 3000;

  app.use(express.json());

  // Admin Login API
  app.post("/api/admin/login", (req, res) => {
    const { username, password } = req.body;
    const adminUser = process.env.ADMIN_USERNAME || "adminriad";
    const adminPass = process.env.ADMIN_PASSWORD || "riad123";

    if (username === adminUser && password === adminPass) {
      res.json({ success: true, role: 'admin' });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  });

  // Socket.io for real-time updates
  io.on("connection", (socket) => {
    console.log("A user connected:", socket.id);

    // Send initial data to the client
    socket.emit("init_data", appData);

    // Handle data updates from clients
    socket.on("update_data", (newData) => {
      appData = { ...appData, ...newData };
      saveData();
      // Broadcast the updated data to all other clients
      socket.broadcast.emit("data_updated", appData);
    });

    socket.on("disconnect", () => {
      console.log("User disconnected:", socket.id);
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
