import { Link, useLocation } from 'react-router-dom';

export default function Header() {
  const loc = useLocation();

  return (
    <header className="bg-white border-b border-brand-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-brand-700 text-lg">
          <span className="text-2xl">✍️</span>
          Ad Copy Editor
        </Link>
        <nav className="flex items-center gap-1">
          <Link
            to="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              loc.pathname === '/' ? 'bg-brand-100 text-brand-700 border border-brand-200' : 'text-gray-600 hover:text-brand-700 hover:bg-brand-50'
            }`}
          >
            Copy Library
          </Link>
          <Link
            to="/new"
            className="btn-primary ml-2"
          >
            + New Task
          </Link>
          <a
            href="/settings"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-1 p-2 rounded-lg transition-colors text-gray-500 hover:text-brand-700"
            title="Settings"
          >
            ⚙️
          </a>
        </nav>
      </div>
    </header>
  );
}
