/** Applies the saved black and white choice before first paint (no flash). Mirrors the theme script in app/layout.tsx. */
const PREPAINT = `(function(){try{var c=null;try{c=localStorage.getItem('recares.survey.contrast');}catch(e){}if(c!=='mono'&&c!=='color'){c=window.matchMedia&&window.matchMedia('(prefers-contrast: more)').matches?'mono':'color';}if(c==='mono')document.documentElement.setAttribute('data-sx-contrast','mono');else document.documentElement.removeAttribute('data-sx-contrast');}catch(e){}})();`;

export default function SurveyLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PREPAINT }} />
      {children}
    </>
  );
}
