import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { ticketsApi } from '@/api/tickets';
import type { CreateTicketPayload } from '@/types';
import { Spinner } from '@/components/ui/Spinner';
import { ArrowLeft, Tag, Sparkles, User, Mail, FileText, AlignLeft } from 'lucide-react';

interface FormState {
  title: string;
  description: string;
  customerName: string;
  customerEmail: string;
}
interface FormErrors {
  title?: string;
  description?: string;
  customerName?: string;
  customerEmail?: string;
}

function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  if (!form.title.trim()) errors.title = 'Title is required';
  else if (form.title.length > 255) errors.title = 'Title must be 255 characters or less';
  if (!form.description.trim()) errors.description = 'Description is required';
  if (!form.customerName.trim()) errors.customerName = 'Customer name is required';
  else if (form.customerName.length > 100) errors.customerName = 'Name must be 100 characters or less';
  if (!form.customerEmail.trim()) errors.customerEmail = 'Email is required';
  else if (!validateEmail(form.customerEmail)) errors.customerEmail = 'Enter a valid email address';
  return errors;
}

const EMPTY_FORM: FormState = { title: '', description: '', customerName: '', customerEmail: '' };

export default function CreateTicket() {
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const newErrors = validate({ ...form, [field]: value });
      setErrors((prev) => ({ ...prev, [field]: newErrors[field] }));
    }
  };
  const handleBlur = (field: keyof FormState) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    setErrors((prev) => ({ ...prev, [field]: validate(form)[field] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const allTouched = Object.fromEntries((Object.keys(form) as (keyof FormState)[]).map((k) => [k, true]));
    setTouched(allTouched);
    const validationErrors = validate(form);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) return;
    setSubmitting(true);
    try {
      const payload: CreateTicketPayload = {
        title: form.title.trim(),
        description: form.description.trim(),
        customerName: form.customerName.trim(),
        customerEmail: form.customerEmail.trim(),
        createdBy: 'agent',
      };
      const created = await ticketsApi.create(payload);
      toast.success('Ticket created and classified by AI!');
      navigate(`/tickets/${created.id}`);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = (field: keyof FormErrors) =>
    `w-full px-4 py-2.5 text-sm text-text-primary bg-bg-input border rounded-xl transition-all duration-150 focus:outline-none focus:ring-2 placeholder:text-text-disabled ${
      errors[field] && touched[field]
        ? 'border-red-500/50 focus:border-red-500 focus:ring-red-500/20'
        : 'border-border-subtle hover:border-border-hover focus:border-accent-indigo focus:ring-accent-indigo/20'
    }`;

  const ErrorMsg = ({ field }: { field: keyof FormErrors }) =>
    errors[field] && touched[field] ? (
      <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="text-xs text-red-400">
        {errors[field]}
      </motion.p>
    ) : null;

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className="mb-6">
        <button onClick={() => navigate('/')} id="create-back-btn" className="inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors duration-150 group">
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
          Back to Dashboard
        </button>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }} className="bg-bg-panel rounded-2xl border border-border-subtle shadow-xl overflow-hidden">
        {/* Header */}
        <div className="relative px-8 py-7 border-b border-border-subtle overflow-hidden">
          <div className="absolute inset-0 opacity-40" style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.15) 0%, transparent 60%, rgba(196,240,66,0.05) 100%)' }} />
          <div className="relative flex items-center gap-4">
            <div className="flex items-center justify-center w-12 h-12 rounded-2xl border border-accent-indigo/30 bg-accent-indigo/10 flex-shrink-0">
              <Tag className="w-6 h-6 text-accent-indigo-hover" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-text-primary tracking-tight">Create New Ticket</h1>
              <div className="flex items-center gap-1.5 mt-1">
                <Sparkles className="w-3.5 h-3.5 text-accent-lime" />
                <p className="text-sm text-text-secondary">AI will automatically classify and tag your ticket</p>
              </div>
            </div>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-8 space-y-6" noValidate>
          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="create-title" className="flex items-center gap-2 text-sm font-medium text-text-secondary">
              <FileText className="w-4 h-4 text-text-disabled" /> Ticket Title <span className="text-red-400">*</span>
            </label>
            <input id="create-title" type="text" placeholder="Brief summary of the issue" value={form.title} onChange={(e) => handleChange('title', e.target.value)} onBlur={() => handleBlur('title')} maxLength={255} className={inputClass('title')} />
            <AnimatePresence><ErrorMsg field="title" /></AnimatePresence>
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <label htmlFor="create-description" className="flex items-center gap-2 text-sm font-medium text-text-secondary">
              <AlignLeft className="w-4 h-4 text-text-disabled" /> Description <span className="text-red-400">*</span>
            </label>
            <textarea id="create-description" placeholder="Provide detailed information about the issue…" value={form.description} onChange={(e) => handleChange('description', e.target.value)} onBlur={() => handleBlur('description')} rows={5} className={`${inputClass('description')} resize-none leading-relaxed`} />
            <AnimatePresence><ErrorMsg field="description" /></AnimatePresence>
          </div>

          {/* Customer row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-1.5">
              <label htmlFor="create-customer-name" className="flex items-center gap-2 text-sm font-medium text-text-secondary">
                <User className="w-4 h-4 text-text-disabled" /> Customer Name <span className="text-red-400">*</span>
              </label>
              <input id="create-customer-name" type="text" placeholder="John Doe" value={form.customerName} onChange={(e) => handleChange('customerName', e.target.value)} onBlur={() => handleBlur('customerName')} maxLength={100} className={inputClass('customerName')} />
              <AnimatePresence><ErrorMsg field="customerName" /></AnimatePresence>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="create-customer-email" className="flex items-center gap-2 text-sm font-medium text-text-secondary">
                <Mail className="w-4 h-4 text-text-disabled" /> Customer Email <span className="text-red-400">*</span>
              </label>
              <input id="create-customer-email" type="email" placeholder="john@example.com" value={form.customerEmail} onChange={(e) => handleChange('customerEmail', e.target.value)} onBlur={() => handleBlur('customerEmail')} className={inputClass('customerEmail')} />
              <AnimatePresence><ErrorMsg field="customerEmail" /></AnimatePresence>
            </div>
          </div>

          {/* AI note */}
          <div className="flex items-start gap-3 px-4 py-3 rounded-xl border" style={{ background: 'rgba(99,102,241,0.06)', borderColor: 'rgba(99,102,241,0.18)' }}>
            <Sparkles className="w-4 h-4 text-accent-lime flex-shrink-0 mt-0.5" />
            <p className="text-xs text-text-secondary leading-relaxed">
              After submission, our AI will automatically analyze the content and assign a <strong className="text-text-primary">category</strong> and <strong className="text-text-primary">priority level</strong>. This may take a few seconds.
            </p>
          </div>

          {/* Submit */}
          <motion.button whileHover={{ scale: submitting ? 1 : 1.01 }} whileTap={{ scale: submitting ? 1 : 0.98 }} type="submit" disabled={submitting} id="create-submit-btn"
            className="w-full flex items-center justify-center gap-3 py-3 px-6 bg-gradient-to-r from-accent-indigo to-accent-indigo-hover hover:from-accent-indigo-hover hover:to-accent-indigo disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/35 transition-all duration-200 cursor-pointer text-sm">
            {submitting ? (<><Spinner size="sm" className="text-white" /><span>Submitting & classifying with AI…</span></>) : (<><Tag className="w-4 h-4" /><span>Create & Auto-Tag Ticket</span></>)}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
