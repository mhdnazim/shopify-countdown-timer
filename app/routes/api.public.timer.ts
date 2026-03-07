import { LoaderFunctionArgs } from "react-router";
import { connectToMongoDB } from "../db.mongoose.server";
import Timer from "../models/Timer.server";

export async function loader({ request }: LoaderFunctionArgs) {
    const url = new URL(request.url);
    const shop = url.searchParams.get("shop");

    if (!shop) {
        return new Response("Missing shop parameter", {
            status: 400,
            headers: corsHeaders(),
        });
    }

    try {
        await connectToMongoDB();

        // Find the currently active timer: startDate is in the past, endDate is in the future
        const now = new Date();
        const activeTimer = await Timer.findOne({
            shop,
            startDate: { $lte: now },
            endDate: { $gte: now },
        }).sort({ createdAt: -1 }); // Get the most recently created active timer if multiple match

        return Response.json(
            { timer: activeTimer },
            {
                headers: corsHeaders(),
            }
        );
    } catch (error) {
        const message = error instanceof Error ? error.message : "Unknown error";
        return new Response(message, {
            status: 500,
            headers: corsHeaders(),
        });
    }
}

export function action({ request }: LoaderFunctionArgs) {
    // Handle preflight requests
    if (request.method === "OPTIONS") {
        return new Response(null, {
            headers: corsHeaders(),
        });
    }
    return new Response("Method Not Allowed", { status: 405 });
}

function corsHeaders() {
    return {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
    };
}
