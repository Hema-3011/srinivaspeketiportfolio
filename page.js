import { Fraunces, Space_Grotesk } from 'next/font/google';
import VideoIntro from '../components/VideoIntro';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  weight: ['400', '500', '600'],
  style: ['normal', 'italic'],
});

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
  weight: ['400', '500'],
});

export default function Page() {
  return (
    <main className={`${fraunces.variable} ${spaceGrotesk.variable}`}>
      <VideoIntro
        name={{ first: 'Ariel', last: 'Moreno' }}
        tagline="Director · Motion Designer · Storyteller"
        subtitle="I build cinematic identities for brands and creators — where performance, motion, and story meet on screen."
        nextSectionId="work"
      />

      {/* Next section the scroll indicator targets */}
      <section id="work" style={{ minHeight: '100vh', background: '#0a0a0c' }}>
        {/* Your portfolio work grid / case studies go here */}
      </section>
    </main>
  );
}
