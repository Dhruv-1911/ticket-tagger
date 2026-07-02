import { motion } from 'framer-motion';
import type { AiClassification } from '@/types';
import { PriorityBadge } from '@/components/badges/PriorityBadge';
import { CategoryBadge } from '@/components/badges/CategoryBadge';
import { Brain, Bot, TrendingUp } from 'lucide-react';

interface ClassificationCardProps {
  classification: AiClassification;
}

const confidenceLabel = (score: number) => {
  if (score >= 0.85) return 'High confidence';
  if (score >= 0.65) return 'Moderate confidence';
  return 'Low confidence';
};

export default function ClassificationCard({ classification }: ClassificationCardProps) {
  const pct = Math.round(classification.confidenceScore * 100);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className="glass-ai-card animate-ai-card-pulse rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4 border-b border-border-subtle">
        <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-gradient-to-br from-accent-indigo to-accent-lime shadow-md flex-shrink-0">
          <Brain className="w-5 h-5 text-bg-page" />
        </div>
        <div>
          <h3 className="text-sm font-semibold text-text-primary tracking-tight">AI Classification</h3>
          <p className="text-xs text-text-secondary flex items-center gap-1 mt-0.5">
            <Bot className="w-3 h-3" />
            {classification.classifiedBy === 'AUTO' ? 'Auto-classified' : 'Manually re-classified'} ·{' '}
            {new Date(classification.createdAt * 1000).toLocaleString()}
          </p>
        </div>
      </div>

      {/* Body */}
      <div className="p-5 space-y-5">
        {/* Category + Priority */}
        <div className="flex flex-wrap gap-5">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-text-disabled uppercase tracking-wider">Category</p>
            <CategoryBadge category={classification.category} size="md" />
          </div>
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-text-disabled uppercase tracking-wider">Priority</p>
            <PriorityBadge priority={classification.priority} size="md" />
          </div>
        </div>

        {/* Confidence score */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-medium text-text-disabled uppercase tracking-wider">
              <TrendingUp className="w-3.5 h-3.5" />
              Confidence
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-text-secondary">{confidenceLabel(classification.confidenceScore)}</span>
              <span className="text-sm font-bold text-text-primary">{pct}%</span>
            </div>
          </div>
          {/* Gradient progress bar */}
          <div className="h-2 bg-bg-hover rounded-full overflow-hidden">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut', delay: 0.25 }}
              className="h-full rounded-full"
              style={{
                background: 'linear-gradient(90deg, #6366F1 0%, #C4F042 100%)',
                boxShadow: '0 0 8px rgba(99,102,241,0.4)',
              }}
            />
          </div>
        </div>

        {/* Reasoning */}
        <div className="space-y-2">
          <p className="text-xs font-medium text-text-disabled uppercase tracking-wider">AI Reasoning</p>
          <blockquote
            className="text-sm text-text-primary/90 leading-relaxed italic py-3 px-4 rounded-r-lg"
            style={{
              borderLeft: '3px solid #C4F042',
              background: 'rgba(28,28,38,0.7)',
            }}
          >
            {classification.reasoning}
          </blockquote>
        </div>
      </div>
    </motion.div>
  );
}
