import { useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getRoleDashboard } from '../utils/roles';
import { MatchTile } from '../components/common/MatchTile';
import { Button } from '../components/common/Button';

const EXAMPLE_CHIPS = [
  'React',
  'JavaScript',
  'Tailwind CSS',
  'HTML',
  'GitHub synced',
  'Internship',
];

const MARQUEE_ITEMS = [
  'React',
  'Node.js',
  'Python',
  'Docker',
  'PostgreSQL',
  'TypeScript',
];

const PauseIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
    <rect x="3" y="2" width="3" height="10" rx="1" fill="currentColor" />
    <rect x="8" y="2" width="3" height="10" rx="1" fill="currentColor" />
  </svg>
);

const PlayIcon = () => (
  <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true" className="shrink-0">
    <path d="M3.5 2.2l8 4.8-8 4.8z" fill="currentColor" />
  </svg>
);

export function Landing() {
  const { isAuthenticated, role } = useAuth();
  const [selected, setSelected] = useState([
    true,
    true,
    false,
    false,
    true,
    false,
  ]);
  const [marqueePaused, setMarqueePaused] = useState(false);

  // Illustrative landing-only example calculation for the clearly labelled "Example" tile
  const skillsMatched = selected.slice(0, 4).filter(Boolean).length;
  const skillsPct = skillsMatched * 25;
  const githubPct = selected[4] ? 100 : 0;
  const availabilityPct = selected[5] ? 100 : 0;
  const exampleScore =
    skillsMatched * 15 + (selected[4] ? 25 : 0) + (selected[5] ? 15 : 0);

  const exampleBreakdown = {
    skills: { score: skillsPct, applicable: true },
    github: { score: githubPct, applicable: true },
    availability: { score: availabilityPct, applicable: true },
  };

  const toggleChip = (idx) => {
    setSelected((prev) => prev.map((val, j) => (j === idx ? !val : val)));
  };

  const marqueeSet = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div className="flex flex-col w-full overflow-x-clip">
      {/* Dark Hero Section matching design-reference/Landing.html */}
      <section className="w-full bg-[#0e0e10] text-white overflow-x-clip">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 lg:px-12 pt-6 pb-12 sm:pt-8 sm:pb-16 flex flex-col gap-6 sm:gap-7">
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center self-start px-3 py-1 rounded-[40px] border border-[#5b97ff]/60 bg-[#0055ff]/15 font-mono text-xs text-[#5b97ff]">
              Example
            </span>
            <h1 className="font-display text-[clamp(48px,8.5vw,116px)] font-extrabold tracking-[-0.045em] leading-[0.94] text-white">
              Skills over
              <br />
              resumes.
            </h1>
          </div>

          <div className="flex flex-col lg:flex-row items-start lg:items-center gap-8 lg:gap-14">
            {/* Left: Interactive Example Chips & Score */}
            <div className="flex-1 flex flex-col gap-4 sm:gap-5 w-full max-w-[540px]">
              <p className="font-body text-[17px] sm:text-[19px] text-[#e4e4e7]">
                Tap what you’ve built. Watch the example match fill up.
              </p>

              <div
                className="flex flex-wrap gap-2"
                role="group"
                aria-label="Example skill chips"
              >
                {EXAMPLE_CHIPS.map((chip, idx) => {
                  const isPressed = selected[idx];
                  return (
                    <button
                      key={chip}
                      type="button"
                      aria-pressed={isPressed}
                      onClick={() => toggleChip(idx)}
                      className={`inline-flex items-center justify-center min-h-[44px] px-4 rounded-[40px] border-[1.5px] font-display font-semibold text-[14px] sm:text-[15px] transition-colors cursor-pointer ${
                        isPressed
                          ? 'bg-white text-[#121212] border-white'
                          : 'bg-transparent text-white border-white/60 hover:border-white'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>

              <div
                className="flex flex-wrap items-baseline gap-3"
                aria-live="polite"
              >
                <span className="font-display text-[clamp(76px,11vw,144px)] font-extrabold tracking-[-0.045em] leading-[0.88] text-white tabular-nums">
                  {exampleScore}
                </span>
                <span className="font-display text-[26px] sm:text-[38px] font-extrabold tracking-[-0.03em] text-[#5b97ff]">
                  % match
                </span>
              </div>

              <p className="font-mono text-xs text-[#aaaaaa]">
                Example role: frontend intern. Skills 60, GitHub languages 25,
                availability 15.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                {isAuthenticated ? (
                  <Button
                    to={getRoleDashboard(role)}
                    tone="dark"
                    variant="primary"
                    size="lg"
                  >
                    Go to dashboard
                  </Button>
                ) : (
                  <>
                    <Button
                      to="/register"
                      tone="dark"
                      variant="primary"
                      size="lg"
                    >
                      Get your real score
                    </Button>
                    <Button to="/login" tone="dark" variant="outline" size="lg">
                      Log in
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Right: Giant Floating Liquid Match Tile */}
            <div className="flex-1 w-full flex justify-center lg:justify-end">
              <MatchTile
                score={exampleScore}
                breakdown={exampleBreakdown}
                size="100%"
                variant="hero"
                className="max-w-[300px] sm:max-w-[360px] lg:max-w-[400px] w-full"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Marquee Ticker Band with Pause Button */}
      <section className="w-full bg-[#f9f9f9] border-b-[1.5px] border-[#121212] py-5 overflow-hidden">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 flex items-center gap-4">
          <button
            type="button"
            aria-pressed={marqueePaused}
            onClick={() => setMarqueePaused((p) => !p)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[40px] border-[1.5px] border-[#121212] bg-white text-[#121212] font-mono text-xs shrink-0 hover:bg-[#f3f3f3] transition-colors cursor-pointer"
          >
            {marqueePaused ? <PlayIcon /> : <PauseIcon />}
            <span>{marqueePaused ? 'Play' : 'Pause'}</span>
          </button>

          <div className="flex-1 overflow-hidden">
            <div
              className="tm-marquee font-display text-[36px] sm:text-[52px] font-extrabold tracking-[-0.04em] leading-none text-[#121212]"
              aria-hidden="true"
              style={
                marqueePaused ? { animationPlayState: 'paused' } : undefined
              }
            >
              {marqueeSet.map((item, idx) => (
                <span key={`${item}-${idx}`} className="inline-flex items-center gap-10">
                  <span>{item}</span>
                  <span className="text-[#0055ff] text-[24px] sm:text-[32px]">●</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Three Editorial Rows */}
      <section className="max-w-[1184px] w-full mx-auto px-4 sm:px-8 lg:px-12 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8 py-8 border-b-[1.5px] border-[#121212]">
          <h2 className="font-display text-[clamp(36px,5.5vw,72px)] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212] flex-1">
            Show your work.
          </h2>
          <p className="font-body text-[17px] sm:text-[18px] text-[#595959] md:max-w-[360px]">
            Add your skills and sync your public GitHub activity.
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8 py-8 border-b-[1.5px] border-[#121212]">
          <h2 className="font-display text-[clamp(36px,5.5vw,72px)] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212] flex-1">
            See the why.
          </h2>
          <p className="font-body text-[17px] sm:text-[18px] text-[#595959] md:max-w-[360px]">
            Every score shows what matched and what is missing.
          </p>
        </div>

        <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8 py-8 border-b-[1.5px] border-[#121212]">
          <h2 className="font-display text-[clamp(36px,5.5vw,72px)] font-extrabold tracking-[-0.045em] leading-[0.95] text-[#121212] flex-1">
            Get the chat.
          </h2>
          <p className="font-body text-[17px] sm:text-[18px] text-[#595959] md:max-w-[360px]">
            When an approved recruiter shortlists you, the conversation opens.
          </p>
        </div>
      </section>

      {/* Dark Closing Band */}
      <section className="w-full bg-[#0e0e10] text-white pt-14 sm:pt-20 pb-6 px-4 sm:px-8 text-center overflow-hidden">
        <div className="max-w-[960px] mx-auto flex flex-col items-center gap-6">
          <h2 className="font-display text-[clamp(36px,6vw,80px)] font-extrabold tracking-[-0.045em] leading-[0.95] text-white">
            Hiring builders?
          </h2>
          <Button
            to={
              isAuthenticated && role === 'recruiter'
                ? '/recruiter/openings/new'
                : '/register'
            }
            state={
              !isAuthenticated ? { defaultRole: 'recruiter' } : undefined
            }
            tone="dark"
            variant="primary"
            size="lg"
          >
            Post an opening
          </Button>
        </div>

        <p
          className="font-display font-extrabold tracking-[-0.05em] leading-[0.85] text-[13.5vw] text-white select-none mt-10 sm:mt-14"
          aria-hidden="true"
        >
          talentmatch
        </p>
      </section>
    </div>
  );
}

export default Landing;
