import { useState } from 'react';
import { eras } from '../content/eras';
import { EconomyView } from './EconomyView';

const views = [
  'Economy',
  'Overview',
  'Policies',
  'Research',
  'Journal',
] as const;
type View = (typeof views)[number];

const descriptions: Record<View, { title: string; text: string }> = {
  Economy: {
    title: 'The colony economy',
    text: 'Manage nutrients, energy, biomass and insight. Buy structures, allocate your population and unlock policies.',
  },
  Overview: {
    title: 'From first life to the stars',
    text: 'Build a living economy. Shape its behaviour. Guide it into a civilisation.',
  },
  Policies: {
    title: 'Shape how life responds',
    text: 'Policies will connect growth, exploration, reserves and cooperation. Discover upgrades and combine their effects.',
  },
  Research: {
    title: 'Discover new possibilities',
    text: 'Research will connect biological capabilities to institutions, industry and spaceflight.',
  },
  Journal: {
    title: 'A history that stays with you',
    text: 'Discoveries and breakthroughs will record the development of your civilisation, with science notes alongside its story.',
  },
};

export function App() {
  const [view, setView] = useState<View>('Economy');
  const description = descriptions[view];

  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header>
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ◌
          </span>
          <div>
            <p className="eyebrow">A civilisation in the making</p>
            <h1>Project Emergence</h1>
          </div>
        </div>
        <span className="badge">Early development</span>
      </header>
      <div className="workspace">
        <nav aria-label="Main navigation">
          {views.map((item, index) => (
            <button
              key={item}
              aria-current={view === item ? 'page' : undefined}
              onClick={() => setView(item)}
            >
              <span aria-hidden="true">0{index + 1}</span>
              {item}
            </button>
          ))}
          <p className="nav-note">
            Evolution. Civilisation.
            <br />
            Technology. Space.
          </p>
        </nav>
        <main id="main" tabIndex={-1}>
          <p className="eyebrow">The beginning of something larger</p>
          <h2>{description.title}</h2>
          <p className="intro">{description.text}</p>
          <section className="notice" aria-label="Build status">
            <span className="status-dot" aria-hidden="true" />
            <div>
              <strong>The colony economy is playable.</strong>
              <p>
                Use the Economy tab to manage resources, buy structures,
                allocate your population and unlock policies. Overview,
                Policies, Research and Journal are coming next.
              </p>
            </div>
          </section>
          {view === 'Economy' && <EconomyView />}
          {view === 'Overview' && (
            <section aria-labelledby="journey-heading">
              <h3 id="journey-heading">Your civilisation’s journey</h3>
              <ol className="era-list">
                {eras.map((era, index) => (
                  <li key={era.id}>
                    <span className="era-number" aria-hidden="true">
                      0{index + 1}
                    </span>
                    <div>
                      <h4>{era.name}</h4>
                      <p>{era.detail}</p>
                    </div>
                    <span className="era-state">Planned</span>
                  </li>
                ))}
              </ol>
            </section>
          )}
          <footer>Keep what you build. Discover what comes next.</footer>
        </main>
      </div>
    </div>
  );
}
