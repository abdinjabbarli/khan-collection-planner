import { AppHeader } from './components/AppHeader';
import { CollectionsPanel } from './components/CollectionsPanel';
import { ColourStudio } from './components/ColourStudio';
import { DataPanel } from './components/DataPanel';
import { ProductsOverview } from './components/ProductsOverview';
import { DataScopeNotice } from './components/DataScopeNotice';
import { ProfileSection } from './components/ProfileSection';
import { StorageNotice } from './components/StorageNotice';
import { useStore } from './components/useStore';
import welcome from './content/welcome.json';
import { validateWelcome } from './content/welcomeSchema';
import { SiteFooter } from './pages/PageShell';

// Editable through the Agent Console (super admin, approval required). Rendered as plain text only.
const checkedWelcome = validateWelcome(welcome);
const WELCOME = checkedWelcome.ok ? checkedWelcome.value : { headline: 'Welcome', message: '' };

export default function App() {
  const { store, data, persistence } = useStore();
  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <AppHeader />
      <StorageNotice status={persistence} />
      <main id="main-content" tabIndex={-1} className="container stack">
        <section className="stack" aria-labelledby="welcome-title">
          <h2 id="welcome-title">{WELCOME.headline}</h2>
          {WELCOME.message && <p className="welcome-message">{WELCOME.message}</p>}
          <p>
            Group your product ideas into collections. Add products with a name, type, colour and design notes,
            move them between collections, and change their status (Idea, Design, Sample, Ready) with a quick
            selector. Filter all your products by collection, type and status from the overview. Use the Colour Studio to generate a five-colour palette from a seed colour and save it to a collection. Optional, clearly labelled demo data can be added or removed at any time. Your planner data stays in this
            browser only. Signing in (Google or email) is optional and only adds a cloud-saved profile.
          </p>
        </section>
        <ProfileSection />
        <DataScopeNotice />
        {data.onboarded && <CollectionsPanel store={store} data={data} />}
        {data.onboarded && <ColourStudio store={store} data={data} />}
        {data.onboarded && <ProductsOverview store={store} data={data} />}
        <DataPanel store={store} data={data} />
      </main>
      <SiteFooter />
    </>
  );
}
