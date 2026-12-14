import { Link, Outlet } from 'react-router-dom';
import wordmarkUrl from '../../assets/design/torgny-wordmark.svg';

/** Page shell with semantic landmarks and a skip link (NFR4). */
export function Layout() {
  return (
    <>
      <a className="skip-link" href="#main" data-testid="skip-link">
        Hoppa till innehållet
      </a>
      <header className="site-header">
        <Link to="/" className="site-header__home" data-testid="home-link">
          <img className="site-header__wordmark" src={wordmarkUrl} alt="Torgny – till startsidan" />
        </Link>
      </header>
      <main id="main" className="site-main" tabIndex={-1}>
        <Outlet />
      </main>
    </>
  );
}
