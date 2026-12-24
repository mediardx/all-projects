import readWorkbook, { type CellValue, type Sheet as ExcelSheet, type SheetData } from 'read-excel-file/universal-single-thread'
import { categories, edits, officialId } from '../src/data/collections'
import { importLimits, type ImportIssue, type WorkbookPreview } from '../src/data/importContract'
import type { Product, Variant } from '../src/data/catalog'
import columns from './catalog-fields.json' with { type: 'json' }

type Sheet = keyof typeof columns
type Row = { number: number; values: Map<string, CellValue | null> }
export type ImportedProduct = Product & { sku: string; published: boolean }

const canonical = (value: unknown) => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toUpperCase() : ''
const parts = (value: string) => value.split(/[|\n]+/).map((part) => part.trim()).filter(Boolean)

function readRows(sheet: Sheet, data: SheetData | undefined, issues: ImportIssue[], limit: number) {
  if (!data) {
    issues.push({ sheet, message: 'Add the ' + sheet + ' sheet from the template.' })
    return []
  }
  const anchor = sheet === 'Products' ? 'PRODUCT SKU' : 'VARIANT SKU'
  const headerIndex = data.slice(0, 12).findIndex((row) => row.some((cell) => canonical(cell) === anchor))
  if (headerIndex < 0) {
    issues.push({ sheet, message: 'The column headers are missing. Keep the header row from the template.' })
    return []
  }
  const indexes = new Map<string, number>()
  const allowed = new Set(columns[sheet].map(([label]) => label))
  for (const [index, cell] of data[headerIndex].entries()) {
    if (cell == null || cell === '') continue
    const label = canonical(cell)
    if (index === 0 && label === 'X') continue
    if (!allowed.has(label) || indexes.has(label)) {
      issues.push({ sheet, row: headerIndex + 1, field: String(cell).slice(0, 80), message: 'Use each template column header once.' })
    } else indexes.set(label, index)
  }
  for (const [label, required] of columns[sheet]) {
    if (required && !indexes.has(String(label))) issues.push({ sheet, row: headerIndex + 1, field: String(label), message: 'Required column is missing.' })
  }
  const rows: Row[] = []
  for (const [index, row] of data.entries()) {
    if (index <= headerIndex || row.every((value) => value == null || value === '')) continue
    const values = new Map([...indexes].map(([label, column]) => [label, row[column] ?? null]))
    rows.push({ number: index + 1, values })
    if (rows.length > limit) {
      issues.push({ sheet, message: 'Split this workbook into batches with up to ' + limit + ' rows on this sheet.' })
      return []
    }
  }
  return rows
}

function fields(sheet: Sheet, row: Row, issues: ImportIssue[]) {
  const issue = (field: string, message: string) => issues.push({ sheet, row: row.number, field, message })
  const value = (field: string) => row.values.get(field)
  function text(field: string, max = 240, required = false) {
    const raw = value(field)
    const result = typeof raw === 'string' ? raw.trim() : ''
    if ((!result && required) || (raw != null && typeof raw !== 'string')) issue(field, 'Enter text in this cell.')
    else if (result.length > max) issue(field, 'Use ' + max + ' characters or fewer.')
    return result.slice(0, max)
  }
  function sku(field: string) {
    const result = text(field, 64, true).toUpperCase()
    if (result && !/^[A-Z0-9][A-Z0-9_.-]{0,63}$/.test(result)) issue(field, 'Use letters, digits, periods, underscores or hyphens.')
    return result
  }
  function number(field: string, { required = false, min = 0, max = 10_000_000, decimals = 0 } = {}) {
    const raw = value(field)
    if ((raw == null || raw === '') && !required) return undefined
    const multiplier = 10 ** decimals
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= min && raw <= max
      && Math.abs(raw * multiplier - Math.round(raw * multiplier)) < 1e-6) return raw
    issue(field, decimals ? 'Enter an Excel number of at least ' + min + ' with up to two decimal places.'
      : 'Enter a whole number from ' + min + ' to ' + max + '.')
    return undefined
  }
  function webUrl(field: string, input: string, _kind: 'image' | 'listing') {
    if (!input) return ''
    if (/^\/images\/[a-z0-9][a-z0-9_-]*\.(?:webp|avif|png|jpe?g|gif)$/i.test(input) ||
        /^\/products\/[a-f0-9]{24}\.webp$/i.test(input)) return input
    let parsed: URL | undefined
    try { parsed = new URL(input) } catch { /* reported below */ }
    if (input.length <= 2048 && parsed?.protocol === 'https:' && !parsed.username && !parsed.password &&
        !/(^|\.)sleepino\.in$/i.test(parsed.hostname)) return parsed.href
    issue(field, 'Use a local image path or a direct HTTPS image URL outside the retired website.')
    return ''
  }

  return { issue, text, sku, number, webUrl }
}

