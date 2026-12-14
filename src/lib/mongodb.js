import dns from "node:dns";
import mongoose from "mongoose";

// Configure public DNS for reliable MongoDB Atlas SRV lookup on Windows only
if (process.platform === "win32" && dns && typeof dns.setServers === "function") {
  try {
    dns.setServers(["8.8.8.8", "8.8.4.4"]);
  } catch (e) {
    // fallback to system resolver
  }
}

const cached = globalThis._mongooseCache || (globalThis._mongooseCache = { conn: null, promise: null });

export async function connect() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(process.env.MONGODB_URI, {
        tls: true,
        serverSelectionTimeoutMS: 8000,
        maxPoolSize: 10,
        minPoolSize: 0,
      })
      .then((m) => {
        cached.conn = m;
        return m;
      })
      .catch((error) => {
        cached.promise = null;
        cached.conn = null;
        throw error;
      });
  }

  try {
    return await cached.promise;
  } catch (error) {
    console.error("MongoDB connection error:", error);
    throw error;
  }
}
