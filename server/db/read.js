// Read rows back out as the same objects the frontend already uses
// (see src/data/*.json and src/api/), so the API layer can switch from the
// localStorage mock to this database without the pages noticing.
//
// Password hashes never leave this module.

/** Group rows into a Map of key -> rows, keeping row order. */
function groupBy(rows, key) {
  const map = new Map()
  for (const row of rows) {
    if (!map.has(row[key])) map.set(row[key], [])
    map.get(row[key]).push(row)
  }
  return map
}

/** Copy `value` onto `obj` as `key` unless it's NULL (i.e. never set). */
function setIfPresent(obj, key, value) {
  if (value !== null && value !== undefined) obj[key] = value
}

/** @param {import('node:sqlite').DatabaseSync} db */
export function readUsers(db) {
  const all = (sql) => db.prepare(sql).all()
  const skills = groupBy(all('SELECT * FROM user_skills ORDER BY user_id, position'), 'user_id')
  const companies = groupBy(
    all('SELECT * FROM user_target_companies ORDER BY user_id, position'),
    'user_id',
  )
  const roles = groupBy(
    all('SELECT * FROM user_target_roles ORDER BY user_id, position'),
    'user_id',
  )
  const links = groupBy(all('SELECT * FROM user_links ORDER BY rowid'), 'user_id')
  const jobs = groupBy(all('SELECT * FROM work_history ORDER BY user_id, position'), 'user_id')
  const dismissed = groupBy(all('SELECT * FROM dismissed_suggestions ORDER BY rowid'), 'student_id')

  return all('SELECT * FROM users ORDER BY rowid').map((row) => {
    const jobList = (jobs.get(row.id) ?? []).map((j) => {
      const job = {
        company: j.company,
        title: j.title,
        startDate: j.start_date,
        endDate: j.end_date,
      }
      setIfPresent(job, 'description', j.description)
      return job
    })

    const user = {
      id: row.id,
      role: row.role,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      pronouns: row.pronouns,
      gradYear: row.grad_year,
      major: row.major,
      bio: row.bio,
      skills: (skills.get(row.id) ?? []).map((s) => s.skill),
      links: Object.fromEntries((links.get(row.id) ?? []).map((l) => [l.platform, l.url])),
      emailVerified: row.email_verified === 1,
      onboarded: row.onboarded === 1,
      createdAt: row.created_at,
    }
    setIfPresent(user, 'degree', row.degree)
    if (row.settings) user.settings = JSON.parse(row.settings)

    if (row.role === 'student') {
      Object.assign(user, {
        minor: row.minor ?? '',
        targetCompanies: (companies.get(row.id) ?? []).map((c) => c.company),
        targetRoles: (roles.get(row.id) ?? []).map((r) => r.role),
        workHistory: jobList,
        resume: row.resume_file_name
          ? { fileName: row.resume_file_name, uploadedAt: row.resume_uploaded_at }
          : null,
        dismissedSuggestions: (dismissed.get(row.id) ?? []).map((d) => d.alumni_id),
      })
    } else {
      Object.assign(user, {
        currentTitle: row.current_title ?? '',
        currentCompany: row.current_company ?? '',
        location: row.location ?? '',
        jobHistory: jobList,
        networkingStatus: row.networking_status,
      })
      setIfPresent(user, 'secondMajor', row.second_major)
    }
    return user
  })
}

/** @param {import('node:sqlite').DatabaseSync} db */
export function readPosts(db) {
  const tags = groupBy(
    db.prepare('SELECT * FROM post_tags ORDER BY post_id, position').all(),
    'post_id',
  )
  return db
    .prepare('SELECT * FROM posts ORDER BY rowid')
    .all()
    .map((row) => {
      const post = {
        id: row.id,
        authorId: row.author_id,
        type: row.type,
        title: row.title,
        body: row.body,
        company: row.company,
        tags: (tags.get(row.id) ?? []).map((t) => t.tag),
        createdAt: row.created_at,
      }
      setIfPresent(post, 'applyBy', row.apply_by)
      return post
    })
}

/** @param {import('node:sqlite').DatabaseSync} db */
export function readMeetings(db) {
  return db
    .prepare('SELECT * FROM meetings ORDER BY rowid')
    .all()
    .map((row) => {
      const meeting = {
        id: row.id,
        alumniId: row.alumni_id,
        studentId: row.student_id,
        start: row.start_at,
        end: row.end_at,
        topic: row.topic,
        location: row.location,
        status: row.status,
        createdAt: row.created_at,
      }
      setIfPresent(meeting, 'meetingLink', row.meeting_link)
      return meeting
    })
}

/** @param {import('node:sqlite').DatabaseSync} db */
export function readConversations(db) {
  const participants = groupBy(
    db.prepare('SELECT * FROM conversation_participants ORDER BY conversation_id, position').all(),
    'conversation_id',
  )
  const invites = new Map(
    db
      .prepare('SELECT * FROM coffee_invites')
      .all()
      .map((r) => [r.message_id, r]),
  )
  const referrals = new Map(
    db
      .prepare('SELECT * FROM referral_requests')
      .all()
      .map((r) => [r.message_id, r]),
  )
  // rowid breaks ties between messages sent in the same millisecond.
  const messages = groupBy(
    db.prepare('SELECT * FROM messages ORDER BY conversation_id, created_at, rowid').all(),
    'conversation_id',
  )

  const toMessage = (row) => {
    const message = {
      id: row.id,
      senderId: row.sender_id,
      type: row.type,
      body: row.body,
      createdAt: row.created_at,
    }
    const inv = invites.get(row.id)
    if (inv) {
      message.invite = {
        start: inv.start_at,
        end: inv.end_at,
        durationMinutes: inv.duration_minutes,
        description: inv.description,
        meetingLink: inv.meeting_link,
        status: inv.status,
        respondedAt: inv.responded_at,
        meetingId: inv.meeting_id,
      }
    }
    const ref = referrals.get(row.id)
    if (ref) {
      message.referral = {
        company: ref.company,
        role: ref.role,
        jobLink: ref.job_link,
        resumeFileName: ref.resume_file_name,
        status: ref.status,
        respondedAt: ref.responded_at,
      }
    }
    return message
  }

  return db
    .prepare('SELECT id FROM conversations ORDER BY rowid')
    .all()
    .map(({ id }) => ({
      id,
      participantIds: (participants.get(id) ?? []).map((p) => p.user_id),
      messages: (messages.get(id) ?? []).map(toMessage),
    }))
}

/** Every table, in the same shape as the fake API's database (src/api/db.js). */
export function readAll(db) {
  return {
    users: readUsers(db),
    posts: readPosts(db),
    conversations: readConversations(db),
    meetings: readMeetings(db),
  }
}
