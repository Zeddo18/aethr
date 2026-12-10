import Link from "next/link";

export const metadata = {
  title: "Privacy notice · AETHR",
  description: "How AETHR handles account, nutrition, fitness, wellness and optional location information.",
};

export default function PrivacyNoticePage() {
  return (
    <main
      className="mx-auto min-h-dvh max-w-3xl space-y-8 px-5 py-10 text-ink"
      style={{
        paddingTop: "max(2.5rem, env(safe-area-inset-top))",
        paddingBottom: "max(2.5rem, env(safe-area-inset-bottom))",
      }}
    >
      <header className="space-y-3">
        <Link href="/login" className="btn-ghost -ml-3 w-fit text-accent">
          Back to sign in
        </Link>
        <p className="text-sm text-muted">Last updated: December 7, 2026</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight">AETHR Privacy Notice</h1>
        <p className="text-sm leading-6 text-muted">
          This notice describes the current AETHR app implementation and the known staging setup.
          It is a plain-language product disclosure, not a promise that every release control is enabled
          or a certification of legal compliance.
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">1. Information AETHR handles</h2>
        <p className="text-sm leading-6 text-muted">
          AETHR stores information you enter or choose to save so you can use your account and review
          your own records. Depending on the features you use, this can include:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
          <li><strong>Account information:</strong> email address and authentication details handled by Supabase Auth.</li>
          <li><strong>Profile information:</strong> name, date of birth, sex, height, weight, activity level, selected goal and measurement units. Optional fields may be left blank.</li>
          <li><strong>Nutrition records:</strong> meal dates and types, food names, quantities, calories and nutrient values, saved foods and recipes.</li>
          <li><strong>Fitness records:</strong> exercises, workout templates, workout sessions, sets, activity type, start time, duration, distance and notes.</li>
          <li><strong>Optional location records:</strong> GPS coordinates and timestamps for route points when you start foreground GPS tracking and choose to save that activity.</li>
          <li><strong>Wellness records:</strong> optional sleep start/end times, energy and rest descriptions, activity feelings and notes.</li>
          <li><strong>Reminder preferences:</strong> whether an in-app reminder is enabled, its time and its type.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">2. How information is used</h2>
        <p className="text-sm leading-6 text-muted">
          AETHR uses saved information to provide the features you request: account access, personal
          food and workout history, progress summaries, wellness entries, activity routes, reminders,
          data export and account controls. Information is also processed to protect the service,
          authenticate requests and enforce AI request limits.
        </p>
        <p className="text-sm leading-6 text-muted">
          AI meal suggestions are estimates. You are shown the proposed foods and nutrition information
          for review; the app requires you to review and confirm a meal before it is saved as a meal entry.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">3. AI features and other service providers</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
          <li><strong>Supabase:</strong> provides account authentication and the database where AETHR account records are stored.</li>
          <li><strong>Vercel:</strong> hosts the AETHR web application and deployment. Hosting infrastructure may process technical request and diagnostic information.</li>
          <li><strong>OpenAI:</strong> when you request AI meal analysis, AETHR sends the meal description and any selected food photo to the OpenAI API. When you request voice transcription, AETHR sends the recording to the transcription API. When you ask the Nutrition Coach, Workout Coach, Run Coach, Recovery Coach or Progress Coach a question, the question is sent to the OpenAI API. If you explicitly opt in for that request, AETHR also sends up to 40 food diary entries from the last seven days, limited to dates, meal types, food names, portions and logged nutrition values, or up to 12 workout sessions and 80 logged sets from the last 14 days, limited to workout titles, dates, completion status, exercise names, sets, reps and weights, or up to 20 activity summaries from the last 14 days, limited to activity type, source, date, duration, distance and derived pace, or up to 14 recovery journal summaries from the last 14 days, limited to date, derived sleep duration, energy, rest feeling and activity feeling. All forms of history sharing are off by default. Progress Coach aggregates weekly counts on the server before sending them; raw diary and workout rows are not sent. Coaches do not save chat history in AETHR. If you opt in to Progress Coach context, AETHR aggregates weekly counts on the server before sending them; raw diary and workout rows are not sent. Do not include information you do not want processed by that provider.</li>
          <li><strong>Open Food Facts:</strong> food search sends the search term, barcode lookup sends the barcode, and AI meal analysis may send the identified food names for nutrition lookup.</li>
        </ul>
        <p className="text-sm leading-6 text-muted">
          The current app code does not save the uploaded AI photo or voice recording as a separate
          AETHR account file. Nutrition Coach questions and responses are not stored as chat history by
          AETHR, although the request is processed by OpenAI under the provider's own terms and retention
          practices. If you confirm a meal, the food and nutrition details you save become
          part of your AETHR records. Each provider handles information under its own terms and
          retention practices. AETHR does not set or guarantee those providers' retention periods.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">4. Location and device permissions</h2>
        <p className="text-sm leading-6 text-muted">
          GPS is optional. The run and walk tracker requests browser location access only after you
          start a GPS session. Tracking is foreground-only; AETHR does not implement background
          tracking while the browser is closed or the phone is locked. A route is sent to AETHR and
          stored with the activity only when you choose to save it. You can deny location access and
          enter an activity manually.
        </p>
        <p className="text-sm leading-6 text-muted">
          Camera and microphone access are requested only when you choose the related food-photo or
          voice features. You can use manual food entry instead.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">5. Access and security</h2>
        <p className="text-sm leading-6 text-muted">
          AETHR requires sign-in for private app pages and uses account-scoped database policies.
          The dedicated staging environment passed two-account read and write-isolation checks across
          the 13 application data tables. These controls reduce access risk but cannot guarantee that
          every security incident or unauthorized access is impossible. Service providers and people
          with authorized infrastructure administration access may process information as needed to
          operate, secure or maintain the service.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">6. Export, deletion and retention limits</h2>
        <p className="text-sm leading-6 text-muted">
          The Account and privacy section includes a JSON export for the 13 AETHR application data
          tables. It does not include authentication credentials, internal AI quota counters, provider
          logs or infrastructure backups. Keep an exported file secure because it may contain personal
          records and precise route coordinates.
        </p>
        <p className="text-sm leading-6 text-muted">
          Saved AETHR records do not currently have an automatic app-level retention schedule. Provider
          logs and system backups may have separate retention periods. Deleting an account in AETHR
          does not let the app promise immediate removal from every provider log or backup.
        </p>
        <p className="text-sm leading-6 text-muted">
          <strong>Current staging limitation:</strong> account deletion is not enabled on the AETHR
          staging deployment because its required server-only Supabase administrator key is not
          configured. The deletion endpoint fails closed with HTTP 503 and does not delete the account.
          Do not rely on the staging delete control until the operator has configured and tested it
          using disposable staging accounts.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">7. Your choices</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
          <li>Leave optional profile fields blank or update them in Profile.</li>
          <li>Use manual food entry instead of AI, photos or voice transcription.</li>
          <li>Use any coach without sharing history, or leave the optional history-sharing checkbox off.</li>
          <li>Deny camera, microphone or location permissions; manual alternatives remain available for the related features.</li>
          <li>Keep in-app reminders turned off or change their preferences in Settings.</li>
          <li>Request a JSON copy from Settings → Account and privacy.</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-xl font-semibold">8. Age eligibility and contact</h2>
        <p className="text-sm leading-6 text-muted">
          The current registration flow does not enforce a minimum age or provide a guardian-consent
          workflow. The app operator must define age eligibility and any required consent safeguards
          before opening registration publicly. Do not assume that this staging app has been approved
          for use by children.
        </p>
        <p className="text-sm leading-6 text-muted">
          A dedicated privacy contact address has not yet been published in the app. The operator must
          add a monitored contact channel and complete a privacy and retention review before public
          launch. Do not send passwords, private health details or GPS records through public issue
          trackers.
        </p>
      </section>

      <footer className="border-t border-line pt-5 text-sm text-muted">
        This notice should be reviewed whenever AETHR's features, providers, deployment settings or
        data practices change. It does not replace a jurisdiction-specific legal review.
        <div className="mt-4">
          <Link href="/login" className="inline-flex min-h-6 items-center font-medium text-accent underline-offset-4 hover:underline">
            Return to sign in
          </Link>
        </div>
      </footer>
    </main>
  );
}
