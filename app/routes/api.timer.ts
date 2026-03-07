import { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { connectToMongoDB } from "../db.mongoose.server";
import Timer from "../models/Timer.server";

export async function loader({ request }: LoaderFunctionArgs) {
    const { session } = await authenticate.admin(request);
    const shop = session.shop;

    await connectToMongoDB();

    const timers = await Timer.find({ shop }).sort({ createdAt: -1 });

    return Response.json({ timers });
}

export async function action({ request }: ActionFunctionArgs) {
    const { session } = await authenticate.admin(request);
    const shop = session.shop;

    await connectToMongoDB();

    const method = request.method;

    try {
        if (method === "POST") {
            const data = await request.json();
            const newTimer = new Timer({ ...data, shop });
            const savedTimer = await newTimer.save();
            return Response.json({ success: true, timer: savedTimer });
        }

        if (method === "PUT") {
            const data = await request.json();
            const { _id, ...updateData } = data;
            const updatedTimer = await Timer.findOneAndUpdate(
                { _id, shop },
                updateData,
                { new: true }
            );
            return Response.json({ success: true, timer: updatedTimer });
        }

        if (method === "DELETE") {
            const { _id } = await request.json();
            await Timer.findOneAndDelete({ _id, shop });
            return Response.json({ success: true });
        }

        return new Response("Method Not Allowed", { status: 405 });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return new Response(message, { status: 500 });
    }
}
