import { Button, Icon } from '../../components'
import { APP_NAME } from '../../constants'
import { paths } from '../../routes'
import './Landing.css'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const STEPS = [
  {
    icon: 'user',
    title: 'Create your profile',
    text: 'Sign up with your Northeastern email and add your major, goals, and experience.',
  },
  {
    icon: 'search',
    title: 'Find the right alumni',
    text: 'Get suggestions based on your major and target companies, or search by role.',
  },
  {
    icon: 'chat',
    title: 'Reach out and meet',
    text: 'Message alumni, ask for referrals, and accept coffee chat invites.',
  },
]

const AUDIENCES = [
  {
    title: 'For students',
    icon: 'student',
    points: [
      'Alumni suggestions that match your major and goals',
      'Open referral posts with apply-by dates',
      'Ask for advice or a referral in one message',
    ],
  },
  {
    title: 'For alumni',
    icon: 'briefcase',
    points: [
      'Share referral and hiring opportunities',
      'Invite students to coffee chats at times that work for you',
      'Set how you want to help, and change it any time',
    ],
  },
]

/** `/` for logged-out visitors: what AlumNU is, and how to start. */
export default function LandingPage() {
  useDocumentTitle('Welcome')
  return (
    <div className="landing">
      <section className="landing-hero" aria-labelledby="landing-title">
        <p className="landing-hero__eyebrow">Welcome to</p>
        <p className="landing-hero__wordmark" aria-hidden="true">
          {APP_NAME}
        </p>
        <h1 id="landing-title" className="landing-hero__title">
          Your Northeastern network for co-op and beyond
        </h1>
        <p className="landing-hero__subtitle">
          Connect with alumni who’ve been where you’re going. Get advice, referrals, and coffee
          chats from people who want to help Huskies succeed.
        </p>
        <div className="landing-hero__actions">
          <Button size="lg" to={paths.signup}>
            Create an account
            <Icon name="arrowRight" size={18} />
          </Button>
          <Button size="lg" variant="secondary" to={paths.login}>
            Log in
          </Button>
        </div>
        <p className="landing-hero__note">Free for Northeastern students and alumni.</p>
      </section>

      <section className="landing-section" aria-labelledby="how-title">
        <h2 id="how-title" className="landing-section__title">
          How it works
        </h2>
        <ol className="landing-steps">
          {STEPS.map((step, i) => (
            <li key={step.title} className="landing-step">
              <span className="landing-step__number" aria-hidden="true">
                {i + 1}
              </span>
              <Icon name={step.icon} size={24} />
              <h3 className="landing-step__title">{step.title}</h3>
              <p className="landing-step__text">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="landing-section landing-audiences" aria-label="Who it’s for">
        {AUDIENCES.map((a) => (
          <div key={a.title} className="landing-audience">
            <h2 className="landing-audience__title">
              <Icon name={a.icon} size={22} />
              {a.title}
            </h2>
            <ul className="landing-audience__list">
              {a.points.map((point) => (
                <li key={point}>
                  <Icon name="check" size={16} />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="landing-cta" aria-labelledby="cta-title">
        <h2 id="cta-title" className="landing-cta__title">
          Ready to meet your network?
        </h2>
        <Button size="lg" to={paths.signup}>
          Get started
        </Button>
      </section>
    </div>
  )
}
