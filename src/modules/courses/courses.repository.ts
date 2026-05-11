import { Prisma } from '../../../generated/prisma/index.js'
import prisma from '../../utils/prisma.ts'
import type { RawModule, ImgRow, ModuleInstanceData } from './courses.types.ts'

// ─── User & admin queries ─────────────────────────────────────────────────────

export async function findActiveUserById(id: number) {
  return prisma.mdl_user.findFirst({
    where: { id: BigInt(id), deleted: false },
  })
}

export async function getSiteAdminIds(): Promise<string[]> {
  const cfg = await prisma.mdl_config.findFirst({ where: { name: 'siteadmins' } })
  if (!cfg?.value) return []
  return cfg.value.split(',').map(s => s.trim())
}

// ─── Enrolment queries ────────────────────────────────────────────────────────

export async function findActiveEnrolmentsByUser(userId: number) {
  return prisma.mdl_user_enrolments.findMany({
    where: { userid: BigInt(userId), status: 0 },
  })
}

export async function findActiveEnrolsByIds(enrolIds: bigint[]) {
  return prisma.mdl_enrol.findMany({
    where: { id: { in: enrolIds }, status: 0 },
  })
}

// ─── Course queries ───────────────────────────────────────────────────────────

export async function findVisibleCoursesByIds(courseIds: bigint[]) {
  return prisma.mdl_course.findMany({
    where: { id: { in: courseIds }, visible: true, NOT: { id: BigInt(1) } },
    orderBy: { fullname: 'asc' },
  })
}

// ─── Category queries ─────────────────────────────────────────────────────────

export async function findCategoriesByIds(categoryIds: bigint[]) {
  return prisma.mdl_course_categories.findMany({
    where: { id: { in: categoryIds } },
    select: { id: true, name: true },
  })
}

// ─── Section queries ──────────────────────────────────────────────────────────

export async function findVisibleSectionsByCourses(courseIds: bigint[]) {
  return prisma.mdl_course_sections.findMany({
    where: { course: { in: courseIds }, visible: true },
    orderBy: [{ course: 'asc' }, { section: 'asc' }],
  })
}

// ─── Module queries ───────────────────────────────────────────────────────────

export async function findModulesByCourses(courseIds: bigint[]): Promise<RawModule[]> {
  return prisma.$queryRaw<RawModule[]>`
    SELECT cm.id, cm.course, cm.section AS section_id, cm.instance, cm.visible, m.name AS modtype
    FROM mdl_course_modules cm
    JOIN mdl_modules m ON m.id = cm.module
    WHERE cm.course IN (${Prisma.join(courseIds)}) AND cm.visible = 1
  `
}

export async function findModuleInstanceData(
  modtype: string,
  instanceIds: bigint[],
): Promise<Record<string, ModuleInstanceData>> {
  const safeType = modtype.replace(/[^a-z0-9_]/gi, '')
  const ph = instanceIds.map(() => '?').join(',')
  const args = instanceIds.map(id => Number(id))

  try {
    const rows = await prisma.$queryRawUnsafe<Array<{ id: bigint; name: string; intro: string }>>(
      `SELECT id, name, intro FROM \`mdl_${safeType}\` WHERE id IN (${ph})`,
      ...args,
    )
    const result: Record<string, ModuleInstanceData> = {}
    for (const row of rows) {
      result[row.id.toString()] = { name: row.name, intro: row.intro ?? '' }
    }
    return result
  } catch {
    try {
      const rows = await prisma.$queryRawUnsafe<Array<{ id: bigint; name: string }>>(
        `SELECT id, name FROM \`mdl_${safeType}\` WHERE id IN (${ph})`,
        ...args,
      )
      const result: Record<string, ModuleInstanceData> = {}
      for (const row of rows) {
        result[row.id.toString()] = { name: row.name, intro: '' }
      }
      return result
    } catch {
      return {} // unknown module type, skip
    }
  }
}

// ─── Course image queries ─────────────────────────────────────────────────────

export async function findWwwroot(): Promise<string> {
  const cfg = await prisma.mdl_config.findFirst({ where: { name: 'wwwroot' } })
  return cfg?.value ?? ''
}

export async function findCourseImagesByCourseIds(courseIds: bigint[]): Promise<ImgRow[]> {
  return prisma.$queryRaw<ImgRow[]>`
    SELECT f.contextid, f.filepath, f.filename, ctx.instanceid AS courseid
    FROM mdl_files f
    JOIN mdl_context ctx ON ctx.id = f.contextid
    WHERE ctx.contextlevel = 50
      AND ctx.instanceid IN (${Prisma.join(courseIds)})
      AND f.component = 'course'
      AND f.filearea = 'overviewfiles'
      AND f.filename != '.'
  `
}
