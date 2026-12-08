import { NavLink, Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <header className="site-nav">
      <Link to="/" className="site-nav__brand">
        RENUKAPPA&apos;S ART
      </Link>
      <nav aria-label="Primary navigation">
        <ul className="site-nav__links">
          <li>
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `site-nav__link${isActive ? ' is-active' : ''}`
              }
            >
              COLLECTION
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/about"
              className={({ isActive }) =>
                `site-nav__link${isActive ? ' is-active' : ''}`
              }
            >
              ABOUT
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/help"
              className={({ isActive }) =>
                `site-nav__link${isActive ? ' is-active' : ''}`
              }
            >
              HELP
            </NavLink>
          </li>
        </ul>
      </nav>
    </header>
  );
}
