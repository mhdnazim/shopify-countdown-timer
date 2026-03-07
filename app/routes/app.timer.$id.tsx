
import {
    Page,
    Layout,
    Card,
    FormLayout,
    TextField,
    Select,
    Checkbox,
    BlockStack,
    Text,
    PageActions,
} from "@shopify/polaris";
import { authenticate } from "../shopify.server";
import { type LoaderFunctionArgs, type ActionFunctionArgs, redirect, useLoaderData, useSubmit, useNavigate, useNavigation } from "react-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { connectToMongoDB } from "../db.mongoose.server";
import Timer from "../models/Timer.server";

export async function loader({ request, params }: LoaderFunctionArgs) {
    const { session } = await authenticate.admin(request);
    const shop = session.shop;

    if (params.id === "new") {
        return {
            timer: {
                startDate: new Date().toISOString(),
                endDate: new Date(Date.now() + 86400000).toISOString(), // +1 day
                promotionDescription: "",
                displayOptions: {
                    textColor: "#000000",
                    backgroundColor: "#ffffff",
                    fontSize: "16px",
                    position: "top",
                },
                urgencySettings: {
                    enabled: false,
                    type: "pulse",
                    triggerTimeMinutes: 5,
                },
            },
            isNew: true,
        };
    }

    await connectToMongoDB();
    const timer = await Timer.findOne({ _id: params.id, shop }).lean();

    if (!timer) {
        throw new Response("Not Found", { status: 404 });
    }

    return {
        timer: {
            ...timer,
            _id: timer._id.toString(),
            startDate: timer.startDate.toISOString(),
            endDate: timer.endDate.toISOString(),
        },
        isNew: false,
    };
}

const timerSchema = z.object({
    startDate: z.string().min(1, "Start date is required"),
    endDate: z.string().min(1, "End date is required"),
    promotionDescription: z.string().min(1, "Promotion description is required").max(100, "Promotion description cannot exceed 100 characters"),
    textColor: z.string().min(1, "Text color is required"),
    backgroundColor: z.string().min(1, "Background color is required"),
    fontSize: z.string().min(1, "Font size is required"),
    position: z.string(),
    urgencyEnabled: z.boolean(),
    urgencyType: z.string(),
    triggerTimeMinutes: z.string().min(1, "Trigger time is required"),
});

type TimerFormValues = z.infer<typeof timerSchema>;

export async function action({ request, params }: ActionFunctionArgs) {
    const { session } = await authenticate.admin(request);
    const shop = session.shop;

    await connectToMongoDB();

    const formData = await request.formData();
    const actionType = formData.get("actionType");

    if (actionType === "delete" && params.id !== "new") {
        await Timer.findOneAndDelete({ _id: params.id, shop });
        return redirect("/app");
    }

    const data = {
        shop,
        startDate: new Date(formData.get("startDate") as string),
        endDate: new Date(formData.get("endDate") as string),
        promotionDescription: formData.get("promotionDescription") as string,
        displayOptions: {
            textColor: formData.get("textColor") as string,
            backgroundColor: formData.get("backgroundColor") as string,
            fontSize: formData.get("fontSize") as string,
            position: formData.get("position") as string,
        },
        urgencySettings: {
            enabled: formData.get("urgencyEnabled") === "true",
            type: formData.get("urgencyType") as string,
            triggerTimeMinutes: parseInt(formData.get("triggerTimeMinutes") as string, 10),
        },
    };

    if (params.id === "new") {
        await Timer.create(data);
    } else {
        await Timer.findOneAndUpdate({ _id: params.id, shop }, data);
    }

    return redirect("/app");
}

