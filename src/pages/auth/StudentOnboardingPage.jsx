import { ROLES } from '../../constants'
import OnboardingFlow from './OnboardingFlow'

/** Student sign-up steps (Diagram 1, F-B3). */
const STEPS = [
  {
    title: 'Personal Info',
    sections: ['personal'],
    intro: 'Tell alumni a little about yourself.',
  },
  {
    title: 'Education',
    sections: ['education'],
    intro: 'Your major helps us suggest alumni who studied the same thing.',
  },
  {
    title: 'Portfolio & Skills',
    sections: ['workHistory', 'careerGoals', 'skills', 'links'],
    intro: 'Your experience, goals, and links. Target companies and roles shape your suggestions.',
  },
]

export default function StudentOnboardingPage() {
  return <OnboardingFlow role={ROLES.STUDENT} steps={STEPS} />
}
