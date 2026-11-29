import { ROLES } from '../../constants'
import OnboardingFlow from './OnboardingFlow'

/**
 * Alumni sign-up steps (Diagram 1, F-B4). Work History is its own step
 * because prototype testers missed having one (TF6), and Networking Status
 * comes last with a description for each choice (TF3).
 */
const STEPS = [
  {
    title: 'Alumni Info',
    sections: ['personal', 'education'],
    intro: 'Who you are and what you studied at Northeastern.',
  },
  {
    title: 'Work History',
    sections: ['currentRole', 'workHistory'],
    intro: 'Where you work now and where you’ve been. Students search by company and role.',
  },
  {
    title: 'Skills',
    sections: ['skills'],
    intro: 'Skills help students who are learning the same things find you.',
  },
  {
    title: 'Contact Information',
    sections: ['links'],
    intro: 'Add your portfolio, social media, or other links here.',
  },
  {
    title: 'Networking Status',
    sections: ['networking'],
    intro: 'Let students know how you’d like to help. You can change this any time.',
  },
]

export default function AlumniOnboardingPage() {
  return <OnboardingFlow role={ROLES.ALUMNI} steps={STEPS} />
}
