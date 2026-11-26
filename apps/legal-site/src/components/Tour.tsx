import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Mail } from "lucide-react";
import { Phone } from "./Phone";
import { AppleLogo, Reveal } from "./Blocks";
import { APP_STORE_URL, SUPPORT_EMAIL, type Screen } from "../site";

type Stop = { screen: Screen; label: string; caption: string; alt: string };

/** The four pillars of the core player experience, in the order they build on each other. */
const STOPS: Stop[] = [
  {
    screen: "live-scoring",
    label: "Score",
    caption: "Fast scoring built for the table.",
    alt: "Live scoring mid-frame: the break, points on the table and the ball on",
  },
  {
    screen: "routine",
    label: "Practice",
    caption: "Practice with a point to it.",
    alt: "A routine drawn on the table, with its setup written out",
  },
  {
    screen: "stats",
    label: "Stats",
    caption: "The numbers that actually matter.",
    alt: "The stats screen: this week, form and practice rhythm",
  },
  {
    screen: "ai-coach",
    label: "Snookered Coach",
    caption: "Your game, turned into feedback you can act on.",
    alt: "A coaching report: technique, what went well and what to work on",
  },
];

/** Inside the app: one big screen at a time, picked from the labels beside it. */
export function AppTour() {
  const [active, setActive] = useState(0);
  const stop = STOPS[active];

  return (
    <section className="section tour dark" id="inside">
      <div className="wrap">
        <Reveal className="section-head split">
          <div>
            <p className="eyebrow">Core player experience</p>
            <h2 className="display-l">Built for the table, not a spreadsheet.</h2>
          </div>
          <p className="lead">Every screen is one-handed, dark, and quick enough to use between shots.</p>
        </Reveal>

        <div className="tour-grid">
          <div className="tour-stage">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={stop.screen}
                initial={{ opacity: 0, y: 18, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -14, scale: 0.985, transition: { duration: 0.18 } }}
                transition={{ type: "spring", duration: 0.5, bounce: 0 }}
              >
                <Phone screen={stop.screen} alt={stop.alt} sizes="(max-width: 900px) 72vw, 300px" eager={active === 0} />
              </motion.div>
            </AnimatePresence>
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={stop.caption}
                className="tour-caption"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15 } }}
                transition={{ duration: 0.3 }}
              >
                {stop.caption}
              </motion.p>
            </AnimatePresence>
          </div>

          <div className="tour-steps" role="tablist" aria-label="Screens from the app">
            {STOPS.map((item, index) => (
              <button
                key={item.screen}
                type="button"
                role="tab"
                id={`tour-tab-${index}`}
                aria-selected={index === active}
                className={`tour-step ${index === active ? "on" : ""}`}
                onClick={() => setActive(index)}
              >
                <span className="tour-step-label">{item.label}</span>
                <span className="tour-step-caption">{item.caption}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

const LOOP = [
  { step: "Play", body: "Score your matches and track every frame." },
  { step: "Analyse", body: "See what the numbers say about your game." },
  { step: "Practise", body: "Build routines around what you need to improve." },
  { step: "Improve", body: "Get feedback from your own game with Snookered Coach." },
  { step: "Play again", body: "See whether the work is actually paying off." },
];

/** The loop the whole app runs on: what happens in matches feeds what you do in practice. */
export function CoreLoop() {
  return (
    <section className="section tight loop-section">
      <div className="wrap">
        <Reveal className="section-head split">
          <div>
            <p className="eyebrow">The Snookered approach</p>
            <h2 className="display-l">Play. Analyse. Practise. Improve.</h2>
          </div>
          <p className="lead">Everything in Snookered feeds the same loop: what happens in your matches shapes your practice, and practice changes your next match.</p>
        </Reveal>
        <ol className="loop">
          {LOOP.map((item, index) => (
            <Reveal key={item.step} delay={index * 0.05} className="loop-step">
              <span className="loop-number num">{index + 1}</span>
              <h3>{item.step}</h3>
              <p>{item.body}</p>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/**
 * Where to get the app, now it is out: the App Store badge, and the way in for Android players while
 * the Play Store version waits on its 12 testers. Kept under its old name and the #launch anchor so
 * every page and link that pointed at the sign-up still lands here.
 */
export function LaunchList() {
  return (
    <section className="section launch-section" id="launch">
      <div className="wrap">
        <Reveal className="launch dark">
          <div className="launch-copy">
            <p className="eyebrow">Out now on iPhone</p>
            <h2 className="display-l">Your next session starts here.</h2>
            <p className="lead">
              Matches, practice, coaching, your club - Snookered brings it all together. Free to download, and every
              routine, guide and the Pro Tour stay free for everyone.
            </p>
          </div>
          <div className="launch-get">
            <a className="store on-dark" href={APP_STORE_URL} aria-label="Download on the App Store">
              <AppleLogo />
              <span>
                <small>Download on</small>{" "}the App Store
              </span>
            </a>
            <p className="launch-note">
              <Mail aria-hidden="true" strokeWidth={1.75} />
              <span>
                On Android? We're getting Snookered onto Google Play and need testers. Email{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> to try it early.
              </span>
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
