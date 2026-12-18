// Every URL in the app lives here. Use these helpers instead of typing paths
// by hand, so a route can be renamed in one place.
//
//   <Button to={paths.chat(alum.id)}>Message</Button>
//   navigate(paths.profile(user.id))
//
// How pages hand off to each other through the URL:
//   Message button        → paths.chat(otherUserId)      e.g. /chat/a1
//   Schedule Coffee Chat   → paths.schedule(studentId)   e.g. /schedule/s1
//   (alumni viewing a student; only alumni can open /schedule, see F-G5)
// The chat/schedule pages read :userId from the URL with useParams().

export const paths = {
  landing: '/',
  login: '/login',
  signup: '/signup',
  resetPassword: '/reset-password',
  verify: '/verify',
  onboardingStudent: '/onboarding/student',
  onboardingAlumni: '/onboarding/alumni',

  home: '/home',
  newPost: '/posts/new',
  post: (postId = ':postId') => `/posts/${postId}`,

  search: '/search',
  profile: (userId = ':userId') => `/profile/${userId}`,
  myProfile: '/me',
  editProfile: '/me/edit',
  settings: '/settings',

  chatList: '/chat',
  chat: (userId = ':userId') => `/chat/${userId}`,
  calendar: '/calendar',
  schedule: (studentId = ':userId') => `/schedule/${studentId}`,

  styleguide: '/styleguide',
}

export function onboardingPathFor(role) {
  return role === 'alumni' ? paths.onboardingAlumni : paths.onboardingStudent
}
