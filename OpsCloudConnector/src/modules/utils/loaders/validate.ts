import { LoaderOptions } from "@medusajs/framework/types"
import { MedusaError } from "@medusajs/framework/utils"
import type { Options } from "../types"

export default async function validateModuleOptions({
    options,
    moduleName,
}: LoaderOptions<Options> & { moduleName: string }) {
    // Validate baseUrl and apiKey for all modules
    if (!options?.baseUrl || !options?.apiKey) {
        throw new MedusaError(
            MedusaError.Types.INVALID_DATA,
            `${moduleName} requires baseUrl and apiKey.`
        )
    }

    // Module-specific validations
    switch (moduleName) {
        case "erp-core":
            if (!options?.provider) {
                throw new MedusaError(
                    MedusaError.Types.INVALID_DATA,
                    "ERP Core requires a provider option ('erpnext' or 'opscloud')."
                )
            }
            break
        case "erpnext-adapter":
        case "opscloud-adapter":
            // No additional validations for adapters (yet)
            break
        default:
            throw new MedusaError(
                MedusaError.Types.INVALID_DATA,
                `Unknown module: ${moduleName}`
            )
    }

    // Add product/order-specific validations here if needed
}