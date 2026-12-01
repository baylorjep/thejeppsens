'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown } from 'lucide-react';

export default function Header() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMiniGamesOpen, setIsMiniGamesOpen] = useState(false);
  const pathname = usePathname();

  const navigation = [
    { name: 'Travel', href: '/travel' },
    { name: 'Vinyl', href: '/vinyl' },
    { name: 'Food', href: '/restaurants' },
    { name: 'Movies', href: '/movies' },
  ];

  const miniGames = [
    { name: 'Cliplash', href: 'https://scene-it-baylor.vercel.app/host', external: true },
    { name: 'Movie Trivia', href: 'https://scene-it-baylor.vercel.app/host', external: true },
    { name: 'Bank', href: '/bank' },
    { name: 'Bracket', href: '/bracket' },
    { name: 'Keep 4', href: '/keep4' },
    { name: 'Deal or No Deal', href: 'https://ballornoball.vercel.app', external: true }
  ];

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element;
      if (!target.closest('.mini-games-dropdown')) {
        setIsMiniGamesOpen(false);
      }
    };

    if (isMiniGamesOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isMiniGamesOpen]);

  return (
    <header className="bg-white/95 border-b border-gray-200 sticky top-0 z-50 backdrop-blur">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center space-x-2">
            <div className="text-lg font-semibold tracking-tight text-gray-900">Baylor & Isabel</div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex space-x-8">
            {/* Games Dropdown — first */}
            <div className="relative mini-games-dropdown">
              <button
                onClick={() => setIsMiniGamesOpen(!isMiniGamesOpen)}
                className={`px-3 py-2 text-sm font-medium transition-colors flex items-center space-x-1 ${
                  pathname === '/bracket' || pathname === '/keep4'
                    ? 'text-gray-900 border-b-2 border-gray-900'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                <span>Games</span>
                <ChevronDown className={`h-4 w-4 transition-transform ${isMiniGamesOpen ? 'rotate-180' : ''}`} />
              </button>

              {isMiniGamesOpen && (
                <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  {miniGames.map((game) => {
                    const className = `block px-4 py-2 text-sm transition-colors ${
                      pathname === game.href
                        ? 'text-gray-900 bg-gray-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`;

                    return game.external ? (
                      <a
                        key={game.name}
                        href={game.href}
                        target="_blank"
                        rel="noreferrer"
                        className={className}
                        onClick={() => setIsMiniGamesOpen(false)}
                      >
                        {game.name}
                      </a>
                    ) : (
                      <Link
                        key={game.name}
                        href={game.href}
                        className={className}
                        onClick={() => setIsMiniGamesOpen(false)}
                      >
                        {game.name}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>

            {navigation.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className={`px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === item.href
                    ? 'text-gray-900 border-b-2 border-gray-900'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </nav>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-gray-600 hover:text-gray-900 transition-colors"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200">
            <div className="px-2 pt-2 pb-3 space-y-1">
              {/* Mobile Games — first */}
              <div className="px-3 py-2">
                <div className="text-base font-medium text-gray-600 mb-2">Games</div>
                <div className="pl-4 space-y-1">
                  {miniGames.map((game) => {
                    const className = `block px-3 py-2 text-sm transition-colors rounded ${
                      pathname === game.href
                        ? 'text-gray-900 bg-gray-50'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                    }`;

                    return game.external ? (
                      <a
                        key={game.name}
                        href={game.href}
                        target="_blank"
                        rel="noreferrer"
                        className={className}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        {game.name}
                      </a>
                    ) : (
                      <Link
                        key={game.name}
                        href={game.href}
                        className={className}
                        onClick={() => setIsMobileMenuOpen(false)}
                      >
                        {game.name}
                      </Link>
                    );
                  })}
                </div>
              </div>

              {navigation.map((item) => (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`block px-3 py-2 text-base font-medium transition-colors ${
                    pathname === item.href
                      ? 'text-gray-900 bg-gray-50'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
} 