const specFields = [
  ['PATTERN', 'Pattern'], ['COUNTRY OF ORIGIN', 'Country of origin'], ['PACKAGE CONTENTS', 'Package contents'],
] as const

function readProduct(row: Row, issues: ImportIssue[]): ImportedProduct | undefined {
  const { issue, text, sku, number, webUrl } = fields('Products', row, issues)
  const productSku = sku('PRODUCT SKU')
  const title = text('PRODUCT NAME', 180, true)
  const categoryValue = canonical(text('CATEGORY', 70, true))
  const category = categories.find((item) => [canonical(item.id), canonical(item.name)].includes(categoryValue))
  if (!category) issue('CATEGORY', 'Use a category from the workbook guide.')
  const collections = new Set<string>()
  for (const input of parts(text('SUBCATEGORIES', 700))) {
    const key = canonical(input)
    const sub = category?.sub.find(([id, name]) => [canonical(id), canonical(name)].includes(key))
    const edit = edits.find(({ id }) => id !== 'satin-edit' && canonical(id) === key)
    const path = sub?.[2] ?? edit?.official
    const id = sub?.[0] === 'comforters-100' ? sub[0] : path && officialId(path)
    if (id) collections.add(id)
    else issue('SUBCATEGORIES', 'Unknown subcategory for this category: ' + input + '.')
  }

  const material = text('FABRIC', 80, true)
  const normalizedMaterial = ['Cotton', 'Satin', 'Microfiber', 'Velvet'].find((fabric) => canonical(fabric) === canonical(material)) ?? material
  const composition = text('FABRIC COMPOSITION', 200, true)
  const imageValues = parts(text('IMAGES', importLimits.images * 2049, true))
  if (imageValues.length > importLimits.images) issue('IMAGES', 'Use up to ' + importLimits.images + ' image URLs per product.')
  const images = [...new Set(imageValues.map((image) => webUrl('IMAGES', image, 'image')).filter(Boolean))]
  if (!images.length && imageValues.length === 0) issue('IMAGES', 'Add at least one image link.')
  const published = canonical(text('PUBLISH', 12))
  if (published && published !== 'YES' && published !== 'NO') issue('PUBLISH', 'Enter YES to publish or NO to save a draft.')
  const facts = new Map<string, string>()
  for (const [field, label] of specFields) {
    const value = text(field, 500)
    if (value) facts.set(label, value)
  }
  const threadCount = number('THREAD COUNT', { min: 1, max: 50_000 })
  const gsm = number('GSM', { min: 1, max: 20_000 })
  if (threadCount !== undefined) facts.set('Thread count', String(threadCount))
  if (gsm !== undefined) facts.set('GSM', String(gsm))
  for (const detail of parts(text('ADDITIONAL DETAILS', 1600))) {
    const divider = detail.indexOf(':')
    const label = detail.slice(0, divider).trim()
    const value = detail.slice(divider + 1).trim()
    if (divider < 1 || !/^[\p{L}\p{N}][\p{L}\p{N} /()-]{0,59}$/u.test(label) || !value) {
      issue('ADDITIONAL DETAILS', 'Use label and value pairs, such as Weave: Percale.')
    } else if (['brand', 'material', 'fabric composition', 'selected size or set', 'sku'].includes(label.toLowerCase())
      || [...facts.keys()].some((key) => key.toLowerCase() === label.toLowerCase())) {
      issue('ADDITIONAL DETAILS', 'Use the dedicated field or a unique label for ' + label + '.')
    } else facts.set(label, value)
  }

  const product = {
    id: 'excel-' + productSku, sku: productSku, title, collections: [...collections],
    color: text('COLOUR', 80), material: normalizedMaterial, composition, images,
    brand: text('BRAND', 100) || 'Sleepino', description: text('DESCRIPTION', 3500), care: text('CARE INSTRUCTIONS', 1500),
    delivery: text('DELIVERY NOTES', 1000), returns: text('RETURN NOTES', 1000),
    facts: Object.fromEntries(facts), url: '',
    published: published === 'YES', variants: [], available: false, price: 0, compareAt: 0,
  }
  if (!category || !productSku) return
  return { ...product, category: category.id }
}

