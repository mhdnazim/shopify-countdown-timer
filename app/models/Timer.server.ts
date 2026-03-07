import mongoose, { Schema, Document } from "mongoose";

export interface ITimer extends Document {
    shop: string;
    startDate: Date;
    endDate: Date;
    promotionDescription: string;
    displayOptions: {
        textColor: string;
        backgroundColor: string;
        fontSize: string;
        position: string; // e.g., 'top', 'bottom', 'custom'
    };
    urgencySettings: {
        enabled: boolean;
        type: string; // e.g., 'pulse', 'banner'
        triggerTimeMinutes: number; // e.g., within the last 5 minutes
    };
    createdAt: Date;
    updatedAt: Date;
}

const TimerSchema: Schema = new Schema(
    {
        shop: { type: String, required: true, index: true },
        startDate: { type: Date, required: true },
        endDate: { type: Date, required: true },
        promotionDescription: { type: String, required: true },
        displayOptions: {
            textColor: { type: String, default: "#000000" },
            backgroundColor: { type: String, default: "#ffffff" },
            fontSize: { type: String, default: "16px" },
            position: { type: String, default: "top" },
        },
        urgencySettings: {
            enabled: { type: Boolean, default: false },
            type: { type: String, default: "pulse" },
            triggerTimeMinutes: { type: Number, default: 5 },
        },
    },
    { timestamps: true }
);

// To prevent Mongoose from compiling the model multiple times in development
const Timer = (mongoose.models.Timer as mongoose.Model<ITimer>) || mongoose.model<ITimer>("Timer", TimerSchema);

export default Timer;
