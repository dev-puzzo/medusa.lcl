import {
    createStep,
    createWorkflow,
    StepResponse,
    transform,
    WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import {
    createProductsWorkflow,
    updateProductsWorkflow,
    useQueryGraphStep,
} from "@medusajs/medusa/core-flows"

type Input = { offset?: number; limit?: number }
type ProductInput = { product_id: string }

const getProductsFromErpStep = createStep(
    "get-products-from-erp",
    async (input: Input, { container }) => {
        const core = container.resolve("erp-core") as any
        const opts = core.options_ as { provider: "erpnext" | "opscloud" }

        const adapter =
            opts.provider === "opscloud"
                ? container.resolve("opscloud-adapter")
                : container.resolve("erpnext-adapter")

        const products = await (adapter as any).listProducts(input)
        return new StepResponse({ products })
    }
)

export const syncProductsFromErpWorkflow = createWorkflow(
    "sync-products-from-erp",
    (input: Input) => {
        const { products } = getProductsFromErpStep(input)

        // Match by external_id to avoid duplicates
        const existingIds = transform({ products }, ({ products }) =>
            products.map((p: any) => String(p.id ?? p.name))
        )
        const { data: existingProducts } = useQueryGraphStep({
            entity: "product",
            fields: ["id", "external_id", "metadata"],
            filters: { external_id: { in: existingIds } },
        })

        const normalized = transform({ products }, ({ products }) => {
            const core = (globalThis as any).__medusa_container__.resolve("erp-core") as any
            return core.normalizeProducts(products)
        })

        // Filter for updates (existing external_id)
        const toUpdate = transform(
            { normalized, existingProducts },
            ({ normalized, existingProducts }) =>
                normalized
                    .filter((norm: any) =>
                        existingProducts.some((ex: any) => ex.external_id === norm.external_id)
                    )
                    .map((norm: any) => ({
                        id: existingProducts.find((ex: any) => ex.external_id === norm.external_id).id,
                        ...norm,
                    }))
        )

        // Filter for creates (no external_id match)
        const toCreate = transform({ normalized, toUpdate }, ({ normalized, toUpdate }) =>
            normalized.filter((norm: any) => !toUpdate.some((upd: any) => upd.external_id === norm.external_id))
        )

        if (toCreate.length) createProductsWorkflow.runAsStep({ input: { products: toCreate } })
        if (toUpdate.length) updateProductsWorkflow.runAsStep({ input: { products: toUpdate } })

        return new WorkflowResponse({ created: toCreate.length, updated: toUpdate.length })
    }
)

const syncProductToErpStep = createStep(
    "sync-product-to-erp",
    async ({ product_id }: ProductInput, { container }) => {
        const { data: [product] } = useQueryGraphStep({
            entity: "product",
            fields: ["*", "variants.*", "metadata.*"],
            filters: { id: product_id },
            options: { throwIfKeyNotFound: true },
        })

        const core = container.resolve("erp-core") as any
        const opts = core.options_ as { provider: "erpnext" | "opscloud" }
        const adapter =
            opts.provider === "opscloud"
                ? container.resolve("opscloud-adapter")
                : container.resolve("erpnext-adapter")

        // Check for race condition
        if (product.external_id) {
            const erpProduct = await (adapter as any).getProductById(product.external_id)
            if (core.resolveProductConflict(product, erpProduct) === "erp") {
                return new StepResponse({ skipped: true }, null) // ERP data newer; skip
            }
        }

        const payload = core.toErpProductPayload(product)
        const result = product.external_id
            ? await (adapter as any).updateProduct(product.external_id, payload)
            : await (adapter as any).createProduct(payload)

        return new StepResponse({ skipped: false, result }, product.external_id || result)
    },

    async (externalId, { container }) => {
        if (!externalId) return
        // Optional rollback: delete created product in ERP
        const core = container.resolve("erp-core") as any
        const opts = core.options_ as { provider: "erpnext" | "opscloud" }
        const adapter =
            opts.provider === "opscloud"
                ? container.resolve("opscloud-adapter")
                : container.resolve("erpnext-adapter")
        // TODO: Implement deleteProduct if supported
    }
)


export const syncProductsToErpWorkflow = createWorkflow(
    "sync-products-to-erp",
    (input: ProductInput) => {
        const result = syncProductToErpStep(input)
        return new WorkflowResponse(result)
    }
)