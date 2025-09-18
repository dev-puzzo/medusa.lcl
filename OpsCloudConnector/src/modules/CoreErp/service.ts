import type { Options } from "../utils/types"

export default class ErpCoreModuleService {
    protected options_: Options

    constructor({ }, options: Options) {
        this.options_ = options
    }

    get provider() {
        return this.options_.provider
    }

    normalizeProducts(erpProducts: any[]) {
        return erpProducts.map((p) => ({
            title: p.title ?? p.name,
            external_id: String(p.id ?? p.name),
            variants: (p.variants ?? []).map((v: any) => ({
                title: v.title ?? v.name,
                metadata: { external_id: String(v.id ?? v.name) },
            })),
            // Store ERP timestamp for conflict resolution
            metadata: { erp_updated_at: p.updated_at ?? new Date().toISOString() },
        }))
    }

    toErpProductPayload(product: any) {
        return {
            name: product.title,
            id: product.external_id,
            variants: product.variants?.map((v: any) => ({
                name: v.title,
                id: v.metadata?.external_id,
            })) ?? [],
            updated_at: product.metadata?.updated_at ?? new Date().toISOString(),
        }
    }

    toErpOrderPayload(order: any) {
        return {
            id: order.id,
            items: order.items?.map((i: any) => ({
                sku: i.sku || i.variant_sku,
                quantity: i.quantity,
                price: i.unit_price,
            })) ?? [],
            total: order.total,
        }
    }

    

    // Resolve race condition: ERP data wins if newer
    resolveProductConflict(medusaProduct: any, erpProduct: any): "erp" | "medusa" {
        const medusaTime = new Date(medusaProduct.metadata?.updated_at ?? 0).getTime()
        const erpTime = new Date(erpProduct.updated_at ?? 0).getTime()
        return erpTime >= medusaTime ? "erp" : "medusa"
    }
}