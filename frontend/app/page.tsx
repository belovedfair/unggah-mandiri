'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BookOpen, Upload, Shield, Clock, CheckCircle, FileText, Users,
  Moon, Sun, ArrowRight, ChevronDown, Zap, Globe, Award,
  ClipboardList, Search, Download, Menu, X, Star
} from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    // Check if already logged in
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (token && user.role) {
      router.push((user.role === 'admin' || user.role === 'staff') ? '/admin/dashboard' : '/student/wizard');
      return;
    }

    const isDark = localStorage.getItem('theme') === 'dark' ||
      (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
    setIsDarkMode(isDark);
    if (isDark) document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');

    const handleScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [router]);

  const toggleDarkMode = () => {
    const newTheme = !isDarkMode ? 'dark' : 'light';
    setIsDarkMode(!isDarkMode);
    localStorage.setItem('theme', newTheme);
    if (newTheme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    setMobileMenuOpen(false);
  };

  const features = [
    {
      icon: Upload, title: 'Digital Upload', desc: 'Upload your thesis, book, article, or report entirely online — no printing, no queues.',
      iconColor: 'text-blue-500', bg: 'bg-blue-50 dark:bg-blue-900/20'
    },
    {
      icon: Shield, title: 'Secure & Verified', desc: 'All submissions are reviewed by library officers. Approved works get a digital certificate with QR verification.',
      iconColor: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20'
    },
    {
      icon: Clock, title: 'Real-time Tracking', desc: 'Know your queue position, submission status, and revision requests instantly — no more visiting the office.',
      iconColor: 'text-amber-500', bg: 'bg-amber-50 dark:bg-amber-900/20'
    },
    {
      icon: Zap, title: 'Fast Processing', desc: 'Review your metadata, files, and receive approval or revision feedback digitally within days.',
      iconColor: 'text-purple-500', bg: 'bg-purple-50 dark:bg-purple-900/20'
    },
    {
      icon: Globe, title: 'EPrints Integration', desc: 'Approved metadata can be exported to BibTeX and EPrints XML for seamless repository integration.',
      iconColor: 'text-indigo-500', bg: 'bg-indigo-50 dark:bg-indigo-900/20'
    },
    {
      icon: Award, title: 'Digital Certificate', desc: 'Download your official submission certificate with a scannable QR code upon approval.',
      iconColor: 'text-rose-500', bg: 'bg-rose-50 dark:bg-rose-900/20'
    },
  ];

  const steps = [
    {
      num: '01', title: 'Register & Login',
      desc: 'Create your student account using your UMS email and NIM. Login to access the submission wizard.',
      icon: Users, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900/30',
    },
    {
      num: '02', title: 'Select Pathway & Type',
      desc: 'Choose between Regular thesis or OBE/Publication pathway. Then select your item type: Thesis, Book, Article, or Report.',
      icon: ClipboardList, color: 'text-violet-500', bg: 'bg-violet-100 dark:bg-violet-900/30',
    },
    {
      num: '03', title: 'Fill in Metadata',
      desc: 'Enter your title, abstract, keywords, authors, faculty, study program, NIM, bibliography, and supervisor details.',
      icon: FileText, color: 'text-indigo-500', bg: 'bg-indigo-100 dark:bg-indigo-900/30',
    },
    {
      num: '04', title: 'Upload Documents',
      desc: 'Attach your PDF/DOCX files (cover, chapters, appendices, bibliography, declarations) with descriptions for each file.',
      icon: Upload, color: 'text-emerald-500', bg: 'bg-emerald-100 dark:bg-emerald-900/30',
    },
    {
      num: '05', title: 'Review & Submit',
      desc: 'Preview all your information and uploaded files. Once everything looks correct, submit your documents for officer review.',
      icon: Search, color: 'text-amber-500', bg: 'bg-amber-100 dark:bg-amber-900/30',
    },
    {
      num: '06', title: 'Get Approved & Download Certificate',
      desc: 'Wait for officer review. If revisions are needed, you\'ll see specific feedback. Once approved, download your digital certificate with QR code.',
      icon: Download, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900/30',
    },
  ];

  const faqs = [
    { q: 'Apa format file yang diterima?', a: 'Kita menerima format PDF saja. Per file maksimal berukuran 50MB, kamu dapat mengunggah maksimal 10 file.' },
    { q: 'Can I edit my submission after uploading?', a: 'Yes! If the officer requests a revision, you can update your metadata and re-upload files. Your submission stays as a single entry — no duplicates are created.' },
    { q: 'How long does the review process take?', a: 'Typically 2–5 working days. You can see your queue position and track your status in real-time after logging in.' },
    { q: 'What is the QR code on my certificate?', a: 'The QR code links to a verification page that displays your submission details, proving the authenticity of your certificate.' },
    { q: 'What pathways are available?', a: 'Two pathways: Regular (standard thesis/skripsi) and OBE (Outcome-Based Education / Publication-based), which requires publication details.' },
  ];

  return (
    <div className="min-h-screen bg-white dark:bg-gray-950 text-gray-900 dark:text-white font-sans transition-colors duration-500">
      {/* ===== NAVBAR ===== */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/80 dark:bg-gray-950/80 backdrop-blur-xl shadow-sm border-b border-gray-200/50 dark:border-gray-800/50' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <div className="flex items-center space-x-3 cursor-pointer" onClick={() => scrollTo('hero')}>
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200/50 dark:shadow-indigo-900/30">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight">UMS Self-Upload</span>
            </div>

            {/* Desktop nav */}
            <div className="hidden md:flex items-center space-x-1">
              {['Features', 'Guide', 'FAQ'].map((item) => (
                <button key={item} onClick={() => scrollTo(item.toLowerCase())} className="px-4 py-2 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                  {item}
                </button>
              ))}
              <div className="w-px h-6 bg-gray-200 dark:bg-gray-700 mx-2" />
              <button onClick={toggleDarkMode} className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors" aria-label="Toggle dark mode">
                {isDarkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
              </button>
              <button onClick={() => router.push('/auth')} className="ml-2 px-5 py-2 text-sm font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-xl transition-colors">
                Sign In
              </button>
              <button onClick={() => router.push('/auth')} className="px-5 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-xl shadow-lg shadow-indigo-200/50 dark:shadow-indigo-900/30 transition-all">
                Register
              </button>
            </div>

            {/* Mobile menu button */}
            <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="md:hidden p-2 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800">
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white dark:bg-gray-950 border-t border-gray-200 dark:border-gray-800 p-4 space-y-2 animate-fade-in-down">
            {['Features', 'Guide', 'FAQ'].map((item) => (
              <button key={item} onClick={() => scrollTo(item.toLowerCase())} className="block w-full text-left px-4 py-2.5 text-sm font-medium text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                {item}
              </button>
            ))}
            <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-2">
              <button onClick={() => router.push('/auth')} className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-xl">Sign In</button>
              <button onClick={() => router.push('/auth')} className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl">Register</button>
            </div>
          </div>
        )}
      </nav>

      {/* ===== HERO ===== */}
      <section id="hero" className="relative min-h-screen flex items-center justify-center overflow-hidden pt-16" style={{ opacity: 1 }}>
        {/* Background grid & blobs */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(99,102,241,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(99,102,241,0.03)_1px,transparent_1px)] bg-[size:60px_60px]" />
        <div className="absolute top-20 right-10 w-72 h-72 bg-indigo-400/15 dark:bg-indigo-500/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-20 left-10 w-96 h-96 bg-purple-400/10 dark:bg-purple-500/8 rounded-full blur-3xl animate-float animation-delay-500" />
        <div className="absolute top-1/3 left-1/4 w-48 h-48 bg-cyan-400/10 rounded-full blur-2xl animate-float animation-delay-300" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
          {/* Badge */}
          <div className="animate-fade-in-down inline-flex items-center px-4 py-1.5 bg-indigo-50 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-800/50 rounded-full text-sm font-medium text-indigo-600 dark:text-indigo-400 mb-8">
            <Star className="w-4 h-4 mr-2" /> Universitas Muhammadiyah Surakarta
          </div>

          <h1 className="animate-fade-in-up text-5xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight leading-tight mb-6">
            Submit Your
            <span className="block gradient-text">Scientific Work</span>
            <span className="block text-gray-400 dark:text-gray-500 text-3xl sm:text-4xl lg:text-5xl font-semibold mt-2">
              Digitally, Paperless & Fast
            </span>
          </h1>

          <p className="animate-fade-in-up animation-delay-200 text-lg sm:text-xl text-gray-500 dark:text-gray-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Upload your thesis, book, article, or research report through our secure self-service platform. Get reviewed, approved, and receive your digital certificate — all online.
          </p>

          <div className="animate-fade-in-up animation-delay-400 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => router.push('/auth')} className="group px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 text-white rounded-2xl font-semibold text-lg shadow-xl shadow-indigo-200/50 dark:shadow-indigo-900/30 transition-all flex items-center">
              Get Started <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => scrollTo('guide')} className="px-8 py-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:border-indigo-300 dark:hover:border-indigo-600 rounded-2xl font-semibold text-lg shadow-sm transition-all flex items-center">
              How It Works <ChevronDown className="ml-2 w-5 h-5" />
            </button>
          </div>

          {/* Stats */}
          <div className="animate-fade-in-up animation-delay-600 mt-16 grid grid-cols-3 gap-8 max-w-lg mx-auto">
            {[
              { val: '100%', label: 'Paperless' },
              { val: '24/7', label: 'Access' },
              { val: 'QR', label: 'Verified' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-3xl sm:text-4xl font-extrabold gradient-text">{s.val}</div>
                <div className="text-sm text-gray-400 dark:text-gray-500 mt-1 font-medium">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
          <ChevronDown className="w-6 h-6 text-gray-300 dark:text-gray-600" />
        </div>
      </section>

      {/* ===== FEATURES ===== */}
      <section id="features" className="py-24 bg-gray-50/50 dark:bg-gray-900/50 relative" style={{ opacity: 1 }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-sm font-bold uppercase tracking-widest text-indigo-500">Why Choose Us</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold mt-3 mb-4">
              Everything You Need
            </h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto text-lg">
              A complete self-service platform for submitting your academic work to the UMS Library.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f, i) => (
              <div key={i} className="group bg-white dark:bg-gray-800/60 rounded-2xl p-7 border border-gray-100 dark:border-gray-800 hover:border-indigo-200 dark:hover:border-indigo-800/50 hover:shadow-xl hover:shadow-indigo-100/50 dark:hover:shadow-indigo-900/20 transition-all duration-300 hover:-translate-y-1">
                <div className={`w-12 h-12 ${f.bg} rounded-xl flex items-center justify-center mb-5 group-hover:scale-110 transition-transform`}>
                  <f.icon className={`w-6 h-6 ${f.iconColor}`} />
                </div>
                <h3 className="text-lg font-bold mb-2">{f.title}</h3>
                <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== HOW IT WORKS / GUIDE ===== */}
      <section id="guide" className="py-24 relative" style={{ opacity: 1 }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-sm font-bold uppercase tracking-widest text-emerald-500">Step-by-Step</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold mt-3 mb-4">
              How to Self-Upload
            </h2>
            <p className="text-gray-500 dark:text-gray-400 max-w-xl mx-auto text-lg">
              Follow these simple steps to submit your scientific work digitally.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <div key={i} className="relative group">
                <div className="bg-white dark:bg-gray-800/60 rounded-2xl p-7 border border-gray-100 dark:border-gray-800 hover:border-indigo-200 dark:hover:border-indigo-800/50 hover:shadow-xl hover:shadow-indigo-100/50 dark:hover:shadow-black/20 transition-all duration-300 h-full">
                  {/* Step number */}
                  <div className="flex items-center justify-between mb-5">
                    <div className={`w-12 h-12 ${step.bg} rounded-xl flex items-center justify-center`}>
                      <step.icon className={`w-6 h-6 ${step.color}`} />
                    </div>
                    <span className="text-4xl font-extrabold text-gray-100 dark:text-gray-800 select-none">{step.num}</span>
                  </div>
                  <h3 className="text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-gray-500 dark:text-gray-400 text-sm leading-relaxed">{step.desc}</p>
                </div>
                {/* Connector line (hidden on last in each row) */}
                {i < steps.length - 1 && (i + 1) % 3 !== 0 && (
                  <div className="hidden lg:block absolute top-1/2 -right-4 w-8 border-t-2 border-dashed border-gray-200 dark:border-gray-700" />
                )}
              </div>
            ))}
          </div>

          {/* CTA within guide */}
          <div className="mt-16 text-center">
            <div className="inline-flex items-center px-6 py-3 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800/50 rounded-2xl text-emerald-700 dark:text-emerald-400 text-sm font-medium">
              <CheckCircle className="w-5 h-5 mr-2" />
              That&apos;s it! The entire process is done online — no office visits required.
            </div>
          </div>
        </div>
      </section>

      {/* ===== FAQ ===== */}
      <section id="faq" className="py-24 bg-gray-50/50 dark:bg-gray-900/50" style={{ opacity: 1 }}>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <span className="text-sm font-bold uppercase tracking-widest text-amber-500">FAQ</span>
            <h2 className="text-4xl sm:text-5xl font-extrabold mt-3 mb-4">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, i) => (
              <details key={i} className="group bg-white dark:bg-gray-800/60 rounded-2xl border border-gray-100 dark:border-gray-800 hover:border-indigo-200 dark:hover:border-indigo-800/50 transition-colors overflow-hidden">
                <summary className="flex items-center justify-between p-6 cursor-pointer text-left font-semibold text-gray-900 dark:text-white list-none">
                  <span className="pr-4">{faq.q}</span>
                  <ChevronDown className="w-5 h-5 text-gray-400 flex-shrink-0 transition-transform group-open:rotate-180" />
                </summary>
                <div className="px-6 pb-6 text-gray-500 dark:text-gray-400 text-sm leading-relaxed -mt-2">
                  {faq.a}
                </div>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FINAL CTA ===== */}
      <section className="py-24 relative overflow-hidden" style={{ opacity: 1 }}>
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-600 to-purple-700" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.05)_1px,transparent_1px)] bg-[size:40px_40px]" />
        <div className="absolute top-10 right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
        <div className="absolute bottom-10 left-20 w-48 h-48 bg-purple-400/10 rounded-full blur-2xl" />

        <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl sm:text-5xl font-extrabold text-white mb-6">
            Ready to Submit?
          </h2>
          <p className="text-indigo-100 text-lg max-w-xl mx-auto mb-10">
            Join hundreds of UMS students who have already submitted their scientific work through our self-upload system. Start your journey today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button onClick={() => router.push('/auth')} className="group px-8 py-4 bg-white text-indigo-600 hover:bg-gray-50 rounded-2xl font-semibold text-lg shadow-xl transition-all flex items-center">
              Create Account <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => router.push('/auth')} className="px-8 py-4 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-2xl font-semibold text-lg transition-all">
              Sign In
            </button>
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="bg-gray-950 text-gray-400 py-12 border-t border-gray-800" style={{ opacity: 1, animation: 'none' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-3 gap-8">
            <div>
              <div className="flex items-center space-x-3 mb-4">
                <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-white" />
                </div>
                <span className="text-white font-bold">UMS Self-Upload</span>
              </div>
              <p className="text-sm leading-relaxed">
                Digital self-service platform for submitting scientific works to the Universitas Muhammadiyah Surakarta Library.
              </p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick Links</h4>
              <ul className="space-y-2 text-sm">
                <li><button onClick={() => scrollTo('features')} className="hover:text-indigo-400 transition-colors">Features</button></li>
                <li><button onClick={() => scrollTo('guide')} className="hover:text-indigo-400 transition-colors">How It Works</button></li>
                <li><button onClick={() => scrollTo('faq')} className="hover:text-indigo-400 transition-colors">FAQ</button></li>
                <li><button onClick={() => router.push('/auth')} className="hover:text-indigo-400 transition-colors">Login / Register</button></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Contact</h4>
              <ul className="space-y-2 text-sm">
                <li>Perpustakaan UMS</li>
                <li>Jl. A. Yani, Pabelan, Kartasura</li>
                <li>Sukoharjo, Jawa Tengah 57162</li>
                <li className="text-indigo-400">library@ums.ac.id</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 mt-10 pt-8 text-center text-xs text-gray-500">
            © 2026 Universitas Muhammadiyah Surakarta. All rights reserved. Built with ❤ by UMS IT Team.
          </div>
        </div>
      </footer>
    </div>
  );
}
