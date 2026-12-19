'use client';

import { useState } from 'react';
import { useT } from '@/components/survey/SurveyLanguage';
import { submitInterviewInvitation } from '@/lib/firebase/firestore';
import { ADDRESS_OPTIONS, type AddressAs } from '@/lib/interviewAddress';
import {
  HOURS_12,
  MINUTES_5,
  isValidFutureDate,
  isWithinInterviewHours,
  partOfDay,
  to24Hour,
  tomorrowIso,
  weekdayOf,
} from '@/survey/interviewSchedule';
import type { InterviewInvitation } from '@/survey/schema';

const FORMATS: { id: InterviewInvitation['interviewFormat']; label: string }[] = [
  {
    id: 'Online',
    label: 'Online — via Google Meet; a link will be emailed before the interview',
  },
  {
    id: 'Face-to-face',
    label:
      'Face-to-face — at Dear Joe, just outside Camella Homes Tibig, open daily from 8:00 AM to 10:00 PM',
  },
];

function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

function Req() {
  return (
    <span style={{ color: 'var(--status-error)' }} aria-hidden="true">
      *
    </span>
  );
}

export function InterviewInvitationForm({
  variant = 'page',
  onSent,
  onSkip,
  onBack,
}: {
  variant?: 'page' | 'embedded';
  onSent?: () => void;
  onSkip?: () => void;
  onBack?: () => void;
}) {
  const t = useT();
  const embedded = variant === 'embedded';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [addressAs, setAddressAs] = useState<AddressAs | ''>('');
  const [interviewFormat, setInterviewFormat] = useState<
    InterviewInvitation['interviewFormat'] | ''
  >('');
  const [date, setDate] = useState('');
  const [hour, setHour] = useState('');
  const [minute, setMinute] = useState('');
  const [meridiem, setMeridiem] = useState<'AM' | 'PM' | ''>('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const touch = (key: string) =>
    setTouched((prev) => (prev[key] ? prev : { ...prev, [key]: true }));

  const nameOk = name.trim() !== '';
  const emailOk = isValidEmail(email);
  const formatOk = interviewFormat !== '';
  const minDate = tomorrowIso();
  const dateOk = isValidFutureDate(date);
  const clock = to24Hour(hour, minute, meridiem);
  const timeOk = clock != null && isWithinInterviewHours(clock);
  const canSubmit = nameOk && emailOk && formatOk && dateOk && timeOk && !submitting;

  const nameBad = Boolean(touched.name) && !nameOk;
  const emailBad = Boolean(touched.email) && email.trim() !== '' && !emailOk;
  const dateBad = Boolean(touched.date) && date !== '' && !dateOk;
  const timeBad =
    (clock != null && !timeOk) ||
    (Boolean(touched.time) && clock == null && Boolean(hour || minute || meridiem));

  const submit = async () => {
    if (!canSubmit || !interviewFormat || !clock) {
      setError(
        !dateOk && date
          ? 'Please pick a date from tomorrow onward.'
          : clock && !timeOk
            ? 'Please pick a time between 8:00 AM and 10:00 PM.'
            : 'Please complete all required fields before submitting.',
      );
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await submitInterviewInvitation({
        preferredName: name.trim(),
        email: email.trim(),
        interviewFormat,
        addressAs: addressAs || undefined,
        preferredDate: date,
        preferredClock: clock,
        // Kept in the older shape so existing reports still group these invites.
        preferredDays: [weekdayOf(date) ?? ''],
        preferredTime: partOfDay(clock),
      });
      setSent(true);
      onSent?.();
    } catch {
      setError('The invitation could not be saved. Please try again.');
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <div className="survey-card iv-sent" role="status">
        <p className="iv-sent__title">{t('Thank you. Your interest was saved.')}</p>
        <p className="na-intro" style={{ margin: 0 }}>
          {t('Your interview interest was saved separately from your survey answers.')}
          {embedded ? ` ${t('You can continue to the next screen when ready.')}` : ''}
        </p>
        {!embedded && onSkip ? (
          <div className="survey-actions iv-actions">
            {onBack ? (
              <button type="button" className="sf-btn sf-btn--secondary" onClick={onBack}>
                {t('Back')}
              </button>
            ) : null}
            <button type="button" className="sf-btn sf-btn--primary" onClick={onSkip}>
              {t('Continue to thank-you page')}
            </button>
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <div className="na-intro">
        <p>{t("Some respondents may be invited to a short follow-up interview about topics from the survey.")}</p>
        <ul className="na-intro__list">
          <li>{t("This form is saved separately from your survey answers and is not used to link them.")}</li>
          <li>{t("Taking part is voluntary.")}</li>
          <li>{t("Sharing your details does not guarantee that you will be selected. Participants are chosen based on the study's needs and the overall survey results.")}</li>
          <li>{t("If you are interested, we will email you before scheduling anything.")}</li>
        </ul>
      </div>
      {embedded ? (
        <p className="na-required-note">{t("Optional. Complete the fields below and save your interest, or continue without them.")}</p>
      ) : (
        <p className="na-required-note">{t("A red asterisk (*) means you need to answer that question before you can continue. You may skip this form and continue.")}</p>
      )}

      <div
        className={
          embedded ? 'interview-invite-fields' : 'survey-questions interview-invite-fields'
        }
      >
        <section className="survey-card iv-group" aria-labelledby="iv-contact-h">
          <h2 className="iv-group__title" id="iv-contact-h">
            {t('1. How can we reach you?')}
          </h2>
          <label className="na-q" htmlFor="interview-name">
            {t('What name should we call you?')} <Req />
          </label>
          <p className="na-hint" id="interview-name-hint">{t('For example, Maria or Santos')}</p>
          <input
            id="interview-name"
            className="na-input"
            type="text"
            autoComplete="nickname"
            name="preferred-name"
            maxLength={80}
            required
            value={name}
            aria-describedby={nameBad ? 'interview-name-hint interview-name-err' : 'interview-name-hint'}
            aria-invalid={nameBad ? true : undefined}
            onBlur={() => touch('name')}
            onChange={(event) => setName(event.target.value)}
          />
          {nameBad ? (
            <p className="na-error" id="interview-name-err" role="alert">
              {t('Please tell us what name to use.')}
            </p>
          ) : null}

          <div className="na-q" id="interview-address-label">
            {t('How would you like us to address you?')} <span className="iv-optional">{t('(optional)')}</span>
          </div>
          <div className="na-radios na-radios--2" role="radiogroup" aria-labelledby="interview-address-label">
            {ADDRESS_OPTIONS.map((option) => (
              <label key={option} className="na-radio">
                <input
                  type="radio"
                  name="interview-address"
                  checked={addressAs === option}
                  onChange={() => setAddressAs(option)}
                />
                <span className="na-dot" aria-hidden="true" />
                <span className="na-radio-copy">
                  <span>{t(option)}</span>
                </span>
              </label>
            ))}
          </div>

          <label className="na-q" htmlFor="interview-email">
            {t('Email address')} <Req />
          </label>
          <p className="na-hint" id="interview-email-hint">{t("Your email is stored separately from your survey answers and is used only to contact you about a possible interview.")}</p>
          <input
            id="interview-email"
            className="na-input"
            type="email"
            autoComplete="email"
            inputMode="email"
            name="email"
            spellCheck={false}
            autoCapitalize="none"
            placeholder="name@example.com"
            value={email}
            aria-describedby={emailBad ? 'interview-email-hint interview-email-err' : 'interview-email-hint'}
            aria-invalid={emailBad ? true : undefined}
            onBlur={() => touch('email')}
            onChange={(event) => setEmail(event.target.value)}
          />
          {emailBad ? (
            <p className="na-error" id="interview-email-err" role="alert">
              {t('Please enter a valid email address, like name@example.com.')}
            </p>
          ) : null}
        </section>

        <section className="survey-card iv-group" aria-labelledby="iv-format-h">
          <h2 className="iv-group__title" id="iv-format-h">
            {t('2. How would you like to meet?')}
          </h2>
          <div className="na-q" id="interview-format-label">
            {t('Preferred interview format')} <Req />
          </div>
          <div className="na-radios" role="radiogroup" aria-labelledby="interview-format-label">
            {FORMATS.map((format) => (
              <label key={format.id} className="na-radio na-radio-wide">
                <input
                  type="radio"
                  name="interview-format"
                  checked={interviewFormat === format.id}
                  onChange={() => setInterviewFormat(format.id)}
                />
                <span className="na-dot" aria-hidden="true" />
                <span className="na-radio-copy">
                  <span>{t(format.label)}</span>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="survey-card iv-group" aria-labelledby="iv-when-h">
          <h2 className="iv-group__title" id="iv-when-h">
            {t('3. When works for you?')}
          </h2>
          <p className="na-hint">{t('This is only a preference. We will email you to confirm before anything is scheduled.')}</p>

          <label className="na-q" htmlFor="preferred-date">
            {t('Preferred interview date')} <Req />
          </label>
          <p className="na-hint" id="preferred-date-hint">
            {t('Tap the field to open a calendar. Earliest date: tomorrow.')}
          </p>
          <input
            id="preferred-date"
            className="na-input na-date"
            type="date"
            name="preferred-date"
            autoComplete="off"
            min={minDate}
            value={date}
            aria-describedby={dateBad ? 'preferred-date-hint preferred-date-err' : 'preferred-date-hint'}
            aria-invalid={dateBad ? true : undefined}
            onBlur={() => touch('date')}
            onChange={(event) => setDate(event.target.value)}
          />
          {dateBad ? (
            <p className="na-error" id="preferred-date-err" role="alert">
              {t('Please pick a date from tomorrow onward.')}
            </p>
          ) : null}

          <div className="na-q iv-when__time" id="preferred-time-label">
            {t('Preferred interview time')} <Req />
          </div>
          <p className="na-hint">{t('Pick an exact start time between 8:00 AM and 10:00 PM.')}</p>
          <div className="na-time" role="group" aria-labelledby="preferred-time-label">
            <select
              className="na-input"
              aria-label={t('Hour')}
              value={hour}
              onBlur={() => touch('time')}
              onChange={(event) => setHour(event.target.value)}
            >
              <option value="" disabled>
                {t('Hour')}
              </option>
              {HOURS_12.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <span className="na-time__sep" aria-hidden="true">
              :
            </span>
            <select
              className="na-input"
              aria-label={t('Minute')}
              value={minute}
              onBlur={() => touch('time')}
              onChange={(event) => setMinute(event.target.value)}
            >
              <option value="" disabled>
                {t('Minute')}
              </option>
              {MINUTES_5.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
            <div className="na-meridiem" role="group" aria-label="AM / PM">
              {(['AM', 'PM'] as const).map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={meridiem === value}
                  onClick={() => {
                    setMeridiem(value);
                    touch('time');
                  }}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>
          {timeBad ? (
            <p className="na-error" role="alert">
              {clock
                ? t('Please pick a time between 8:00 AM and 10:00 PM.')
                : t('Please choose the hour, minutes and AM or PM.')}
            </p>
          ) : null}
          {dateOk && timeOk ? (
            <p className="iv-summary" role="status">
              {t('You chose')} {date} {t('at')} {hour}:{minute} {meridiem}
            </p>
          ) : null}
        </section>
      </div>

      {error ? (
        <p className="na-error" role="alert">
          {t(error)}
        </p>
      ) : null}

      <div
        className={embedded ? 'interview-invite-actions iv-actions' : 'survey-actions iv-actions'}
      >
        {!embedded && onBack ? (
          <button type="button" className="sf-btn sf-btn--secondary" onClick={onBack}>
            {t('Back')}
          </button>
        ) : null}
        {!embedded && onSkip ? (
          <button type="button" className="sf-btn sf-btn--secondary" onClick={onSkip}>
            {t('Skip the interview')}
          </button>
        ) : null}
        <button
          type="button"
          className="sf-btn sf-btn--primary"
          data-loading={submitting || undefined}
          aria-busy={submitting || undefined}
          onClick={submit}
        >
          {t('Save interview interest')}
        </button>
      </div>
      <p className="iv-optout">
        {embedded
          ? t('Not interested? Leave these fields empty and continue. Your survey is not affected.')
          : t('Not interested? Choose "Skip the interview". Your survey is not affected.')}
      </p>
    </>
  );
}
