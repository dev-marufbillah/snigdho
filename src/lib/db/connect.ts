import "server-only";
import mongoose from "mongoose";
import { env } from "@/lib/env";

/**
 * Mongoose connection helper with a global cache so that hot reloads and
 * serverless invocations reuse a single connection pool.
 */
interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var __mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.__mongooseCache ?? { conn: null, promise: null };
if (!global.__mongooseCache) global.__mongooseCache = cached;

export async function connectDB(): Promise<typeof mongoose> {
  /*
   * A warm lambda can hold a cached `conn` whose socket has already been dropped by Atlas
   * (idle timeout, network blip). Returning it blindly makes the next query throw
   * "Client must be connected before running operations", which surfaced as a bare
   * "Application error" page. Only reuse a connection that is actually open; otherwise pool
   * a fresh one.
   */
  if (cached.conn && mongoose.connection.readyState === 1) return cached.conn;
  if (cached.conn && mongoose.connection.readyState !== 1) {
    cached.conn = null;
    cached.promise = null;
  }

  if (!cached.promise) {
    mongoose.set("strictQuery", true);
    cached.promise = mongoose.connect(env.mongodbUri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch {
    cached.promise = null;
    /*
     * A cold Atlas tenant occasionally refuses the very first selection (server selection
     * timeout, a dropped SRV lookup). One immediate retry turns that from a shopper-facing
     * "Something went wrong" page into ~200 ms of extra latency. Real credential failures fail
     * the retry too and still surface normally.
     */
    cached.promise = mongoose.connect(env.mongodbUri, {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000,
    });
    try {
      cached.conn = await cached.promise;
    } catch (retryError) {
      cached.promise = null;
      throw retryError;
    }
  }
  if (mongoose.connection.readyState !== 1) {
    // Connected object without a live socket — start over on the next call.
    cached.conn = null;
    cached.promise = null;
  }
  return cached.conn ?? mongoose;
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
