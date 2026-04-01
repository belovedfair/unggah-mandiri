'use client';

import { useState, useEffect, use } from 'react';
import { CheckCircle, XCircle, User, FileText, Calendar, ShieldCheck, Moon, Sun, Home, GraduationCap } from 'lucide-react';
import axios from 'axios';
import { useRouter } from 'next/navigation';

export default function VerificationPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const router = useRouter();
    const [data, setData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        // Dark mode setup
        const isDark = localStorage.getItem('theme') === 'dark' ||
            (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
        setIsDarkMode(isDark);
        if (isDark) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }

        const fetchValidation = async () => {
            try {
                const res = await axios.get(`http://localhost:5000/api/thesis/verify/${resolvedParams.id}`);
                setData(res.data);
            } catch (err: any) {
                setError(err.response?.data?.error || 'Validation failed. This certificate might be invalid or not exist.');
            } finally {
                setLoading(false);
            }
        };

        fetchValidation();
    }, [resolvedParams.id]);

    const toggleDarkMode = () => {
        const newTheme = !isDarkMode ? 'dark' : 'light';
        setIsDarkMode(!isDarkMode);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col font-sans transition-colors duration-300">
            {/* Minimal Navbar */}
            <nav className="bg-indigo-700 dark:bg-gray-800 text-white shadow-md w-full sticky top-0 z-50 transition-colors">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center space-x-2 cursor-pointer" onClick={() => router.push('/')}>
                        <GraduationCap className="w-6 h-6" />
                        <div className="text-xl font-bold tracking-tight">UMS Library</div>
                    </div>
                    <button
                        onClick={toggleDarkMode}
                        className="p-2 text-indigo-100 hover:text-white dark:text-gray-400 dark:hover:text-gray-200 hover:bg-indigo-600 dark:hover:bg-gray-700 rounded-lg transition-colors"
                        aria-label="Toggle Dark Mode"
                    >
                        {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                    </button>
                </div>
            </nav>

            <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full flex flex-col items-center justify-center">

                {loading ? (
                    <div className="flex flex-col items-center space-y-4">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 dark:border-indigo-400"></div>
                        <p className="text-gray-500 dark:text-gray-400 animate-pulse">Verifying digital certificate securely...</p>
                    </div>
                ) : error ? (
                    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl p-8 max-w-lg w-full text-center border-t-4 border-red-500 animate-in fade-in slide-in-from-bottom-4 duration-500">
                        <XCircle className="w-20 h-20 text-red-500 dark:text-red-400 mx-auto mb-6 drop-shadow-md" />
                        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">Verification Failed</h2>
                        <p className="text-gray-600 dark:text-gray-300 mb-8">{error}</p>
                        <button
                            onClick={() => router.push('/')}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-xl transition-colors font-medium inline-flex items-center"
                        >
                            <Home className="w-4 h-4 mr-2" /> Return to Home
                        </button>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-2xl p-8 md:p-12 max-w-2xl w-full border-t-8 border-green-500 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {/* Background subtle pattern */}
                        <div className="absolute top-0 right-0 -mr-20 -mt-20 opacity-5 pointer-events-none">
                            <ShieldCheck className="w-96 h-96 text-green-500" />
                        </div>

                        <div className="text-center relative z-10">
                            <CheckCircle className="w-20 h-20 text-green-500 dark:text-green-400 mx-auto mb-4 drop-shadow-lg" />
                            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 dark:text-white mb-2 tracking-tight">Verified Authentic</h2>
                            <p className="text-gray-500 dark:text-gray-400 mb-8 font-medium">This document was officially approved by Universitas Muhammadiyah Surakarta IT & Library Services.</p>
                        </div>

                        <div className="space-y-6 relative z-10">
                            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Student Information</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-start">
                                        <User className="w-5 h-5 text-indigo-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Full Name</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{data.studentName}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start">
                                        <GraduationCap className="w-5 h-5 text-indigo-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Student ID (NIM)</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{data.studentNim}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Manuscript Details</h3>
                                <div className="space-y-4">
                                    <div className="flex items-start">
                                        <FileText className="w-5 h-5 text-indigo-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Thesis Title</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{data.title}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-gray-50 dark:bg-gray-900/50 rounded-2xl p-6 border border-gray-100 dark:border-gray-700">
                                <h3 className="text-sm font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 mb-4 border-b border-gray-200 dark:border-gray-700 pb-2">Approval Log</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="flex items-start">
                                        <Calendar className="w-5 h-5 text-indigo-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Date Submitted</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{new Date(data.submissionDate).toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start">
                                        <Calendar className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Date Approved</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{new Date(data.approvalDate).toLocaleString()}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start md:col-span-2">
                                        <ShieldCheck className="w-5 h-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                                        <div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Verified by Officer</p>
                                            <p className="font-semibold text-gray-900 dark:text-gray-100">{data.approvedBy}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="mt-8 text-center relative z-10">
                            <p className="text-xs text-gray-400">Record ID: {data.id}</p>
                        </div>
                    </div>
                )}
            </main>
        </div>
    );
}