export default function TimerForm() {
    const { timer, isNew } = useLoaderData<typeof loader>();
    const submit = useSubmit();
    const navigate = useNavigate();
    const navigation = useNavigation();
    const isSaving = navigation.state === "submitting";

    const {
        control,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<TimerFormValues>({
        resolver: zodResolver(timerSchema),
        defaultValues: {
            startDate: timer.startDate.slice(0, 16),
            endDate: timer.endDate.slice(0, 16),
            promotionDescription: timer.promotionDescription,
            textColor: timer.displayOptions.textColor,
            backgroundColor: timer.displayOptions.backgroundColor,
            fontSize: timer.displayOptions.fontSize,
            position: timer.displayOptions.position,
            urgencyEnabled: timer.urgencySettings.enabled,
            urgencyType: timer.urgencySettings.type,
            triggerTimeMinutes: timer.urgencySettings.triggerTimeMinutes.toString(),
        },
    });

    const isUrgencyEnabled = watch("urgencyEnabled");

    const onSubmit = (values: TimerFormValues) => {
        const data = new FormData();
        data.append("actionType", "save");
        Object.entries(values).forEach(([key, value]) => {
            data.append(key, value.toString());
        });
        submit(data, { method: "post" });
    };

    const handleDelete = () => {
        const data = new FormData();
        data.append("actionType", "delete");
        submit(data, { method: "post" });
    };

    return (
        <Page
            backAction={{ content: "Timers", onAction: () => navigate("/app") }}
            title={isNew ? "Create Countdown Timer" : "Edit Countdown Timer"}
        >
            <Layout>
                <Layout.Section>
                    <BlockStack gap="500">
                        <Card>
                            <BlockStack gap="400">
                                <Text variant="headingMd" as="h2">
                                    Timer Details
                                </Text>
                                <FormLayout>
                                    <Controller
                                        name="promotionDescription"
                                        control={control}
                                        render={({ field }) => (
                                            <TextField
                                                {...field}
                                                label="Promotion Description"
                                                autoComplete="off"
                                                helpText="e.g. 'Flash Sale ends in:'"
                                                error={errors.promotionDescription?.message}
                                            />
                                        )}
                                    />
                                    <FormLayout.Group>
                                        <Controller
                                            name="startDate"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="Start Date"
                                                    type="datetime-local"
                                                    autoComplete="off"
                                                    error={errors.startDate?.message}
                                                />
                                            )}
                                        />
                                        <Controller
                                            name="endDate"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="End Date"
                                                    type="datetime-local"
                                                    autoComplete="off"
                                                    error={errors.endDate?.message}
                                                />
                                            )}
                                        />
                                    </FormLayout.Group>
                                </FormLayout>
                            </BlockStack>
                        </Card>

                        <Card>
                            <BlockStack gap="400">
                                <Text variant="headingMd" as="h2">
                                    Display Options
                                </Text>
                                <FormLayout>
                                    <Controller
                                        name="position"
                                        control={control}
                                        render={({ field }) => (
                                            <Select
                                                {...field}
                                                label="Position"
                                                options={[
                                                    { label: "Top of Product Page", value: "top" },
                                                    { label: "Bottom of Product Page", value: "bottom" },
                                                ]}
                                            />
                                        )}
                                    />
                                    <FormLayout.Group>
                                        <Controller
                                            name="textColor"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="Text Color (Hex)"
                                                    autoComplete="off"
                                                    error={errors.textColor?.message}
                                                />
                                            )}
                                        />
                                        <Controller
                                            name="backgroundColor"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="Background Color (Hex)"
                                                    autoComplete="off"
                                                    error={errors.backgroundColor?.message}
                                                />
                                            )}
                                        />
                                        <Controller
                                            name="fontSize"
                                            control={control}
                                            render={({ field }) => (
                                                <TextField
                                                    {...field}
                                                    label="Font Size"
                                                    autoComplete="off"
                                                    error={errors.fontSize?.message}
                                                />
                                            )}
                                        />
                                    </FormLayout.Group>
                                </FormLayout>
                            </BlockStack>
                        </Card>

                        <Card>
                            <BlockStack gap="400">
                                <Text variant="headingMd" as="h2">
                                    Urgency Settings
                                </Text>
                                <FormLayout>
                                    <Controller
                                        name="urgencyEnabled"
                                        control={control}
                                        render={({ field }) => (
                                            <Checkbox
                                                label="Enable visual urgency indicators"
                                                checked={field.value}
                                                onChange={field.onChange}
                                            />
                                        )}
                                    />
                                    {isUrgencyEnabled && (
                                        <FormLayout.Group>
                                            <Controller
                                                name="urgencyType"
                                                control={control}
                                                render={({ field }) => (
                                                    <Select
                                                        {...field}
                                                        label="Indicator Type"
                                                        options={[
                                                            { label: "Pulse Animation", value: "pulse" },
                                                            { label: "Notification Banner", value: "banner" },
                                                        ]}
                                                    />
                                                )}
                                            />
                                            <Controller
                                                name="triggerTimeMinutes"
                                                control={control}
                                                render={({ field }) => (
                                                    <TextField
                                                        {...field}
                                                        label="Trigger Time (Minutes before expiry)"
                                                        type="number"
                                                        autoComplete="off"
                                                        error={errors.triggerTimeMinutes?.message}
                                                    />
                                                )}
                                            />
                                        </FormLayout.Group>
                                    )}
                                </FormLayout>
                            </BlockStack>
                        </Card>

                        <PageActions
                            primaryAction={{
                                content: "Save",
                                onAction: handleSubmit(onSubmit),
                                loading: isSaving,
                            }}
                            secondaryActions={
                                !isNew
                                    ? [
                                        {
                                            content: "Delete",
                                            destructive: true,
                                            onAction: handleDelete,
                                            loading: isSaving,
                                        },
                                    ]
                                    : []
                            }
                        />
                    </BlockStack>
                </Layout.Section>
            </Layout>
        </Page>
    );
}
