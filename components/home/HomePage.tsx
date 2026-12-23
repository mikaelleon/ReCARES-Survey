import { FactsNotice, FaqNotice } from '@/components/home/FaqNotices';
import { FenceStage, StageCell, StagePanel } from '@/components/home/FenceStage';
import { GoalIcon } from '@/components/home/GoalIcon';
import { HeroNotice } from '@/components/home/HeroNotice';
import { InquiryContactChoices } from '@/components/home/InquiryContactChoices';
import { InquiryForm } from '@/components/home/InquiryForm';
import { PhoneBand, PhoneHeroArt } from '@/components/home/PhoneScene';
import { Notice } from '@/components/ui/Notice';
import { ADVISER } from '@/survey/content';
import '@/styles/notice.css';
import '@/styles/stage.css';
import '@/styles/hero.css';
import '@/styles/stage-sky.css';
import '@/styles/phone-sky.css';
import '@/styles/sky-phases.css';

const goals = [
  {
    title: 'Services without a trip to the office',
    body: 'Residents, including those with disabilities or limited mobility, could request documents and get help online without going in person.',
  },
  {
    title: 'Know where your request stands',
    body: 'You could see the steps for each request, the usual waiting time, and where yours is now, without asking at the office.',
  },
  {
    title: 'Clearer notices and simpler forms',
    body: 'Announcements, closures, and forms would be easier to find, understand, and complete, for owners and tenants alike.',
  },
];

/**
 * Resident homepage: one locked screen. You walk along the court fence and read the
 * notices hung on it: the survey, why we are asking, the goals, the FAQ, and the contact slip.
 * See components/home/FenceStage.tsx.
 */
export function HomePage() {
  return (
    <FenceStage>
      <StagePanel section="survey" label="Survey" align="end">
        <StageCell label="Survey" width={480} grow={0}>
          <PhoneHeroArt />
          <HeroNotice />
        </StageCell>
      </StagePanel>

      <StagePanel section="about" label="About">
        <StageCell label="About" width={560}>
          <PhoneBand stop={2} />
          <Notice aria-labelledby="about-heading">
            <h2 id="about-heading" className="notice__title">
              Why we&rsquo;re asking
            </h2>
            <p className="notice__body">
              ReCARES (Resident Centered Accessible Requests and Essential Services) is a
              capstone project by fourth-year Information Technology students at the University of
              Batangas, Lipa Campus, supervised by our capstone adviser, {ADVISER}.
            </p>
            <p className="notice__body">
              We are exploring a collaboration with the Camella Homes Lipa Homeowners Association.
              Nothing here represents an established partnership. This survey tells us whether a
              system like this would be useful before we design or build anything. It asks about
              HOA office hours and reporting channels. Your answers decide which features
              come first.
            </p>
          </Notice>
        </StageCell>
        <StageCell label="Goals" width={520}>
          <Notice aria-labelledby="goals-heading">
            <h2 id="goals-heading" className="notice__title">
              Goals of this study
            </h2>
            <ol className="notice__rows">
              {goals.map((g, i) => (
                <li key={g.title} className="notice__row goal">
                  <GoalIcon goal={i} />
                  <div>
                    <h3 className="goal__title">{g.title}</h3>
                    <p className="goal__body">{g.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Notice>
        </StageCell>
      </StagePanel>

      <StagePanel section="faq" label="FAQ">
        <StageCell label="FAQ" width={880} grow={2.9}>
          <PhoneBand stop={3} />
          <FaqNotice />
        </StageCell>
        <StageCell label="Facts" width={320}>
          <FactsNotice />
        </StageCell>
      </StagePanel>

      <StagePanel section="contact" label="Contact">
        <StageCell label="Contact" width={540}>
          <PhoneBand stop={4} />
          <Notice aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="notice__title">
              For further inquiries or concerns
            </h2>
            <InquiryContactChoices />
          </Notice>
        </StageCell>
        <StageCell label="Message" width={520}>
          <InquiryForm />
        </StageCell>
      </StagePanel>
    </FenceStage>
  );
}
