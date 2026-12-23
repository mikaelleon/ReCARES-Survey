import type { Metadata } from 'next';
import Link from 'next/link';
import '@/styles/privacy.css';

export const metadata: Metadata = { title: 'Privacy notice' };

/** App Check uses reCAPTCHA, so the notice mentions it only on builds where it is on. */
const usesRecaptcha = Boolean(process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_SITE_KEY);

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <h1>Privacy notice</h1>
      <p>
        This site belongs to a capstone study by fourth-year Information Technology students. We
        handle personal information under the Data Privacy Act of 2012 (Republic Act No. 10173).
      </p>

      <h2>Messages you send us</h2>
      <p>
        The contact form saves your email, your message and, if you give it, your name. We use them
        only to reply to you. Only the research team can read them. They are deleted no later than
        the end of the capstone study.
      </p>

      <h2>The survey and follow-up interviews</h2>
      <p>
        The survey shows its own, fuller data privacy notice before you start. Please read it there.
      </p>

      <h2>Where it is kept</h2>
      <p>
        The information is stored with Google Firebase on servers in Singapore. Google processes it
        for us and, like any web host, records technical details such as your IP address.
        {usesRecaptcha
          ? ' Google reCAPTCHA also checks that forms are sent by people and not by automated scripts.'
          : ''}
      </p>

      <h2>Your rights</h2>
      <p>
        You may ask to see, correct or delete the information you gave us, or object to how it is
        used. Survey answers are not saved with your name, so we cannot find or change yours after
        you send them. You may also complain to the{' '}
        <a href="https://privacy.gov.ph" target="_blank" rel="noopener noreferrer">
          National Privacy Commission
        </a>
        .
      </p>
      <p>
        To ask, use the <Link href="/#contact">contact form</Link>.
      </p>
    </main>
  );
}
