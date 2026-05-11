import {
  findActiveEnrolmentsByUser,
  findActiveEnrolsByIds,
  findVisibleCoursesByIds,
  findCategoriesByIds,
  findVisibleSectionsByCourses,
  findModulesByCourses,
  findModuleInstanceData,
  findWwwroot,
  findCourseImagesByCourseIds,
} from '../courses.repository.ts'
import { toNumber, stripHtml } from '../courses.types.ts'
import { resolveTargetUserId } from '../courses.helpers.ts'

// ─── Course Detail Builder ────────────────────────────────────────────────────

async function buildCourseDetailResponse(userId: number, courseId: number, includeVisible: boolean) {
  // 1. Kiểm tra enrolment
  const userEnrolments = await findActiveEnrolmentsByUser(userId)
  if (!userEnrolments.length) return { error: 'forbidden', message: 'Not enrolled in this course' }

  const enrolIds = userEnrolments.map(ue => ue.enrolid)
  const enrols = await findActiveEnrolsByIds(enrolIds)
  
  const enrolledCourseIds = new Set(enrols.map(e => Number(e.courseid)))
  if (!enrolledCourseIds.has(courseId)) {
    return { error: 'forbidden', message: 'Not enrolled in this course' }
  }

  // 2. Lấy course
  const courses = await findVisibleCoursesByIds([BigInt(courseId)])
  if (!courses.length) return { error: 'not_found', message: 'Course not found or not visible' }
  
  const course = courses[0]
  const courseIdBig = course.id

  // 3. Category
  const catRows = await findCategoriesByIds([course.category])
  const categoryName = catRows.length > 0 ? catRows[0].name : ''

  // 4. Sections
  const sectionRows = await findVisibleSectionsByCourses([courseIdBig])
  
  // 5. Modules
  const rawModules = await findModulesByCourses([courseIdBig])

  const byType: Record<string, bigint[]> = {}
  for (const mod of rawModules) {
    if (!byType[mod.modtype]) byType[mod.modtype] = []
    byType[mod.modtype].push(mod.instance)
  }

  const instanceData: Record<string, Record<string, { name: string; intro: string }>> = {}
  for (const [type, instanceIds] of Object.entries(byType)) {
    if (!instanceIds.length) continue
    instanceData[type] = await findModuleInstanceData(type, instanceIds)
  }

  const modulesById: Record<string, object> = {}
  for (const mod of rawModules) {
    const inst = instanceData[mod.modtype]?.[mod.instance.toString()] ?? { name: '', intro: '' }
    const m: Record<string, unknown> = {
      id: toNumber(mod.id),
      type: mod.modtype,
      name: inst.name,
      intro: stripHtml(inst.intro),
    }
    if (includeVisible) m.visible = mod.visible
    modulesById[mod.id.toString()] = m
  }

  // 6. Course image
  const wwwroot = await findWwwroot()
  const imgRows = await findCourseImagesByCourseIds([courseIdBig])
  let imageUrl = ''
  if (imgRows.length > 0) {
      imageUrl = `${wwwroot}/pluginfile.php/${toNumber(imgRows[0].contextid)}/course/overviewfiles${imgRows[0].filepath}${imgRows[0].filename}`
  }

  // 7. Assemble Sections
  const sections = []
  for (const sec of sectionRows) {
    const sequence = sec.sequence ? sec.sequence.split(',').filter(Boolean) : []
    const mods = sequence.map(cmid => modulesById[cmid.trim()]).filter(Boolean)

    const s: Record<string, unknown> = {
      id: toNumber(sec.id),
      section: sec.section,
      name: sec.name?.trim() || `Section ${sec.section}`,
      summary: stripHtml(sec.summary),
      modules: mods,
    }
    if (includeVisible) s.visible = sec.visible ? 1 : 0
    sections.push(s)
  }

  const result: Record<string, unknown> = {
    id: toNumber(course.id),
    shortname: course.shortname,
    fullname: course.fullname,
    summary: stripHtml(course.summary),
    category_id: toNumber(course.category),
    category_name: categoryName,
    startdate: toNumber(course.startdate),
    enddate: toNumber(course.enddate),
    image_url: imageUrl,
    sections,
  }
  if (includeVisible) result.visible = course.visible ? 1 : 0

  return { status: 'success', course: result }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getCourseDetailV1(requestedUserId: number, tokenUserId: number, courseId: number) {
  const targetId = await resolveTargetUserId(requestedUserId, tokenUserId)
  if (targetId === null) {
    return { error: 'forbidden', message: "Admin privileges required to query another user's courses" }
  }
  return buildCourseDetailResponse(targetId, courseId, true)
}

export async function getCourseDetailV2(requestedUserId: number, tokenUserId: number, courseId: number) {
  const targetId = await resolveTargetUserId(requestedUserId, tokenUserId)
  if (targetId === null) {
    return { error: 'forbidden', message: "Admin privileges required to query another user's courses" }
  }
  return buildCourseDetailResponse(targetId, courseId, false)
}
