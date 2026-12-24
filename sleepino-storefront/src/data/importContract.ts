export const workbookType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
export const workbookMaxBytes = 2 * 1024 * 1024
export const importLimits = { products: 500, variants: 2500, images: 8 }

export interface ImportIssue {
  sheet?: 'Products' | 'Variants'
  row?: number
  field?: string
  message: string
}

export interface ImportProductPreview {
  sku: string
  name: string
  variantCount: number
  published: boolean
}

export interface WorkbookPreview {
  products: ImportProductPreview[]
  productCount: number
  variantCount: number
  publishedCount: number
}

export interface WorkbookResult {
  inserted: number
  updated: number
  publishedCount: number
  draftCount: number
}
