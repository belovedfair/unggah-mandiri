'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { UploadCloud, CheckCircle, FileText, Globe, ArrowRight, ArrowLeft, Moon, Sun, Clock, Download, XCircle, AlertCircle, Plus, Trash2, BookOpen, FileBarChart, Newspaper } from 'lucide-react';

const FILE_DESCRIPTION_OPTIONS = [
    'Cover page',
    'Publication manuscript',
    'Chapter 1',
    'Chapter 2',
    'Chapter 3',
    'Chapter 4',
    'Chapter 5',
    'Chapter 6',
    'Chapter 7',
    'Appendices',
    'Bibliography',
    'Publication Declaration',
    'Non-Publication Declaration',
];

interface Author {
    name: string;
    email: string;
}

interface UploadedFile {
    file: File;
    description: string;
}

export default function Wizard() {
    const router = useRouter();
    const [step, setStep] = useState(1);
    const [loading, setLoading] = useState(false);
    const [user, setUser] = useState<any>(null);
    const [isDarkMode, setIsDarkMode] = useState(false);

    // Status State
    const [existingSubmission, setExistingSubmission] = useState<any>(null);
    const [isCheckingSubmission, setIsCheckingSubmission] = useState(true);

    // Step 1: Pathway
    const [pathway, setPathway] = useState<'regular' | 'obe'>('regular');

    // Step 2: Item Type
    const [itemType, setItemType] = useState<'thesis' | 'book' | 'article' | 'report'>('thesis');

    // Step 3: Metadata
    const [title, setTitle] = useState('');
    const [abstractText, setAbstractText] = useState('');
    const [keywords, setKeywords] = useState('');
    const [authors, setAuthors] = useState<Author[]>([{ name: '', email: '' }]);
    const [faculty, setFaculty] = useState('');
    const [studyProgram, setStudyProgram] = useState('');
    const [studentIdNumber, setStudentIdNumber] = useState('');
    const [bibliography, setBibliography] = useState('');
    const [publicationUrl, setPublicationUrl] = useState('');
    const [conferenceName, setConferenceName] = useState('');

    // Step 4: File Upload
    const [files, setFiles] = useState<UploadedFile[]>([]);

    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) { router.push('/auth'); return; }
        const userData = JSON.parse(localStorage.getItem('user') || '{}');
        if (userData.role !== 'student') { router.push('/auth'); return; }
        setUser(userData);
        if (userData.nim) setStudentIdNumber(userData.nim);

        const fetchSubmission = async () => {
            try {
                const res = await axios.get('http://localhost:5000/api/thesis/my-submissions', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                if (res.data && res.data.length > 0) {
                    // Student only has ONE submission — always use the first one
                    setExistingSubmission(res.data[0]);
                }
            } catch (err) { console.error(err); }
            finally { setIsCheckingSubmission(false); }
        };
        fetchSubmission();

        const isDark = localStorage.getItem('theme') === 'dark' ||
            (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
        setIsDarkMode(isDark);
        if (isDark) { document.documentElement.classList.add('dark'); }
        else { document.documentElement.classList.remove('dark'); }
    }, [router]);

    const toggleDarkMode = () => {
        const newTheme = !isDarkMode ? 'dark' : 'light';
        setIsDarkMode(!isDarkMode);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') { document.documentElement.classList.add('dark'); }
        else { document.documentElement.classList.remove('dark'); }
    };

    const addAuthor = () => setAuthors([...authors, { name: '', email: '' }]);
    const removeAuthor = (idx: number) => setAuthors(authors.filter((_, i) => i !== idx));
    const updateAuthor = (idx: number, field: 'name' | 'email', value: string) => {
        const updated = [...authors];
        updated[idx][field] = value;
        setAuthors(updated);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files) {
            const selected = Array.from(e.target.files).map(f => ({ file: f, description: '' }));
            setFiles(prev => [...prev, ...selected].slice(0, 10));
        }
    };

    const removeFile = (index: number) => setFiles(prev => prev.filter((_, i) => i !== index));
    const updateFileDescription = (index: number, desc: string) => {
        const updated = [...files];
        updated[index].description = desc;
        setFiles(updated);
    };

    const prefillForRevision = () => {
        if (!existingSubmission) return;
        const s = existingSubmission;
        setPathway(s.pathway || 'regular');
        setItemType(s.itemType || 'thesis');
        setTitle(s.title || '');
        setAbstractText(s.abstract || '');
        setKeywords(s.keywords || '');
        if (s.authors && s.authors.length > 0) setAuthors(s.authors);
        setFaculty(s.faculty || '');
        setStudyProgram(s.studyProgram || '');
        setStudentIdNumber(s.studentIdNumber || '');
        setBibliography(s.bibliography || '');
        setPublicationUrl(s.publicationUrl || '');
        setConferenceName(s.conferenceName || '');
        // Don't clear existingSubmission — we keep the reference so the 
        // backend knows to update, not create. Just start the wizard.
        setStep(1);
        // Hide status view by clearing it from display (but we'll still submit via POST which auto-upserts)
        setExistingSubmission(null);
    };

    const submitThesis = async () => {
        try {
            setLoading(true);
            const token = localStorage.getItem('token');
            const formData = new FormData();

            formData.append('title', title);
            formData.append('abstract', abstractText);
            formData.append('keywords', keywords);
            formData.append('itemType', itemType);
            formData.append('pathway', pathway);
            formData.append('faculty', faculty);
            formData.append('studyProgram', studyProgram);
            formData.append('studentIdNumber', studentIdNumber);
            formData.append('bibliography', bibliography);
            formData.append('authors', JSON.stringify(authors));
            formData.append('fileDescriptions', JSON.stringify(files.map(f => f.description)));

            if (pathway === 'obe') {
                formData.append('publicationUrl', publicationUrl);
                formData.append('conferenceName', conferenceName);
            }

            files.forEach((f) => formData.append('files', f.file));

            // Always POST to /upload — the backend auto-detects if student
            // already has a submission and updates it (upsert), never creates duplicates
            await axios.post('http://localhost:5000/api/thesis/upload', formData, {
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'multipart/form-data' },
            });

            setStep(6); // Success step
        } catch (err: any) {
            alert(err.response?.data?.error || 'Upload failed');
        } finally {
            setLoading(false);
        }
    };

    const totalSteps = 5;
    const StepIndicator = () => (
        <div className="flex items-center justify-center space-x-2 mb-8">
            {[1, 2, 3, 4, 5].map((s) => (
                <div key={s} className="flex items-center">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm
            ${step === s ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' :
                            step > s ? 'bg-green-500 text-white' : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}`}>
                        {step > s ? <CheckCircle className="w-5 h-5" /> : s}
                    </div>
                    {s < totalSteps && (
                        <div className={`h-1 w-8 mx-1 rounded-full ${step > s ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'}`} />
                    )}
                </div>
            ))}
        </div>
    );

    const inputClass = "w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-colors";
    const labelClass = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1";

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-12 px-4 sm:px-6 transition-colors duration-300">
            <div className="max-w-3xl mx-auto">
                <div className="mb-8 flex justify-between items-center bg-white dark:bg-gray-800 p-4 rounded-2xl shadow-sm border border-gray-100 dark:border-gray-700 transition-colors">
                    <div>
                        <h1 className="text-2xl font-bold font-sans tracking-tight text-gray-900 dark:text-gray-100">Scientific Work Submission</h1>
                        <p className="text-gray-500 dark:text-gray-400 text-sm">Welcome, {user?.name} ({user?.nim})</p>
                    </div>
                    <div className="flex items-center space-x-2">
                        <button onClick={toggleDarkMode} className="p-2 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors" aria-label="Toggle Dark Mode">
                            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                        <button onClick={() => { localStorage.clear(); router.push('/auth'); }} className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 font-medium px-4 py-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                            Logout
                        </button>
                    </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-3xl shadow-xl overflow-hidden mb-6 p-8 transition-colors">
                    {isCheckingSubmission ? (
                        <div className="flex justify-center items-center py-20">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 dark:border-indigo-400"></div>
                        </div>
                    ) : existingSubmission ? (
                        <div className="text-center py-10">
                            {existingSubmission.status === 'pending' && (
                                <>
                                    <Clock className="w-24 h-24 text-yellow-500 mx-auto mb-6 drop-shadow-md" />
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">Review in Progress</h2>
                                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-2">
                                        Your documents are currently being reviewed by the administration team.
                                    </p>
                                    <p className="text-gray-500 dark:text-gray-400 text-sm mb-4">
                                        Submitted: {new Date(existingSubmission.submissionDate).toLocaleString()}
                                        {existingSubmission.lastRevisionDate && (<><br />Last Revised: {new Date(existingSubmission.lastRevisionDate).toLocaleString()}</>)}
                                    </p>
                                    <div className="inline-flex items-center px-4 py-2 bg-yellow-50 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-400 font-semibold rounded-full mt-2">
                                        Queue Position: {existingSubmission.queuePosition}
                                    </div>
                                </>
                            )}

                            {existingSubmission.status === 'approved' && (
                                <>
                                    <CheckCircle className="w-24 h-24 text-green-500 dark:text-green-400 mx-auto mb-6 drop-shadow-md" />
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Submission Approved!</h2>
                                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-8">
                                        Your scientific work has been verified. You can now download your digital certificate.
                                    </p>
                                    <button
                                        onClick={async () => {
                                            try {
                                                const token = localStorage.getItem('token');
                                                const response = await axios.get(`http://localhost:5000/api/thesis/${existingSubmission._id}/certificate`, {
                                                    headers: { Authorization: `Bearer ${token}` },
                                                    responseType: 'blob'
                                                });
                                                const url = window.URL.createObjectURL(new Blob([response.data]));
                                                const link = document.createElement('a');
                                                link.href = url;
                                                link.setAttribute('download', `certificate-${user?.nim || 'submission'}.pdf`);
                                                document.body.appendChild(link);
                                                link.click();
                                                link.parentNode?.removeChild(link);
                                            } catch (err: any) {
                                                console.error('Download error:', err);
                                                if (err.response?.status === 404) {
                                                    alert('Error: Thesis not found. If you restarted the backend, data was erased.');
                                                } else {
                                                    alert('Failed to download certificate.');
                                                }
                                            }
                                        }}
                                        className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium shadow-lg shadow-indigo-200 transition-colors inline-flex items-center"
                                    >
                                        <Download className="mr-2 w-5 h-5" /> Download Certificate
                                    </button>
                                </>
                            )}

                            {existingSubmission.status === 'rejected' && (
                                <>
                                    <XCircle className="w-24 h-24 text-red-500 dark:text-red-400 mx-auto mb-6 drop-shadow-md" />
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Submission Rejected</h2>
                                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-4">
                                        There was a critical issue with your documents.
                                    </p>
                                    {existingSubmission.notes && (
                                        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/50 rounded-xl p-4 text-left max-w-lg mx-auto mb-6">
                                            <h3 className="font-bold text-red-800 dark:text-red-400 text-sm mb-1 uppercase tracking-wider">Reason:</h3>
                                            <p className="text-red-800 dark:text-red-300 text-sm whitespace-pre-wrap">{existingSubmission.notes}</p>
                                        </div>
                                    )}
                                    <button onClick={prefillForRevision} className="bg-red-600 hover:bg-red-700 text-white px-8 py-3 rounded-xl font-medium shadow-lg shadow-red-200 transition-colors">
                                        Edit & Resubmit
                                    </button>
                                </>
                            )}

                            {existingSubmission.status === 'revision' && (
                                <>
                                    <AlertCircle className="w-24 h-24 text-orange-500 dark:text-orange-400 mx-auto mb-6 drop-shadow-md" />
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Revision Required</h2>
                                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-4">
                                        The admin team has requested changes to your submitted documents.
                                    </p>

                                    {existingSubmission.notes && (
                                        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-500/50 rounded-xl p-4 text-left max-w-lg mx-auto mb-4">
                                            <h3 className="font-bold text-orange-800 dark:text-orange-400 text-sm mb-1 uppercase tracking-wider">General Feedback:</h3>
                                            <p className="text-orange-800 dark:text-orange-300 text-sm whitespace-pre-wrap">{existingSubmission.notes}</p>
                                        </div>
                                    )}

                                    {existingSubmission.files?.some((f: any) => f.adminNote) && (
                                        <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-500/50 rounded-xl p-4 text-left max-w-lg mx-auto mb-6">
                                            <h3 className="font-bold text-orange-800 dark:text-orange-400 text-sm mb-2 uppercase tracking-wider">Per-File Notes:</h3>
                                            {existingSubmission.files.filter((f: any) => f.adminNote).map((f: any, idx: number) => (
                                                <div key={idx} className="mb-2 last:mb-0">
                                                    <p className="text-xs font-semibold text-orange-700 dark:text-orange-300">{f.filename} ({f.description || 'No description'}):</p>
                                                    <p className="text-sm text-orange-800 dark:text-orange-300 pl-2">{f.adminNote}</p>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <button onClick={prefillForRevision} className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-3 rounded-xl font-medium shadow-lg shadow-orange-200 transition-colors">
                                        Edit & Resubmit Documents
                                    </button>
                                </>
                            )}
                        </div>
                    ) : (
                        <>
                            {step <= totalSteps && <StepIndicator />}

                            {/* Step 1: Pathway */}
                            {step === 1 && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <h2 className="text-2xl font-bold text-center mb-8 text-gray-900 dark:text-white">Select Your Pathway</h2>
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div onClick={() => setPathway('regular')} className={`cursor-pointer rounded-2xl p-6 border-2 transition-all duration-300 ${pathway === 'regular' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:border-indigo-400 shadow-md transform -translate-y-1' : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'}`}>
                                            <FileText className={`w-12 h-12 mb-4 ${pathway === 'regular' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500'}`} />
                                            <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">Regular Thesis</h3>
                                            <p className="text-gray-600 dark:text-gray-400 text-sm">Standard Skripsi submission with traditional chapters.</p>
                                        </div>
                                        <div onClick={() => setPathway('obe')} className={`cursor-pointer rounded-2xl p-6 border-2 transition-all duration-300 ${pathway === 'obe' ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:border-indigo-400 shadow-md transform -translate-y-1' : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'}`}>
                                            <Globe className={`w-12 h-12 mb-4 ${pathway === 'obe' ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500'}`} />
                                            <h3 className="text-xl font-bold mb-2 text-gray-900 dark:text-white">OBE / Publication</h3>
                                            <p className="text-gray-600 dark:text-gray-400 text-sm">Outcome Based Education pathway based on published journals.</p>
                                        </div>
                                    </div>
                                    <div className="mt-8 flex justify-end">
                                        <button onClick={() => setStep(2)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium flex items-center shadow-lg shadow-indigo-200 transition-colors">
                                            Continue <ArrowRight className="ml-2 w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Step 2: Item Type */}
                            {step === 2 && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <h2 className="text-2xl font-bold text-center mb-8 text-gray-900 dark:text-white">Select Item Type</h2>
                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                        {([
                                            { value: 'thesis', label: 'Thesis', icon: FileText },
                                            { value: 'book', label: 'Book', icon: BookOpen },
                                            { value: 'article', label: 'Article', icon: Newspaper },
                                            { value: 'report', label: 'Report', icon: FileBarChart },
                                        ] as const).map((item) => (
                                            <div key={item.value} onClick={() => setItemType(item.value)}
                                                className={`cursor-pointer rounded-2xl p-5 border-2 transition-all duration-300 text-center ${itemType === item.value ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:border-indigo-400 shadow-md transform -translate-y-1' : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-500'}`}>
                                                <item.icon className={`w-10 h-10 mx-auto mb-3 ${itemType === item.value ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-gray-500'}`} />
                                                <p className="font-bold text-gray-900 dark:text-white">{item.label}</p>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="mt-8 flex justify-between">
                                        <button onClick={() => setStep(1)} className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-medium flex items-center transition-colors">
                                            <ArrowLeft className="mr-2 w-5 h-5" /> Back
                                        </button>
                                        <button onClick={() => setStep(3)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium flex items-center shadow-lg shadow-indigo-200 transition-colors">
                                            Continue <ArrowRight className="ml-2 w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Step 3: Metadata */}
                            {step === 3 && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Enter Metadata</h2>
                                    <div className="space-y-5">
                                        <div>
                                            <label className={labelClass}>Title *</label>
                                            <input type="text" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Full title of your work..." />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Abstract</label>
                                            <textarea rows={4} className={inputClass} value={abstractText} onChange={(e) => setAbstractText(e.target.value)} placeholder="Brief summary of your work..." />
                                        </div>
                                        <div>
                                            <label className={labelClass}>Keywords</label>
                                            <input type="text" className={inputClass} value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="e.g., machine learning, education, ..." />
                                        </div>

                                        {/* Authors section */}
                                        <div className="border border-gray-200 dark:border-gray-600 rounded-xl p-4">
                                            <div className="flex justify-between items-center mb-3">
                                                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Authors</label>
                                                <button type="button" onClick={addAuthor} className="text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 text-sm font-medium flex items-center">
                                                    <Plus className="w-4 h-4 mr-1" /> Add Author
                                                </button>
                                            </div>
                                            {authors.map((author, idx) => (
                                                <div key={idx} className="grid grid-cols-1 md:grid-cols-5 gap-3 mb-3">
                                                    <div className="md:col-span-2">
                                                        <input type="text" className={inputClass} value={author.name} onChange={(e) => updateAuthor(idx, 'name', e.target.value)}
                                                            placeholder={idx === 0 ? "First Author Name" : `Author ${idx + 1} Name`} />
                                                    </div>
                                                    <div className="md:col-span-2">
                                                        <input type="email" className={inputClass} value={author.email} onChange={(e) => updateAuthor(idx, 'email', e.target.value)}
                                                            placeholder="email@example.com" />
                                                    </div>
                                                    {authors.length > 1 && (
                                                        <button type="button" onClick={() => removeAuthor(idx)} className="text-red-500 hover:text-red-700 p-2 self-center">
                                                            <Trash2 className="w-5 h-5" />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>

                                        <div className="grid md:grid-cols-2 gap-4">
                                            <div>
                                                <label className={labelClass}>Faculty</label>
                                                <input type="text" className={inputClass} value={faculty} onChange={(e) => setFaculty(e.target.value)} placeholder="e.g., Faculty of Engineering" />
                                            </div>
                                            <div>
                                                <label className={labelClass}>Study Program</label>
                                                <input type="text" className={inputClass} value={studyProgram} onChange={(e) => setStudyProgram(e.target.value)} placeholder="e.g., Informatics" />
                                            </div>
                                        </div>

                                        <div>
                                            <label className={labelClass}>Student ID Number (NIM)</label>
                                            <input type="text" className={inputClass} value={studentIdNumber} onChange={(e) => setStudentIdNumber(e.target.value)} placeholder="e.g., L200210xxx" />
                                        </div>

                                        <div>
                                            <label className={labelClass}>References</label>
                                            <p className="text-xs text-gray-400 dark:text-gray-500 mb-1.5">Enter your complete bibliography / reference list below. One reference per line.</p>
                                            <textarea
                                                className={`${inputClass} min-h-[160px] resize-y`}
                                                value={bibliography}
                                                onChange={(e) => setBibliography(e.target.value)}
                                                placeholder={"[1] Author, A. (2024). Title of the Article. Journal Name, Vol(Issue), pp. DOI\n[2] Author, B., & Author, C. (2023). Book Title. Publisher.\n[3] ..."}
                                                rows={6}
                                            />
                                        </div>

                                        {pathway === 'obe' && (
                                            <div className="grid md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className={labelClass}>Publication URL / DOI</label>
                                                    <input type="url" className={inputClass} value={publicationUrl} onChange={(e) => setPublicationUrl(e.target.value)} placeholder="https://doi.org/..." />
                                                </div>
                                                <div>
                                                    <label className={labelClass}>Journal/Conference Name</label>
                                                    <input type="text" className={inputClass} value={conferenceName} onChange={(e) => setConferenceName(e.target.value)} placeholder="IEEE Conference 2026" />
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                    <div className="mt-8 flex justify-between">
                                        <button onClick={() => setStep(2)} className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-medium flex items-center transition-colors">
                                            <ArrowLeft className="mr-2 w-5 h-5" /> Back
                                        </button>
                                        <button onClick={() => setStep(4)} disabled={!title} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium flex items-center shadow-lg shadow-indigo-200 transition-colors disabled:opacity-50">
                                            Next <ArrowRight className="ml-2 w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Step 4: File Upload with Descriptions */}
                            {step === 4 && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <h2 className="text-2xl font-bold mb-2 text-gray-900 dark:text-white">Upload Documents</h2>
                                    <p className="text-gray-500 dark:text-gray-400 mb-6">Attach your PDF/DOCX files. Max 10 files. Add a description for each file.</p>

                                    <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-2xl p-8 text-center hover:bg-blue-50 dark:hover:bg-indigo-900/20 transition-colors relative cursor-pointer group">
                                        <input type="file" multiple accept=".pdf,.docx,.doc" onChange={handleFileChange} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                                        <div className="pointer-events-none">
                                            <UploadCloud className="w-16 h-16 text-indigo-400 mx-auto mb-4 group-hover:scale-110 transition-transform" />
                                            <p className="text-lg font-medium text-gray-700 dark:text-gray-300">Drag & drop files or click to browse</p>
                                        </div>
                                    </div>

                                    {files.length > 0 && (
                                        <div className="mt-6 space-y-4">
                                            <h4 className="font-semibold text-sm text-gray-700 dark:text-gray-300 uppercase tracking-wider">Selected Files</h4>
                                            {files.map((fileObj, idx) => (
                                                <div key={idx} className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-600 transition-colors">
                                                    <div className="flex justify-between items-center mb-3">
                                                        <div className="flex items-center truncate mr-4">
                                                            <FileText className="w-5 h-5 text-indigo-500 dark:text-indigo-400 mr-3 flex-shrink-0" />
                                                            <span className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{fileObj.file.name}</span>
                                                        </div>
                                                        <button onClick={() => removeFile(idx)} className="text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 text-sm font-medium px-2 py-1 bg-red-50 dark:bg-red-900/30 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/50 flex-shrink-0 transition-colors">
                                                            Remove
                                                        </button>
                                                    </div>
                                                    <div className="flex flex-col sm:flex-row gap-2">
                                                        <select
                                                            value={FILE_DESCRIPTION_OPTIONS.includes(fileObj.description) ? fileObj.description : ''}
                                                            onChange={(e) => updateFileDescription(idx, e.target.value)}
                                                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                        >
                                                            <option value="">-- Select a description --</option>
                                                            {FILE_DESCRIPTION_OPTIONS.map(opt => (<option key={opt} value={opt}>{opt}</option>))}
                                                        </select>
                                                        <input
                                                            type="text"
                                                            placeholder="Or type a custom description..."
                                                            value={FILE_DESCRIPTION_OPTIONS.includes(fileObj.description) ? '' : fileObj.description}
                                                            onChange={(e) => updateFileDescription(idx, e.target.value)}
                                                            className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="mt-8 flex justify-between">
                                        <button onClick={() => setStep(3)} className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-medium flex items-center transition-colors">
                                            <ArrowLeft className="mr-2 w-5 h-5" /> Back
                                        </button>
                                        <button onClick={() => setStep(5)} disabled={files.length === 0} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium flex items-center shadow-lg shadow-indigo-200 transition-colors disabled:opacity-50">
                                            Review <ArrowRight className="ml-2 w-5 h-5" />
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Step 5: Review & Submit */}
                            {step === 5 && (
                                <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                                    <h2 className="text-2xl font-bold mb-6 text-gray-900 dark:text-white">Review & Submit</h2>
                                    <div className="space-y-4 text-sm">
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">General</h3>
                                            <p className="text-gray-900 dark:text-white"><strong>Pathway:</strong> {pathway.toUpperCase()}</p>
                                            <p className="text-gray-900 dark:text-white"><strong>Item Type:</strong> {itemType.charAt(0).toUpperCase() + itemType.slice(1)}</p>
                                            <p className="text-gray-900 dark:text-white"><strong>Title:</strong> {title}</p>
                                            {abstractText && <p className="text-gray-900 dark:text-white"><strong>Abstract:</strong> {abstractText.substring(0, 200)}...</p>}
                                            {keywords && <p className="text-gray-900 dark:text-white"><strong>Keywords:</strong> {keywords}</p>}
                                        </div>
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">Academic Info</h3>
                                            {authors.filter(a => a.name).map((a, i) => (
                                                <p key={i} className="text-gray-900 dark:text-white"><strong>Author {i + 1}:</strong> {a.name} ({a.email})</p>
                                            ))}
                                            {faculty && <p className="text-gray-900 dark:text-white"><strong>Faculty:</strong> {faculty}</p>}
                                            {studyProgram && <p className="text-gray-900 dark:text-white"><strong>Study Program:</strong> {studyProgram}</p>}
                                            {studentIdNumber && <p className="text-gray-900 dark:text-white"><strong>NIM:</strong> {studentIdNumber}</p>}
                                            {bibliography && (
                                                <div>
                                                    <strong className="text-gray-900 dark:text-white">References:</strong>
                                                    <pre className="text-gray-700 dark:text-gray-300 text-sm whitespace-pre-wrap mt-1 bg-gray-100 dark:bg-gray-800 rounded-lg p-3 max-h-48 overflow-y-auto">{bibliography}</pre>
                                                </div>
                                            )}
                                        </div>
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-gray-500 dark:text-gray-400 text-xs uppercase tracking-wider mb-2">Uploaded Files ({files.length})</h3>
                                            {files.map((f, i) => (
                                                <p key={i} className="text-gray-900 dark:text-white"><strong>{f.file.name}</strong> — {f.description || 'No description'}</p>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="mt-8 flex justify-between">
                                        <button onClick={() => setStep(4)} className="bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-6 py-3 rounded-xl font-medium flex items-center transition-colors">
                                            <ArrowLeft className="mr-2 w-5 h-5" /> Back
                                        </button>
                                        <button onClick={submitThesis} disabled={loading} className="bg-green-600 hover:bg-green-700 text-white px-8 py-3 rounded-xl font-medium shadow-lg shadow-green-200 transition-colors disabled:opacity-50">
                                            {loading ? 'Submitting...' : 'Submit Documents'}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* Step 6: Success */}
                            {step === 6 && (
                                <div className="text-center py-10">
                                    <CheckCircle className="w-24 h-24 text-green-500 dark:text-green-400 mx-auto mb-6 drop-shadow-md" />
                                    <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">Submission Successful!</h2>
                                    <p className="text-gray-600 dark:text-gray-300 max-w-md mx-auto mb-8">
                                        Your documents have been officially submitted. The administration team will review them shortly.
                                    </p>
                                    <button onClick={() => router.push('/')} className="bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-3 rounded-xl font-medium shadow-lg shadow-indigo-200 transition-colors">
                                        Return Home
                                    </button>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
