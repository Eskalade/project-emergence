import { EconomyView } from './EconomyView';
import { ThemeSelector } from './theme';

export function App() {
  return (
    <div className="app">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="app-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            ◌
          </span>
          <div>
            <h1>EMERGENCE</h1>
            <p className="eyebrow">A civilisation in the making</p>
          </div>
        </div>
        <ThemeSelector />
        <span className="badge">Campaign</span>
      </header>
      <main id="main" tabIndex={-1}>
        <EconomyView />
      </main>
    </div>
  );
}
