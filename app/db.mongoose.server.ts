import mongoose from "mongoose";

let mongooseConnection: typeof mongoose | null = null;

export async function connectToMongoDB() {
    if (mongooseConnection) {
        return mongooseConnection;
    }

    const MONGODB_URI = process.env.MONGODB_URI;

    if (!MONGODB_URI) {
        throw new Error(
            "Please define the MONGODB_URI environment variable inside .env"
        );
    }

    try {
        mongooseConnection = await mongoose.connect(MONGODB_URI);
        console.log("Connected to MongoDB successfully");
        return mongooseConnection;
    } catch (error) {
        console.error("Error connecting to MongoDB", error);
        throw error;
    }
}
