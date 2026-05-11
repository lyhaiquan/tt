import {
  findActiveEnrolmentsByUser,
  findActiveEnrolsByIds,
  findVisibleCoursesByIds,
  findCategoriesByIds,
  findWwwroot,
  findCourseImagesByCourseIds,
} from '../courses.repository.ts'
import { toNumber, stripHtml } from '../courses.types.ts'
import { emptyResponse, resolveTargetUserId } from '../courses.helpers.ts'

// ─── Course List Builder ──────────────────────────────────────────────────────

async function buildCourseListResponse(userId: number, includeVisible: boolean) {
  // 1. Lấy enrolments đang active
  const userEnrolments = await findActiveEnrolmentsByUser(userId)
  if (!userEnrolments.length) return emptyResponse(userId)

  const enrolIds = userEnrolments.map(ue => ue.enrolid)
  const enrols = await findActiveEnrolsByIds(enrolIds)
  if (!enrols.length) return emptyResponse(userId)

  // 2. Lấy danh sách courses
  const courseIds = [...new Set(enrols.map(e => e.courseid))]
  const courses = await findVisibleCoursesByIds(courseIds)
  if (!courses.length) return emptyResponse(userId)

  const courseIdsBig = courses.map(c => c.id)

  // 3. Categories
  const categoryIds = [...new Set(courses.map(c => c.category))]
  const catRows = await findCategoriesByIds(categoryIds)
  const categoryMap: Record<string, string> = {}
  for (const cat of catRows) categoryMap[cat.id.toString()] = cat.name

  // 4. Course images
  const wwwroot = await findWwwroot()
  const imgRows = await findCourseImagesByCourseIds(courseIdsBig)
  const imageMap: Record<string, string> = {}
  for (const row of imgRows) {
    const key = row.courseid.toString()
    if (!imageMap[key]) {
      imageMap[key] = `${wwwroot}/pluginfile.php/${toNumber(row.contextid)}/course/overviewfiles${row.filepath}${row.filename}`
    }
  }

  // 5. Assemble
  const result = []
  for (const course of courses) {
    const cid = course.id.toString()

    const entry: Record<string, unknown> = {
      id: toNumber(course.id),
      shortname: course.shortname,
      fullname: course.fullname,
      summary: stripHtml(course.summary),
      category_id: toNumber(course.category),
      category_name: categoryMap[course.category.toString()] ?? '',
      startdate: toNumber(course.startdate),
      enddate: toNumber(course.enddate),
      image_url: imageMap[cid] ?? '',
    }
    if (includeVisible) entry.visible = course.visible ? 1 : 0
    result.push(entry)
  }

  return { status: 'success', userid: userId, total: result.length, courses: result }
}

// ─── Public API ───────────────────────────────────────────────────────────────

export async function getCoursesV1(requestedUserId: number, tokenUserId: number) {
  const targetId = await resolveTargetUserId(requestedUserId, tokenUserId)
  if (targetId === null) {
    return { error: 'forbidden', message: "Admin privileges required to query another user's courses" }
  }
  return buildCourseListResponse(targetId, true)
}

export async function getCoursesV2(requestedUserId: number, tokenUserId: number) {
  const targetId = await resolveTargetUserId(requestedUserId, tokenUserId)
  if (targetId === null) {
    return { error: 'forbidden', message: "Admin privileges required to query another user's courses" }
  }
  return buildCourseListResponse(targetId, false)
}
