import type { Metadata } from 'next';
import { Lato, Poppins } from 'next/font/google';
import { AuthProvider } from '@/lib/auth/AuthProvider';
import { ThemeProvider } from '@/lib/theme/ThemeProvider';
import '@fontsource/open-sauce-one/400.css';
import '@fontsource/open-sauce-one/700.css';
import '@/styles/globals.css';
import '@/styles/survey-palette.css';
import '@/styles/inquiries.css';
import '@/styles/workspace-ui.css';
import '@/styles/members.css';
import '@/styles/survey-control.css';
import '@/styles/reviews.css';
import '@/styles/admin-polish.css';
import '@/styles/analytics-polish.css';
import '@/styles/admin-motion.css';
import '@/styles/survey-ux-shell.css';
import '@/styles/survey-ux-fields.css';
import '@/styles/survey-ux-finish.css';
import '@/styles/survey-ux-progress.css';
import '@/styles/survey-ux-display.css';
import '@/styles/admin-theme.css';
import '@/styles/admin-screens/dashboard.css';
import '@/styles/admin-screens/analytics.css';
import '@/styles/admin-screens/responses.css';
import '@/styles/admin-screens/interviews.css';
import '@/styles/admin-screens/notes.css';
import '@/styles/admin-screens/reviews.css';
import '@/styles/admin-screens/members.css';
import '@/styles/admin-screens/inquiries.css';
import '@/styles/admin-screens/survey-control.css';
import '@/styles/admin-screens/login.css';
import '@/styles/admin-screens/signup.css';
import '@/styles/admin-screens/gates.css';
import '@/styles/auth-scene.css';
import '@/styles/admin-controls.css';

const lato = Lato({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-lato',
  display: 'swap',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-poppins',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'ReCARES Survey',
    template: '%s · ReCARES Survey',
  },
  applicationName: 'ReCARES Survey',
  description:
    'Community needs assessment survey for residents of Camella Homes Lipa, Lipa City.',
  metadataBase: new URL('https://recares-survey.web.app'),
  openGraph: {
    type: 'website',
    siteName: 'ReCARES Survey',
    title: 'ReCARES Survey',
    description:
      'Community needs assessment survey for residents of Camella Homes Lipa, Lipa City.',
    url: '/',
    images: [
      {
        url: '/images/og-thumbnail.jpg?v=2',
        width: 1200,
        height: 630,
        alt: 'Needs Assessment Survey for residents of Camella Homes Lipa. Tell us which concerns matter most to you.',
      },
    ],
  },
  twitter: { card: 'summary_large_image', images: ['/images/og-thumbnail.jpg?v=2'] },
  icons: {
    icon: [
      { url: '/images/ReCARES-LOGO_SVG/recares-icon.svg', type: 'image/svg+xml', sizes: 'any' },
      { url: '/favicon_io/favicon.ico' },
      { url: '/favicon_io/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon_io/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [{ url: '/favicon_io/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
    other: [
      {
        rel: 'icon',
        url: '/favicon_io/android-chrome-192x192.png',
        sizes: '192x192',
        type: 'image/png',
      },
      {
        rel: 'icon',
        url: '/favicon_io/android-chrome-512x512.png',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  },
  manifest: '/favicon_io/site.webmanifest',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" className={`${lato.variable} ${poppins.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){var t=null;try{var c=localStorage.getItem('recares-theme-choice');if(c==='dark'||c==='light')t=c;}catch(e){}if(!t){try{t=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}catch(e){t='light';}}document.documentElement.setAttribute('data-theme',t);})();`,
          }}
        />
      </head>
      <body>
        <ThemeProvider>
          <AuthProvider>{children}</AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
