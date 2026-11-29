// The fake API. Everyone imports from here:
//
//   import { getAlumni, sendMessage } from '../api'
//
// Every function is async (returns a Promise) and throws an ApiError
// (with .message and .status) when something goes wrong, just like a real
// backend would. Returned objects are copies; mutating them does nothing.
// Passwords are never included in returned user objects.

export { ApiError, resetDb as resetMockData, subscribe } from './db'

export {
  getCurrentUser,
  login,
  logout,
  signup,
  isNortheasternEmail,
  sendVerificationCode,
  verifyEmail,
  completeOnboarding,
  devLoginAs,
  resetPassword,
  changePassword,
  deleteAccount,
} from './auth'

export {
  getUser,
  getAlumni,
  getStudents,
  searchAlumni,
  searchStudents,
  getSuggestedAlumni,
  dismissSuggestion,
  restoreSuggestion,
  updateUser,
  updateSettings,
} from './users'

export { getPosts, getPost, createPost, deletePost } from './posts'

export {
  getConversations,
  getConversation,
  getOrCreateConversation,
  sendMessage,
  sendReferralRequest,
  respondToReferral,
  getPendingReferralRequests,
  sendCoffeeInvite,
  respondToCoffeeInvite,
  cancelCoffeeInvite,
  getPendingCoffeeInvites,
} from './conversations'

export { getMeetings, cancelMeeting } from './meetings'
