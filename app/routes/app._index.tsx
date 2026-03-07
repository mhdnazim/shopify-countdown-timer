import {
  Page,
  Layout,
  Card,
  Button,
  DataTable,
  EmptyState,
  Text,
  Badge,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { type LoaderFunctionArgs, useLoaderData, useNavigate } from "react-router";
import { connectToMongoDB } from "../db.mongoose.server";
import Timer from "../models/Timer.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const { session } = await authenticate.admin(request);
  const shop = session.shop;

  await connectToMongoDB();
  const timers = await Timer.find({ shop }).sort({ createdAt: -1 });

  return {
    timers: timers.map((t) => ({
      id: t._id.toString(),
      startDate: t.startDate,
      endDate: t.endDate,
      promotionDescription: t.promotionDescription,
      status:
        new Date() > new Date(t.endDate)
          ? "Expired"
          : new Date() < new Date(t.startDate)
            ? "Scheduled"
            : "Active",
    })),
  };
}

export default function Index() {
  const { timers } = useLoaderData<typeof loader>();
  const navigate = useNavigate();

  const handleCreateTimer = () => {
    navigate("/app/timer/new");
  };

  const rows = timers.map((timer) => {
    let statusTone: "critical" | "success" | "info" | undefined = undefined;
    if (timer.status === "Active") statusTone = "success";
    if (timer.status === "Expired") statusTone = "critical";
    if (timer.status === "Scheduled") statusTone = "info";

    return [
      <Text key={`desc-${timer.id}`} variant="bodyMd" fontWeight="bold" as="span">
        {timer.promotionDescription}
      </Text>,
      new Date(timer.startDate).toLocaleString(),
      new Date(timer.endDate).toLocaleString(),
      <Badge key={`status-${timer.id}`} tone={statusTone}>{timer.status}</Badge>,
      <Button key={`btn-${timer.id}`} variant="plain" onClick={() => navigate(`/app/timer/${timer.id}`)}>
        Edit
      </Button>,
    ];
  });

  return (
    <Page
      title="Countdown Timers"
      primaryAction={{
        content: "Create timer",
        onAction: handleCreateTimer,
      }}
    >
      <Layout>
        <Layout.Section>
          {timers.length === 0 ? (
            <Card padding="0">
              <EmptyState
                heading="Manage your countdown timers"
                action={{ content: "Create your first timer", onAction: handleCreateTimer }}
                image="https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
              >
                <p>Create urgency and boost sales with a countdown timer widget on your product pages.</p>
              </EmptyState>
            </Card>
          ) : (
            <Card padding="0">
              <DataTable
                columnContentTypes={["text", "text", "text", "text", "numeric"]}
                headings={[
                  "Promotion",
                  "Start Date",
                  "End Date",
                  "Status",
                  "Actions",
                ]}
                rows={rows}
              />
            </Card>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}
