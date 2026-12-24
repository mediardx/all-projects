import { useState, type FormEvent } from 'react'
import { CheckCircle2, Download, FileSpreadsheet } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Breadcrumb, PageHeading, PageTitle } from '../components/ui'
import { invalidateCatalog } from '../data/catalog'
import { workbookMaxBytes, workbookType, type ImportIssue, type WorkbookPreview, type WorkbookResult } from '../data/importContract'
import './catalog-upload.css'

type ImportProblem = { message: string; issues?: ImportIssue[]; issueCount?: number }

export default function CatalogUpload() {
  const [workbook, setWorkbook] = useState<File>()
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<ImportProblem>()
  const [preview, setPreview] = useState<WorkbookPreview>()
  const [result, setResult] = useState<WorkbookResult>()

  function selectWorkbook(file?: File) {
    setProblem(undefined)
    setPreview(undefined)
    setResult(undefined)
    setWorkbook(file)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !workbook || !key.trim()) return
    setProblem(undefined)
    setResult(undefined)

    if (!/\.xlsx$/i.test(workbook.name) || workbook.size === 0 || workbook.size > workbookMaxBytes) {
      setProblem({ message: 'Choose a non-empty Excel .xlsx file up to 2 MB.' })
      return
    }

    const commit = Boolean(preview)
    setBusy(true)
    try {
      const response = await fetch(import.meta.env.BASE_URL + 'api/admin/catalog/' + (commit ? 'import' : 'validate'), {
        method: 'POST',
        headers: { 'Content-Type': workbookType, Authorization: 'Bearer ' + key.trim() },
        body: workbook,
      })
      if (!response.headers.get('content-type')?.includes('application/json')) {
        setProblem({ message: 'The catalog upload server is unavailable. Verify that the Sleepino backend is running.' })
        return
      }
      if (!response.ok) {
        const error = await response.json() as ImportProblem
        if (response.status === 422) setPreview(undefined)
        setProblem(error)
      } else if (commit) {
        setResult(await response.json() as WorkbookResult)
        setPreview(undefined)
        invalidateCatalog()
      } else {
        setPreview(await response.json() as WorkbookPreview)
      }
    } catch {
      setProblem({ message: 'The upload server could not be reached. Try again in a moment.' })
    } finally {
      setBusy(false)
    }
  }

  return <div className="shell route-shell catalog-upload">
    <PageTitle title="Catalog upload" />
    <Breadcrumb items={[{ label: 'Catalog upload' }]} />
    <PageHeading title="Upload products">Add and update Sleepino products with an Excel workbook.</PageHeading>
    <div className="upload-layout">
      <aside className="template-panel" aria-labelledby="template-title">
        <FileSpreadsheet aria-hidden="true" size={26} />
        <h2 id="template-title">Excel template</h2>
        <p>Enter product details on <strong>Products</strong> and sizes, colours, prices and stock on <strong>Variants</strong>. Match the product SKU on both sheets.</p>
        <a className="button button-outline" href={import.meta.env.BASE_URL + 'sleepino-product-upload.xlsx'} download>
          <Download aria-hidden="true" size={17} /> Download sample workbook
        </a>
      </aside>

      <form className="upload-form" onSubmit={submit} aria-busy={busy}>
        <fieldset disabled={busy}>
          <legend>{preview ? 'Confirm the import' : 'Choose a workbook'}</legend>
          <label htmlFor="catalog-key">Catalog upload key</label>
          <input id="catalog-key" name="catalog-key" type="password" autoComplete="off" required maxLength={256}
            value={key} onChange={(event) => setKey(event.target.value)} />
          <label htmlFor="catalog-workbook">Excel workbook</label>
          <input id="catalog-workbook" type="file" required accept={'.xlsx,' + workbookType} aria-describedby="catalog-file-hint"
            onChange={(event) => selectWorkbook(event.target.files?.[0])} />
          <p id="catalog-file-hint">Maximum file size 2 MB. Set PUBLISH to YES to show a product in the shop.</p>
          <button className="button button-primary" type="submit" disabled={!workbook || !key.trim()}>
            {busy ? (preview ? 'Importing…' : 'Checking workbook…') : preview ? 'Import products' : 'Check workbook'}
          </button>
        </fieldset>
      </form>
    </div>

    {problem && <section className="upload-feedback upload-problem" role="alert">
      <h2>{problem.message}</h2>
      {!!problem.issues?.length && <ul>
        {problem.issues.map((issue, index) => <li key={index}>
          <strong>{[issue.sheet && (issue.sheet + (issue.row ? ' row ' + issue.row : '')), issue.field].filter(Boolean).join(' · ')}</strong>
          {issue.sheet || issue.field ? ' — ' : ''}{issue.message}
        </li>)}
      </ul>}
      {problem.issueCount && problem.issueCount > (problem.issues?.length ?? 0) ? <p>Showing the first {problem.issues?.length} of {problem.issueCount} issues.</p> : null}
    </section>}

    {preview && <section className="upload-feedback" aria-labelledby="preview-title">
      <h2 id="preview-title">Ready to import</h2>
      <p role="status">{preview.productCount} products, {preview.variantCount} variants, {preview.publishedCount} set to publish.</p>
      <p>Existing product SKUs are updated with the details and complete variant list in this workbook.</p>
      <div className="upload-table-wrap">
        <table>
          <thead><tr><th scope="col">Product SKU</th><th scope="col">Product name</th><th scope="col">Variants</th><th scope="col">Visibility</th></tr></thead>
          <tbody>{preview.products.map((product) => <tr key={product.sku}><td>{product.sku}</td><td>{product.name}</td><td>{product.variantCount}</td><td>{product.published ? 'Published' : 'Draft'}</td></tr>)}</tbody>
        </table>
      </div>
      {preview.productCount > preview.products.length && <p>Showing the first {preview.products.length} products.</p>}
    </section>}

    {result && <section className="upload-feedback upload-success" role="status">
      <h2><CheckCircle2 aria-hidden="true" size={23} /> Import complete</h2>
      <p>{result.inserted} inserted, {result.updated} updated, {result.publishedCount} published, {result.draftCount} saved as drafts.</p>
      <Link className="text-link" to="/shop?sort=new">View the catalog</Link>
    </section>}
  </div>
}
