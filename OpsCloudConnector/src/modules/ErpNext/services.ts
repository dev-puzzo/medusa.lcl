import type { Options } from "../utils/types"

export default class ErpnextAdapterModuleService {
    protected options_: Options

    constructor({ }, options: Options) {
        this.options_ = options
        // TODO: init HTTP client (e.g., axios.create({ baseURL: options.baseUrl, headers: { Authorization: `Bearer ${options.apiKey}` } }))
    }

    async listProducts({ offset = 0, limit = 100 }: { offset?: number; limit?: number } = {}) {
        // TODO: GET /api/resource/Item?fields=["name","item_defaults","modified"]&limit_start={offset}&limit_page_length={limit}
        return [] // Raw ERPNext items with modified timestamp
    }

    async getProductById(externalId: string) {
        // TODO: GET /api/resource/Item/{externalId}?fields=["name","modified"]
        return { id: externalId, updated_at: new Date().toISOString() } // Mock
    }

    async createProduct(payload: any) {
        // TODO: POST /api/resource/Item
        return "erpnext-external-product-id"
    }

    async updateProduct(productId: string, payload: any) {
        // TODO: PUT /api/resource/Item/{productId}
        return "updated"
    }

    async createOrder(payload: any) {
        // TODO: POST /api/resource/Sales Order
        return "erpnext-external-order-id"
    }
}