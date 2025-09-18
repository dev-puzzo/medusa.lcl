export interface Options {
    provider: "erpnext" | "opscloud";
    baseUrl: string;
    apiKey: string;
    apiSecret?: string;
    // add any shared options
}

// Define ERPNext specific types
export interface ErpNextSalesOrder {
    name: string;  // ERPNext SO ID
    customer: string;
    items: Array<{
        item_code: string;
        qty: number;
        rate: number;
    }>;
    // Add other ERPNext required fields
}

export interface OrderSyncResult {
    medusa_order_id: string;
    erpnext_so_id: string;
    sync_status: 'success' | 'failed';
    sync_timestamp: Date;
}