import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar.jsx';
import Footer from '../components/Footer.jsx';

export default function NotFound({ settings }) {
  return (
    <div className="not-found-page">
      <Navbar />
      <main className="not-found-page__main">
        <p className="not-found-page__eyebrow">Error 404</p>
        <h1 className="not-found-page__title">This Room Is Empty</h1>
        <p className="not-found-page__copy">
          The exhibition room or artwork you are looking for could not be found
          or is no longer on public display.
        </p>
        <Link to="/" className="btn-editorial">
          Return to Collection
        </Link>
      </main>
      <Footer settings={settings} />
    </div>
  );
}
