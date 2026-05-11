// ─── Shared type helpers ──────────────────────────────────────────────────────

export const toNumber = (v: bigint | number | null | undefined): number =>
  typeof v === 'bigint' ? Number(v) : (v ?? 0)

export const stripHtml = (s: string | null | undefined): string =>
  (s ?? '').replace(/<[^>]*>/g, '').trim()

// ─── Domain types ─────────────────────────────────────────────────────────────

export type RawModule = {
  id: bigint
  course: bigint
  section_id: bigint
  instance: bigint
  visible: number
  modtype: string
}

export type ImgRow = {
  contextid: bigint
  filepath: string
  filename: string
  courseid: bigint
}

export type ModuleInstanceData = {
  name: string
  intro: string
}
