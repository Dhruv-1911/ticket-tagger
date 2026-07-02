import type { JiraInfo } from '@/types';
import { ExternalLink } from 'lucide-react';
import { motion } from 'framer-motion';

interface JiraLinkProps {
  jira: JiraInfo;
}

export default function JiraLink({ jira }: JiraLinkProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-5 shadow-md"
    >
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          {/* Jira logo mark */}
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-500/30 shadow-sm flex-shrink-0">
            <svg className="w-5 h-5 text-blue-400" viewBox="0 0 32 32" fill="currentColor">
              <path d="M15.89 0C11.34 0 7.77 3.57 7.77 8.12v.69H1.56A1.56 1.56 0 000 10.37v13.5A8.13 8.13 0 008.13 32h14.75v-6.21h-6.43v-7.37h6.43v-3.33h-6.43V8.12C16.45 5 18.83 2.56 22 2.56h.32V0h-.32a9.67 9.67 0 00-6.11 0z" />
            </svg>
          </div>
          <div>
            <p className="text-xs font-medium text-blue-400 uppercase tracking-wide mb-0.5">
              Jira Issue Created
            </p>
            <p className="text-base font-bold text-blue-200">{jira.issueKey}</p>
          </div>
        </div>
        <a
          href={jira.issueUrl}
          target="_blank"
          rel="noopener noreferrer"
          id="jira-issue-link"
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/15 hover:bg-blue-500/30 border border-blue-500/30 text-blue-300 hover:text-blue-200 text-sm font-semibold rounded-lg transition-all duration-150 shadow-sm hover:shadow-blue-500/10"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          Open in Jira
        </a>
      </div>
    </motion.div>
  );
}
