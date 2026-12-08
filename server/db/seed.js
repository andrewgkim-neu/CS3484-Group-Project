// Fill the database with the mock data from src/data/*.json, the same files the
// frontend's fake API is seeded from, so both show the same people and posts.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { transaction } from './connection.js'
import { hashPassword } from './passwords.js'

const DATA_DIR = join(import.meta.dirname, '..', '..', 'src', 'data')

function readJson(name) {
  return JSON.parse(readFileSync(join(DATA_DIR, `${name}.json`), 'utf8'))
}

/** The seed data in the same shape as src/api/db.js builds it. */
export function loadSeedData() {
  return {
    users: [...readJson('students'), ...readJson('alumni')],
    posts: readJson('posts'),
    conversations: readJson('conversations'),
    meetings: readJson('meetings'),
  }
}

const bool = (value) => (value ? 1 : 0)
// node:sqlite rejects `undefined`, so missing optional fields become NULL.
const opt = (value) => value ?? null

/**
 * Insert the seed data into an empty database (run createSchema first).
 * Everything goes in one transaction: if any row is invalid, nothing is saved.
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {ReturnType<typeof loadSeedData>} [data]
 */
export function seedDatabase(db, data = loadSeedData()) {
  const insert = {
    user: db.prepare(`
      INSERT INTO users (
        id, role, email, password_hash, first_name, last_name, pronouns, bio,
        degree, major, grad_year, minor, second_major,
        current_title, current_company, location, networking_status,
        resume_file_name, resume_uploaded_at,
        email_verified, onboarded, settings, created_at
      ) VALUES (
        :id, :role, :email, :passwordHash, :firstName, :lastName, :pronouns, :bio,
        :degree, :major, :gradYear, :minor, :secondMajor,
        :currentTitle, :currentCompany, :location, :networkingStatus,
        :resumeFileName, :resumeUploadedAt,
        :emailVerified, :onboarded, :settings, :createdAt
      )`),
    skill: db.prepare('INSERT INTO user_skills (user_id, position, skill) VALUES (?, ?, ?)'),
    targetCompany: db.prepare(
      'INSERT INTO user_target_companies (user_id, position, company) VALUES (?, ?, ?)',
    ),
    targetRole: db.prepare(
      'INSERT INTO user_target_roles (user_id, position, role) VALUES (?, ?, ?)',
    ),
    link: db.prepare('INSERT INTO user_links (user_id, platform, url) VALUES (?, ?, ?)'),
    job: db.prepare(`
      INSERT INTO work_history (user_id, position, company, title, start_date, end_date, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)`),
    dismissed: db.prepare(
      'INSERT INTO dismissed_suggestions (student_id, alumni_id) VALUES (?, ?)',
    ),
    post: db.prepare(`
      INSERT INTO posts (id, author_id, type, title, body, company, apply_by, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`),
    postTag: db.prepare('INSERT INTO post_tags (post_id, position, tag) VALUES (?, ?, ?)'),
    meeting: db.prepare(`
      INSERT INTO meetings (
        id, alumni_id, student_id, start_at, end_at, topic, location, meeting_link, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    conversation: db.prepare('INSERT INTO conversations (id) VALUES (?)'),
    participant: db.prepare(
      'INSERT INTO conversation_participants (conversation_id, user_id, position) VALUES (?, ?, ?)',
    ),
    message: db.prepare(`
      INSERT INTO messages (id, conversation_id, sender_id, type, body, created_at)
      VALUES (?, ?, ?, ?, ?, ?)`),
    invite: db.prepare(`
      INSERT INTO coffee_invites (
        message_id, start_at, end_at, duration_minutes, description, meeting_link,
        status, responded_at, meeting_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    referral: db.prepare(`
      INSERT INTO referral_requests (
        message_id, company, role, job_link, resume_file_name, status, responded_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`),
  }

  // Seed passwords repeat (they're all 'password'), so hash each distinct one
  // once. Real signups get their own salt via hashPassword().
  const hashes = new Map()
  const hashFor = (password) => {
    if (!hashes.has(password)) hashes.set(password, hashPassword(password))
    return hashes.get(password)
  }

  transaction(db, () => {
    for (const u of data.users) {
      insert.user.run({
        id: u.id,
        role: u.role,
        email: u.email,
        passwordHash: hashFor(u.password),
        firstName: u.firstName ?? '',
        lastName: u.lastName ?? '',
        pronouns: u.pronouns ?? '',
        bio: u.bio ?? '',
        degree: opt(u.degree),
        major: u.major ?? '',
        gradYear: opt(u.gradYear),
        minor: opt(u.minor),
        secondMajor: opt(u.secondMajor),
        currentTitle: opt(u.currentTitle),
        currentCompany: opt(u.currentCompany),
        location: opt(u.location),
        networkingStatus: opt(u.networkingStatus),
        resumeFileName: opt(u.resume?.fileName),
        resumeUploadedAt: opt(u.resume?.uploadedAt),
        emailVerified: bool(u.emailVerified),
        onboarded: bool(u.onboarded),
        settings: u.settings ? JSON.stringify(u.settings) : null,
        createdAt: u.createdAt,
      })
      ;(u.skills ?? []).forEach((s, i) => insert.skill.run(u.id, i, s))
      ;(u.targetCompanies ?? []).forEach((c, i) => insert.targetCompany.run(u.id, i, c))
      ;(u.targetRoles ?? []).forEach((r, i) => insert.targetRole.run(u.id, i, r))
      for (const [platform, url] of Object.entries(u.links ?? {})) {
        insert.link.run(u.id, platform, url ?? '')
      }
      const jobs = u.role === 'student' ? u.workHistory : u.jobHistory
      ;(jobs ?? []).forEach((job, i) =>
        insert.job.run(
          u.id,
          i,
          job.company ?? '',
          job.title ?? '',
          opt(job.startDate),
          opt(job.endDate),
          opt(job.description),
        ),
      )
    }
    // After all users exist, since these point at other users.
    for (const u of data.users) {
      for (const alumniId of u.dismissedSuggestions ?? []) insert.dismissed.run(u.id, alumniId)
    }

    for (const p of data.posts) {
      insert.post.run(
        p.id,
        p.authorId,
        p.type,
        p.title,
        p.body,
        p.company ?? '',
        opt(p.applyBy),
        p.createdAt,
      )
      ;(p.tags ?? []).forEach((tag, i) => insert.postTag.run(p.id, i, tag))
    }

    // Meetings before messages: accepted invites point at a meeting.
    for (const m of data.meetings) {
      insert.meeting.run(
        m.id,
        m.alumniId,
        m.studentId,
        m.start,
        m.end,
        m.topic ?? '',
        m.location ?? '',
        opt(m.meetingLink),
        m.status,
        m.createdAt,
      )
    }

    for (const c of data.conversations) {
      insert.conversation.run(c.id)
      c.participantIds.forEach((userId, i) => insert.participant.run(c.id, userId, i))
      for (const msg of c.messages) {
        insert.message.run(msg.id, c.id, msg.senderId, msg.type, msg.body ?? '', msg.createdAt)
        if (msg.invite) {
          const inv = msg.invite
          insert.invite.run(
            msg.id,
            inv.start,
            inv.end,
            inv.durationMinutes,
            inv.description ?? '',
            inv.meetingLink ?? '',
            inv.status,
            opt(inv.respondedAt),
            opt(inv.meetingId),
          )
        }
        if (msg.referral) {
          const ref = msg.referral
          insert.referral.run(
            msg.id,
            ref.company,
            ref.role,
            ref.jobLink ?? '',
            opt(ref.resumeFileName),
            ref.status,
            opt(ref.respondedAt),
          )
        }
      }
    }
  })
}
