import mongoose from "mongoose";
import dns from "dns";
import { MongoMemoryServer } from 'mongodb-memory-server';

// Fix Node.js DNS resolution issues with MongoDB Atlas SRV lookup on Windows
try {
    if (dns.setDefaultResultOrder) {
        dns.setDefaultResultOrder("ipv4first");
    }
    // Commented out to prevent querySrv issues in local network environments
    // dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (error) {
    console.warn("Could not set custom DNS servers:", error.message);
}

let mongod = null;

export const connectDB = async () => {
    try {
        const uri = process.env.MONGODB_URI || "mongodb+srv://solosungjinwoo763_db_user:DnTUNhrhXgcxTX4e@cluster0.nkm49di.mongodb.net/Expense?retryWrites=true&w=majority";
        
        mongoose.connection.on("connected", () => {
            console.log("Mongoose connected to DB");
        });

        mongoose.connection.on("error", (err) => {
            console.error("Mongoose connection error:", err.message);
        });

        mongoose.connection.on("disconnected", () => {
            console.log("Mongoose disconnected from DB");
        });

        console.log("Attempting to connect to remote MongoDB Atlas...");
        const conn = await mongoose.connect(uri, {
            serverSelectionTimeoutMS: 4000, // Fast fail for Atlas if blocked
        });
        console.log(`DB CONNECTED (Remote): ${conn.connection.host}`);
    } catch (error) {
        console.warn("Could not connect to remote MongoDB Atlas:", error.message);
        console.log("Starting in-memory MongoDB fallback...");
        try {
            mongod = await MongoMemoryServer.create();
            const memoryUri = mongod.getUri();
            console.log(`In-memory MongoDB started at: ${memoryUri}`);
            const conn = await mongoose.connect(memoryUri);
            console.log(`DB CONNECTED (In-Memory Fallback): ${conn.connection.host}`);
        } catch (memError) {
            console.error("Failed to start in-memory MongoDB fallback:", memError.message);
            // Critical error if both fail
            throw memError;
        }
    }
};

// Graceful shutdown helper
export const closeDB = async () => {
    try {
        await mongoose.disconnect();
        if (mongod) {
            await mongod.stop();
        }
    } catch (error) {
        console.error("Error during DB close:", error);
    }
};
