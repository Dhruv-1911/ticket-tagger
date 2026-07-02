import { Outlet, NavLink } from 'react-router-dom';
import { Tag, TicketCheck } from 'lucide-react';
import { motion } from 'framer-motion';

export default function AppLayout() {

  return (
    <div className="min-h-screen flex flex-col bg-bg-page">
      {/* ── Top Navigation ────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 h-16 bg-bg-panel/80 backdrop-blur-md border-b border-border-subtle shadow-lg">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand */}
          <NavLink
            to="/"
            className="flex items-center gap-2.5 select-none group"
          >
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-accent-indigo to-accent-indigo-hover shadow-lg shadow-indigo-500/20 group-hover:shadow-indigo-500/35 transition-all duration-200">
              <Tag className="w-4.5 h-4.5 text-white" strokeWidth={2.5} />
            </div>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-text-primary leading-tight tracking-tight">Ticket Auto-Tagger</p>
              <p className="text-xs text-text-disabled leading-tight">Customer Support AI</p>
            </div>
          </NavLink>

          {/* Nav Links */}
          <nav className="flex items-center gap-1">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-accent-indigo/10 text-accent-indigo-hover border border-accent-indigo/20'
                    : 'text-text-secondary hover:bg-bg-hover hover:text-text-primary'
                }`
              }
            >
              <TicketCheck className="w-4 h-4" />
              <span className="hidden sm:inline">Tickets</span>
            </NavLink>
          </nav>
        </div>
      </header>

      {/* ── Page Content ─────────────────────────────────────────────── */}
      <main className="flex-1">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="h-full"
        >
          <Outlet />
        </motion.div>
      </main>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer className="border-t border-border-subtle bg-bg-panel py-4 px-6">
        <p className="text-center text-xs text-text-disabled">
          Ticket Auto-Tagger · Powered by OpenAI · NestJS Backend
        </p>
      </footer>
    </div>
  );
}
