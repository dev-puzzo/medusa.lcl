import {
    createStep,
    createWorkflow,
    StepResponse,
    WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { updateOrderWorkflow, useQueryGraphStep } from "@medusajs/medusa/core-flows"
import { OrderDTO } from "@medusajs/framework/types"

type StepInput = { order: OrderDTO }

export const syncOrderToErpStep = createStep(
    "sync-order-to-erp",
    async ({ order }: StepInput, { container }) => {
        const core = container.resolve("erp-core") as any
        const opts = core.options_ as { provider: "erpnext" | "opscloud" }
        const adapter =
            opts.provider === "opscloud"
                ? container.resolve("opscloud-adapter")
                : container.resolve("erpnext-adapter")

        const payload = core.toErpOrderPayload(order)
        const erpOrderId = await (adapter as any).createOrder(payload)
        return new StepResponse(erpOrderId, erpOrderId)
    },
    async (erpOrderId, { container }) => {
        if (!erpOrderId) return
        // Optional rollback: delete in ERP
    }
)

type WorkflowInput = { order_id: string }

export const syncOrderToErpWorkflow = createWorkflow(
    "sync-order-to-erp",
    ({ order_id }: WorkflowInput) => {
        const { data: orders } = useQueryGraphStep({
            entity: "order",
            fields: ["*", "shipping_address.*", "billing_address.*", "items.*"],
            filters: { id: order_id },
            options: { throwIfKeyNotFound: true },
        })

        const erpOrderId = syncOrderToErpStep({
            order: orders[0] as unknown as OrderDTO,
        })

        updateOrderWorkflow.runAsStep({
            input: {
                id: order_id,
                user_id: "",
                metadata: { external_id: erpOrderId },
            },
        })

        return new WorkflowResponse(erpOrderId)
    }
)