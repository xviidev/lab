import 'fake-indexeddb/auto'
import { afterEach, expect, it } from 'vitest'
import { db, defaultBanner, stageProject } from './projects'
import { patchWorkspace, readWorkspace, saveLibraryProduct } from './workspaces'
import { formaDataFromWorkspace } from './adapters/forma'
import { createPlannedPages, planFromSources } from '@evetry/forma/document-plan'
import type { CuratedProduct } from './types'
import { sparkCategoryName } from './product-presentation'

afterEach(async () => { await db.workspaces.clear(); await db.projects.clear() })

it('adds and edits local products in a Forma project without replacing edited document snapshots', async () => {
  const owner = stageProject({ id: crypto.randomUUID(), app: 'forma', name: 'Forma', data: defaultBanner, updatedAt: 1 })
  const other = stageProject({ ...owner, id: crypto.randomUUID() })
  const original: CuratedProduct = { id: 'p', name: 'Kemeja', brandName: 'Lokal', image: 'data:image/png;base64,AA==', slug: '', minPrice: 100, maxPrice: 150, rating: null, reviewsCount: 0, brandVerified: false, tags: [], marketplaces: [], status: 'PUBLISHED', createdAt: '2026-10-30' }
  const created = await saveLibraryProduct(owner.id, original)
  expect(created.products).toHaveLength(1)
  expect((await db.projects.get(owner.id))?.app).toBe('forma')
  const data = formaDataFromWorkspace(created)
  const pages = createPlannedPages(data, planFromSources(data, [{ type: 'product', id: 'p' }]))
  pages[0].title = 'Judul desain yang diedit'
  const studio = { version: 1 as const, selection: null, templateId: pages[0].templateId, activePageId: pages[0].id, pages }
  await patchWorkspace(owner.id, { studio, collections: [{ id: 'c', title: 'Look', products: [original] }] })
  const edited = { ...original, name: 'Kemeja Baru', sparkCategory: 'other' as const, categoryName: 'Kategori sumber', image: 'data:image/png;base64,AQ==', photos: [{ id: 'main', label: 'Utama', image: 'data:image/png;base64,AQ==' }], attributeJson: '{"material":"cotton"}' }
  const saved = await saveLibraryProduct(owner.id, edited)
  expect(saved.products[0]).toEqual(edited)
  expect(saved.collections[0].products[0]).toEqual(edited)
  expect(formaDataFromWorkspace(saved).products[0].name).toBe('Kemeja Baru')
  expect(formaDataFromWorkspace(saved).products[0].category?.name).toBe(sparkCategoryName(edited))
  expect(saved.studio).toEqual(studio)
  expect(saved.studio?.pages[0].image).toBe(original.image)
  expect((await readWorkspace(other.id)).products).toEqual([])
  await expect(saveLibraryProduct(owner.id, { ...edited, attributeJson: '[]' })).rejects.toThrow()
  expect((await readWorkspace(owner.id)).products[0]).toEqual(edited)
})
