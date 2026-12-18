import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-4xl font-semibold text-ivory-50">This page is not on the map.</h1>
      <p className="mt-3 text-ivory-300/80">Check the address, or pick a festival to continue.</p>
      <Link to="/festivals" className="btn-gold mt-6">Choose a festival</Link>
    </section>
  );
}
