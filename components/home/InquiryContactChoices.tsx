'use client';

import Link from 'next/link';

/**
 * Inquiry section copy: the message form is the one way to reach the team.
 * Printed on the notice it sits in (see HomePage). The quiet link at the foot is the
 * proponents' way in, kept from the old footer.
 */
export function InquiryContactChoices() {
  return (
    <>
      <p className="notice__body">
        Have a question about this survey or the study behind it? Send a message with the form. A member of
        the proponent team will reply to the email you give.
      </p>
      <p className="notice__body" style={{ marginTop: 14 }}>
        You can also write to us if you would like to know more about the study before deciding whether to
        participate.
      </p>
      <Link href="/admin/login" className="notice__quiet" style={{ marginTop: 12 }}>
        Proponent access
      </Link>
    </>
  );
}