function readVariant(row: Row, issues: ImportIssue[], products: Map<string, ImportedProduct>, seen: Set<string>) {
  const { issue, text, sku, number, webUrl } = fields('Variants', row, issues)
  const productSku = sku('PRODUCT SKU')
  const variantSku = sku('VARIANT SKU')
  const size = text('SIZE', 125, true)
  const stock = number('STOCK', { required: true, max: 1_000_000 })
  const price = number('PRICE INR', { required: true, min: 0.01, decimals: 2 })
  const compareAt = number('MRP INR', { min: 0.01, decimals: 2 })
  if (compareAt !== undefined && price !== undefined && compareAt < price) issue('MRP INR', 'MRP must be at least the selling price.')
  const image = webUrl('IMAGE', text('IMAGE', 2048), 'image')
  const color = text('COLOUR', 80)
  const product = products.get(productSku)
  if (!product) {
    if (productSku) issue('PRODUCT SKU', 'Match a product SKU on the Products sheet.')
    return
  }
  const id = product.id + ':' + variantSku
  if (variantSku && seen.has(id)) {
    issue('VARIANT SKU', 'This SKU is already used for another variant of this product in the workbook.')
    return
  }
  if (variantSku) seen.add(id)
  if (!variantSku || !size || price === undefined || stock === undefined) return
  const variant: Variant = {
    id, sku: variantSku, size, color: color || product.color,
    available: stock > 0, stock, price, compareAt: compareAt ?? price, url: '',
    ...(image ? { image } : {}),
  }
  product.variants.push(variant)
}

export async function parseCatalogWorkbook(file: Buffer) {
  const issues: ImportIssue[] = []
  let sheets: ExcelSheet[]
  try {
    sheets = await readWorkbook(file)
  } catch {
    return { issues: [{ message: 'Excel could not read this workbook. Save it as .xlsx and try again.' }] as ImportIssue[], products: [] }
  }
  const productRows = readRows('Products', sheets.find((sheet) => canonical(sheet.sheet) === 'PRODUCTS')?.data, issues, importLimits.products)
  const variantRows = readRows('Variants', sheets.find((sheet) => canonical(sheet.sheet) === 'VARIANTS')?.data, issues, importLimits.variants)
  const products = new Map<string, ImportedProduct>()
  const rowNumbers = new Map<string, number>()
  for (const row of productRows) {
    const product = readProduct(row, issues)
    if (!product) continue
    if (products.has(product.sku)) issues.push({ sheet: 'Products', row: row.number, field: 'PRODUCT SKU', message: 'This product SKU appears more than once.' })
    else {
      products.set(product.sku, product)
      rowNumbers.set(product.sku, row.number)
    }
  }
  if (!productRows.length && !issues.length) issues.push({ sheet: 'Products', message: 'Add at least one product.' })
  const seenVariants = new Set<string>()
  for (const row of variantRows) readVariant(row, issues, products, seenVariants)
  for (const product of products.values()) {
    const byPrice = [...product.variants].sort((first, second) => first.price - second.price)
    const first = byPrice.find((item) => item.available) ?? byPrice[0]
    if (!first) {
      issues.push({ sheet: 'Products', row: rowNumbers.get(product.sku), field: 'PRODUCT SKU', message: 'Add at least one valid variant for this SKU.' })
      continue
    }
    product.available = first.available
    product.price = first.price
    product.compareAt = first.compareAt
  }
  return { issues, products: [...products.values()] }
}

export function previewWorkbook(products: ImportedProduct[]): WorkbookPreview {
  return {
    products: products.slice(0, 50).map((item) => ({ sku: item.sku, name: item.title, variantCount: item.variants.length, published: item.published })),
    productCount: products.length,
    variantCount: products.reduce((total, item) => total + item.variants.length, 0),
    publishedCount: products.filter((item) => item.published).length,
  }
}
