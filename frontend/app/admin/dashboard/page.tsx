'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { io, Socket } from 'socket.io-client';
import { FileText, Check, X, LogOut, Clock, CheckCircle, Search, Moon, Sun, Edit3, Eye, MessageSquare, Download, History, User, BookOpen, Paperclip, Code, ChevronUp, ChevronDown, ChevronsUpDown, Users, Activity, AlertTriangle, Lock, Unlock, Radio, Save, Pencil, UploadCloud } from 'lucide-react';

type ModalTab = 'overview' | 'metadata' | 'files' | 'history' | 'export' | 'edit';
type SortKey = 'name' | 'nim' | 'title' | 'itemType' | 'submissionDate' | 'status';
type SortDir = 'asc' | 'desc';

export default function AdminDashboard() {
    const router = useRouter();
    const [theses, setTheses] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [isDarkMode, setIsDarkMode] = useState(false);
    const [currentUser, setCurrentUser] = useState<{ id?: string; name?: string; role?: string }>({});

    // Sorting
    const [sortKey, setSortKey] = useState<SortKey>('submissionDate');
    const [sortDir, setSortDir] = useState<SortDir>('desc');

    // Pagination
    const [rowsPerPage, setRowsPerPage] = useState<number>(10);
    const [currentPage, setCurrentPage] = useState(1);

    // Modal state
    const [selectedThesis, setSelectedThesis] = useState<any>(null);
    const [showModal, setShowModal] = useState(false);
    const [activeTab, setActiveTab] = useState<ModalTab>('overview');
    const [generalNote, setGeneralNote] = useState('');
    const [fileNotes, setFileNotes] = useState<{ [fileId: string]: string }>({});

    // Admin Edit form state
    const [editForm, setEditForm] = useState<any>(null);
    const [editFileDescs, setEditFileDescs] = useState<{ [fileId: string]: string }>({});
    const [editFileAdminNotes, setEditFileAdminNotes] = useState<{ [fileId: string]: string }>({});
    const [editReplacementFiles, setEditReplacementFiles] = useState<{ [idx: number]: File | null }>({});
    const [editNewFileDesc, setEditNewFileDesc] = useState<{ [idx: number]: string }>({});
    const [editSaving, setEditSaving] = useState(false);
    const [editSaveMsg, setEditSaveMsg] = useState('');

    // Staff checking state
    const [showStaffPanel, setShowStaffPanel] = useState(false);
    const [activeChecks, setActiveChecks] = useState<any[]>([]);
    const [staffList, setStaffList] = useState<any[]>([]);
    const [checkHistory, setCheckHistory] = useState<any[]>([]);
    const [connectedStaffList, setConnectedStaffList] = useState<any[]>([]);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        const fetchTheses = async () => {
            const token = localStorage.getItem('token');
            if (!token) { router.push('/auth'); return; }
            const user = JSON.parse(localStorage.getItem('user') || '{}');
            if (user.role !== 'admin' && user.role !== 'staff') { router.push('/auth'); return; }
            setCurrentUser(user);

            try {
                const res = await axios.get('http://localhost:5000/api/thesis', {
                    headers: { Authorization: `Bearer ${token}` }
                });
                setTheses(res.data);

                // Fetch staff list & check history
                const [staffRes, historyRes] = await Promise.all([
                    axios.get('http://localhost:5000/api/thesis/staff', { headers: { Authorization: `Bearer ${token}` } }),
                    axios.get('http://localhost:5000/api/thesis/check-history', { headers: { Authorization: `Bearer ${token}` } }),
                ]);
                setStaffList(staffRes.data);
                setCheckHistory(historyRes.data);
            } catch (err) {
                console.error('Failed to fetch data', err);
            } finally {
                setLoading(false);
            }
        };
        fetchTheses();

        // Connect WebSocket
        const socket = io('http://localhost:5000');
        socketRef.current = socket;

        const user = JSON.parse(localStorage.getItem('user') || '{}');
        socket.emit('register-staff', { userId: user.id, name: user.name });

        socket.on('active-checks', (data: any) => {
            setActiveChecks(data.activeChecks || []);
            setConnectedStaffList(data.connectedStaff || []);
        });

        socket.on('check-error', (data: any) => {
            alert(data.message || 'This submission is currently being checked by another staff member.');
            setShowModal(false);
            setSelectedThesis(null);
        });

        socket.on('check-started', (data: any) => {
            // Update thesis list to reflect the lock
            setTheses(prev => prev.map(t =>
                t._id === data.thesisId ? { ...t, checkedByName: data.staffName, checkLockedAt: data.lockedAt } : t
            ));
        });

        socket.on('check-stopped', (data: any) => {
            // Remove lock from thesis list
            setTheses(prev => prev.map(t =>
                t._id === data.thesisId ? { ...t, checkedByName: null, checkedBy: null, checkLockedAt: null } : t
            ));
        });

        socket.emit('get-active-checks');

        const isDark = localStorage.getItem('theme') === 'dark' ||
            (!('theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
        setIsDarkMode(isDark);
        if (isDark) { document.documentElement.classList.add('dark'); }
        else { document.documentElement.classList.remove('dark'); }

        return () => { socket.disconnect(); };
    }, [router]);

    const toggleDarkMode = () => {
        const newTheme = !isDarkMode ? 'dark' : 'light';
        setIsDarkMode(!isDarkMode);
        localStorage.setItem('theme', newTheme);
        if (newTheme === 'dark') { document.documentElement.classList.add('dark'); }
        else { document.documentElement.classList.remove('dark'); }
    };

    const openReviewModal = (thesis: any) => {
        // Emit start-check to lock the thesis via WebSocket
        if (socketRef.current && currentUser) {
            socketRef.current.emit('start-check', {
                thesisId: thesis._id,
                staffId: currentUser.id,
                staffName: currentUser.name
            });
        }

        setSelectedThesis(thesis);
        setActiveTab('overview');
        setGeneralNote(thesis.notes || '');
        const notes: { [k: string]: string } = {};
        thesis.files?.forEach((f: any) => { if (f._id) notes[f._id] = f.adminNote || ''; });
        setFileNotes(notes);

        // Initialize edit form
        setEditForm({
            title: thesis.title || '',
            abstract: thesis.abstract || '',
            keywords: thesis.keywords || '',
            itemType: thesis.itemType || 'thesis',
            pathway: thesis.pathway || 'regular',
            faculty: thesis.faculty || '',
            studyProgram: thesis.studyProgram || '',
            studentIdNumber: thesis.studentIdNumber || '',
            bibliography: thesis.bibliography || '',
            publicationUrl: thesis.publicationUrl || '',
            conferenceName: thesis.conferenceName || '',
            authors: thesis.authors ? JSON.parse(JSON.stringify(thesis.authors)) : [],
        });
        const fileDescs: { [k: string]: string } = {};
        const fileAdminNotes: { [k: string]: string } = {};
        thesis.files?.forEach((f: any) => {
            if (f._id) {
                fileDescs[f._id] = f.description || '';
                fileAdminNotes[f._id] = f.adminNote || '';
            }
        });
        setEditFileDescs(fileDescs);
        setEditFileAdminNotes(fileAdminNotes);
        setEditReplacementFiles({});
        setEditNewFileDesc({});
        setEditSaveMsg('');

        setShowModal(true);
    };

    const closeReviewModal = () => {
        // Emit stop-check to release the lock via WebSocket
        if (socketRef.current && selectedThesis && currentUser) {
            socketRef.current.emit('stop-check', {
                thesisId: selectedThesis._id,
                staffId: currentUser.id,
                staffName: currentUser.name,
                action: 'released'
            });
        }
        setShowModal(false);
        setSelectedThesis(null);
    };

    const updateStatus = async (id: string, status: string) => {
        try {
            const token = localStorage.getItem('token');
            const fNotes = Object.entries(fileNotes).map(([fileId, note]) => ({ fileId, note }));
            const data: any = { status, notes: generalNote, fileNotes: fNotes };
            const res = await axios.put(`http://localhost:5000/api/thesis/${id}/status`, data,
                { headers: { Authorization: `Bearer ${token}` } }
            );
            setTheses(prev => prev.map(t => t._id === id ? res.data.thesis : t));

            // Release WebSocket lock after status change
            if (socketRef.current && currentUser) {
                socketRef.current.emit('stop-check', {
                    thesisId: id,
                    staffId: currentUser.id,
                    staffName: currentUser.name,
                    action: 'completed'
                });
            }
            setShowModal(false);
            setSelectedThesis(null);
        } catch (err) {
            alert('Failed to update status');
        }
    };

    const exportFile = async (thesisId: string, format: 'bibtex' | 'eprints') => {
        try {
            const token = localStorage.getItem('token');
            const url = `http://localhost:5000/api/thesis/${thesisId}/export/${format}`;
            const response = await axios.get(url, { headers: { Authorization: `Bearer ${token}` }, responseType: 'blob' });
            const blobUrl = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = blobUrl;
            link.setAttribute('download', format === 'bibtex' ? `export.bib` : `export.xml`);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
        } catch (err) {
            alert(`Export failed for ${format}`);
        }
    };

    const saveEdit = async () => {
        if (!selectedThesis || !editForm) return;
        setEditSaving(true);
        setEditSaveMsg('');
        try {
            const token = localStorage.getItem('token');
            const formData = new FormData();

            // Append all metadata fields
            Object.entries(editForm).forEach(([key, val]) => {
                if (key === 'authors') {
                    formData.append('authors', JSON.stringify(val));
                } else {
                    formData.append(key, val as string);
                }
            });

            // Existing file description updates
            const fileDescArr = selectedThesis.files?.map((f: any) => ({
                fileId: f._id,
                description: editFileDescs[f._id] ?? f.description ?? '',
                adminNote: editFileAdminNotes[f._id] ?? f.adminNote ?? '',
            })) || [];
            formData.append('fileDescriptions', JSON.stringify(fileDescArr));

            // New replacement files
            const replacementIndices: number[] = [];
            const newFileDescArr: string[] = [];
            Object.entries(editReplacementFiles).forEach(([idxStr, file]) => {
                if (file) {
                    const idx = parseInt(idxStr);
                    formData.append('files', file);
                    replacementIndices.push(idx);
                    newFileDescArr.push(editNewFileDesc[idx] || '');
                }
            });
            formData.append('fileReplacementIndices', JSON.stringify(replacementIndices));
            formData.append('newFileDescriptions', JSON.stringify(newFileDescArr));

            const res = await axios.put(
                `http://localhost:5000/api/thesis/${selectedThesis._id}/edit`,
                formData,
                { headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'multipart/form-data' } }
            );

            const updated = res.data.thesis;
            setTheses(prev => prev.map(t => t._id === updated._id ? updated : t));
            setSelectedThesis(updated);

            // Reset edit state from fresh data
            const fileDescs: { [k: string]: string } = {};
            const fileAdminNotesNew: { [k: string]: string } = {};
            updated.files?.forEach((f: any) => {
                if (f._id) {
                    fileDescs[f._id] = f.description || '';
                    fileAdminNotesNew[f._id] = f.adminNote || '';
                }
            });
            setEditFileDescs(fileDescs);
            setEditFileAdminNotes(fileAdminNotesNew);
            setEditReplacementFiles({});
            setEditNewFileDesc({});
            setEditSaveMsg('✅ Changes saved successfully!');
        } catch (err: any) {
            setEditSaveMsg('❌ Failed to save: ' + (err.response?.data?.error || err.message));
        } finally {
            setEditSaving(false);
        }
    };

    const handleLogout = () => { localStorage.clear(); router.push('/auth'); };

    // ===== Sorting logic =====
    const handleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDir('asc');
        }
        setCurrentPage(1);
    };

    const SortIcon = ({ columnKey }: { columnKey: SortKey }) => {
        if (sortKey !== columnKey) return <ChevronsUpDown className="w-3.5 h-3.5 ml-1 opacity-40" />;
        return sortDir === 'asc' ? <ChevronUp className="w-3.5 h-3.5 ml-1" /> : <ChevronDown className="w-3.5 h-3.5 ml-1" />;
    };

    // ===== Filtered, sorted, paginated data =====
    // When NOT searching: hide approved submissions (they're done, out of the queue)
    // When searching: show ALL submissions including approved (so they're always findable)
    const isSearching = searchTerm.trim().length > 0;

    const processedTheses = useMemo(() => {
        let result = theses;

        // If searching, match across all statuses
        if (isSearching) {
            const term = searchTerm.toLowerCase();
            result = result.filter(t =>
                t.title?.toLowerCase().includes(term) ||
                t.student?.name?.toLowerCase().includes(term) ||
                t.student?.nim?.toLowerCase().includes(term) ||
                t.status?.toLowerCase().includes(term)
            );
        } else {
            // Not searching: show only pending and revision (active queue)
            result = result.filter(t => t.status === 'pending' || t.status === 'revision');
        }

        result.sort((a, b) => {
            let valA: any, valB: any;
            switch (sortKey) {
                case 'name': valA = a.student?.name?.toLowerCase() || ''; valB = b.student?.name?.toLowerCase() || ''; break;
                case 'nim': valA = a.student?.nim?.toLowerCase() || ''; valB = b.student?.nim?.toLowerCase() || ''; break;
                case 'title': valA = a.title?.toLowerCase() || ''; valB = b.title?.toLowerCase() || ''; break;
                case 'itemType': valA = a.itemType?.toLowerCase() || ''; valB = b.itemType?.toLowerCase() || ''; break;
                case 'submissionDate': valA = new Date(a.submissionDate).getTime(); valB = new Date(b.submissionDate).getTime(); break;
                case 'status': valA = a.status || ''; valB = b.status || ''; break;
                default: valA = ''; valB = '';
            }
            if (valA < valB) return sortDir === 'asc' ? -1 : 1;
            if (valA > valB) return sortDir === 'asc' ? 1 : -1;
            return 0;
        });

        return result;
    }, [theses, searchTerm, sortKey, sortDir, isSearching]);

    const totalFiltered = processedTheses.length;
    const totalPages = rowsPerPage === 0 ? 1 : Math.ceil(totalFiltered / rowsPerPage);
    const paginatedTheses = rowsPerPage === 0 ? processedTheses : processedTheses.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

    // Reset page when search changes
    useEffect(() => { setCurrentPage(1); }, [searchTerm]);

    const getHistoryIcon = (action: string) => {
        switch (action) {
            case 'submitted': return <CheckCircle className="w-4 h-4 text-blue-500" />;
            case 'resubmitted': return <Edit3 className="w-4 h-4 text-indigo-500" />;
            case 'revision_requested': return <Edit3 className="w-4 h-4 text-orange-500" />;
            case 'approved': return <Check className="w-4 h-4 text-green-500" />;
            case 'rejected': return <X className="w-4 h-4 text-red-500" />;
            case 'admin_edited': return <Pencil className="w-4 h-4 text-violet-500" />;
            default: return <Clock className="w-4 h-4 text-gray-400" />;
        }
    };

    const getHistoryLabel = (action: string) => {
        switch (action) {
            case 'submitted': return 'Submitted';
            case 'resubmitted': return 'Resubmitted';
            case 'revision_requested': return 'Revision Requested';
            case 'approved': return 'Approved';
            case 'rejected': return 'Rejected';
            case 'admin_edited': return 'Admin Edited';
            default: return action;
        }
    };

    const tabBtnClass = (tab: ModalTab) =>
        `px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeTab === tab
            ? 'bg-indigo-600 text-white shadow-sm'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 hover:text-gray-900 dark:hover:text-gray-200'
        }`;

    const MetaRow = ({ label, value }: { label: string; value: any }) => {
        if (!value) return null;
        return (
            <div className="flex items-start py-2.5 border-b border-gray-100 dark:border-gray-700 last:border-0">
                <span className="w-36 flex-shrink-0 text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500 pt-0.5">{label}</span>
                <span className="flex-1 text-sm text-gray-900 dark:text-white">{value}</span>
            </div>
        );
    };

    const thClass = "p-4 cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors";

    return (
        <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col font-sans transition-colors duration-300">
            {/* Navbar */}
            <nav className="bg-indigo-700 dark:bg-gray-800 text-white shadow-md w-full sticky top-0 z-50 transition-colors">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                        <span className="text-xl font-bold tracking-tight">UMS Administrator</span>
                        {currentUser.name && (
                            <div className="hidden sm:flex items-center space-x-2 bg-white/10 backdrop-blur-sm px-3 py-1.5 rounded-lg">
                                <User className="w-4 h-4 text-indigo-200" />
                                <span className="text-sm font-medium text-white">{currentUser.name}</span>
                                <span className={`text-xs px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ${currentUser.role === 'admin' ? 'bg-amber-400/20 text-amber-300' : 'bg-emerald-400/20 text-emerald-300'}`}>{currentUser.role}</span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center space-x-3">
                        <button onClick={() => setShowStaffPanel(!showStaffPanel)} className={`relative flex items-center space-x-2 px-4 py-2 rounded-lg transition-colors font-medium text-sm ${showStaffPanel ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-500 dark:bg-gray-700 dark:hover:bg-gray-600 text-indigo-100'}`}>
                            <Activity className="w-4 h-4" />
                            <span>Staff Checks</span>
                            {activeChecks.length > 0 && (
                                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold animate-pulse">{activeChecks.length}</span>
                            )}
                        </button>
                        <button onClick={toggleDarkMode} className="p-2 text-indigo-100 hover:text-white dark:text-gray-400 dark:hover:text-gray-200 hover:bg-indigo-600 dark:hover:bg-gray-700 rounded-lg transition-colors" aria-label="Toggle Dark Mode">
                            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                        </button>
                        <button onClick={handleLogout} className="flex items-center space-x-2 bg-indigo-800 hover:bg-indigo-900 dark:bg-gray-700 dark:hover:bg-gray-600 px-4 py-2 rounded-lg transition-colors font-medium text-sm">
                            <LogOut className="w-4 h-4" /> <span>Logout</span>
                        </button>
                    </div>
                </div>
            </nav>

            {/* ===== Staff Checks Panel ===== */}
            {showStaffPanel && (
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full mt-6">
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                        <div className="p-6 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                                <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl flex items-center justify-center">
                                    <Radio className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">Real-time Staff Checks</h2>
                                    <p className="text-xs text-gray-400">{connectedStaffList.length} staff online · {activeChecks.length} active check(s)</p>
                                </div>
                            </div>
                            <button onClick={() => setShowStaffPanel(false)} className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className={`grid ${currentUser.role === 'admin' ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-0 divide-y lg:divide-y-0 lg:divide-x divide-gray-100 dark:divide-gray-700`}>
                            {/* Active Checks */}
                            <div className="p-5">
                                <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center">
                                    <Lock className="w-4 h-4 mr-2 text-red-500" /> Currently Checking ({activeChecks.length})
                                </h3>
                                {activeChecks.length === 0 ? (
                                    <p className="text-sm text-gray-400 dark:text-gray-500 italic">No submissions being checked right now.</p>
                                ) : (
                                    <div className="space-y-3 max-h-64 overflow-y-auto">
                                        {activeChecks.map((check: any, i: number) => (
                                            <div key={i} className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-xl p-3">
                                                <div className="flex items-center justify-between mb-1">
                                                    <span className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center">
                                                        <Lock className="w-3 h-3 mr-1" /> {check.staffName}
                                                    </span>
                                                    <span className="text-xs text-red-400">{check.lockedAt ? new Date(check.lockedAt).toLocaleTimeString() : ''}</span>
                                                </div>
                                                <p className="text-sm text-gray-700 dark:text-gray-300 font-medium truncate">{check.title}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{check.studentName} ({check.studentNim})</p>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Staff List — Admin only */}
                            {currentUser.role === 'admin' && (
                                <div className="p-5">
                                    <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center">
                                        <Users className="w-4 h-4 mr-2 text-indigo-500" /> Staff Accounts ({staffList.length})
                                    </h3>
                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                        {staffList.map((staff: any) => (
                                            <div key={staff._id} className="flex items-center justify-between p-2.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                                <div className="flex items-center space-x-2.5">
                                                    <div className={`w-2 h-2 rounded-full ${connectedStaffList.some((cs: any) => cs.name === staff.name) ? 'bg-green-500 animate-pulse' : 'bg-gray-300 dark:bg-gray-600'}`} />
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200">{staff.name}</p>
                                                        <p className="text-xs text-gray-400">{staff.email}</p>
                                                    </div>
                                                </div>
                                                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full">{staff.totalChecks} checks</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Check History */}
                            <div className="p-5">
                                <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center">
                                    <History className="w-4 h-4 mr-2 text-amber-500" /> {currentUser.role === 'staff' ? 'My History' : 'All Staff History'}
                                </h3>
                                <div className="space-y-2 max-h-64 overflow-y-auto">
                                    {checkHistory.length === 0 ? (
                                        <p className="text-sm text-gray-400 dark:text-gray-500 italic">No check history yet.</p>
                                    ) : (
                                        checkHistory.slice(0, 30).map((h: any, i: number) => {
                                            const actionConfig: Record<string, { bg: string; icon: any; label: string }> = {
                                                'started': { bg: 'bg-blue-100 dark:bg-blue-900/30', icon: <Lock className="w-3 h-3 text-blue-500" />, label: 'started checking' },
                                                'completed': { bg: 'bg-green-100 dark:bg-green-900/30', icon: <Check className="w-3 h-3 text-green-500" />, label: 'completed check' },
                                                'released': { bg: 'bg-gray-100 dark:bg-gray-800', icon: <Unlock className="w-3 h-3 text-gray-400" />, label: 'released' },
                                                'approved': { bg: 'bg-emerald-100 dark:bg-emerald-900/30', icon: <CheckCircle className="w-3 h-3 text-emerald-500" />, label: 'approved' },
                                                'rejected': { bg: 'bg-red-100 dark:bg-red-900/30', icon: <X className="w-3 h-3 text-red-500" />, label: 'rejected' },
                                                'revision_requested': { bg: 'bg-orange-100 dark:bg-orange-900/30', icon: <Edit3 className="w-3 h-3 text-orange-500" />, label: 'requested revision for' },
                                            };
                                            const config = actionConfig[h.action] || actionConfig['released'];
                                            return (
                                                <div key={i} className="flex items-start space-x-2.5 p-2.5 bg-gray-50 dark:bg-gray-900/50 rounded-xl border border-gray-100 dark:border-gray-700">
                                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${config.bg}`}>
                                                        {config.icon}
                                                    </div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                                            {currentUser.role === 'admin' && <><span className="font-semibold text-gray-700 dark:text-gray-200">{h.staffName}</span>{' '}</>}
                                                            {config.label}
                                                        </p>
                                                        {h.studentName && (
                                                            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-medium">
                                                                👤 {h.studentName} {h.studentNim && `(${h.studentNim})`}
                                                            </p>
                                                        )}
                                                        <p className="text-xs text-gray-400 dark:text-gray-500 truncate">{h.thesisTitle}</p>
                                                        <p className="text-xs text-gray-300 dark:text-gray-600">{new Date(h.startedAt || h.endedAt).toLocaleString()}</p>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-1">Thesis Submissions</h1>
                        <p className="text-gray-500 dark:text-gray-400">
                            {isSearching
                                ? `Search results: ${totalFiltered} of ${theses.length} total`
                                : `Queue: ${totalFiltered} in review · ${theses.filter(t => t.status === 'approved').length} approved · ${theses.filter(t => t.status === 'rejected').length} rejected (use search to find)`
                            }
                        </p>
                    </div>
                    <div className="relative w-full md:w-80">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
                        <input type="text" placeholder="Search all submissions (incl. approved)..." className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-xl shadow-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                </div>

                {/* Rows per page selector */}
                <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-500 dark:text-gray-400">Show</span>
                        <select value={rowsPerPage} onChange={(e) => { setRowsPerPage(Number(e.target.value)); setCurrentPage(1); }} className="px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-900 dark:text-white rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none">
                            <option value={10}>10</option>
                            <option value={20}>20</option>
                            <option value={50}>50</option>
                            <option value={100}>100</option>
                            <option value={0}>ALL</option>
                        </select>
                        <span className="text-sm text-gray-500 dark:text-gray-400">entries</span>
                    </div>
                    {rowsPerPage > 0 && totalPages > 1 && (
                        <div className="flex items-center gap-1">
                            <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1.5 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                                Prev
                            </button>
                            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                let page: number;
                                if (totalPages <= 5) { page = i + 1; }
                                else if (currentPage <= 3) { page = i + 1; }
                                else if (currentPage >= totalPages - 2) { page = totalPages - 4 + i; }
                                else { page = currentPage - 2 + i; }
                                return (
                                    <button key={page} onClick={() => setCurrentPage(page)} className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${currentPage === page ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                                        {page}
                                    </button>
                                );
                            })}
                            <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1.5 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                                Next
                            </button>
                        </div>
                    )}
                </div>

                {loading ? (
                    <div className="flex justify-center items-center h-64">
                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 dark:border-indigo-400"></div>
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden transition-colors">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-gray-50 dark:bg-gray-900/50 border-b border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 font-semibold text-xs uppercase tracking-wider">
                                        <th className="p-4 pl-6 text-center w-12 text-gray-400">#</th>
                                        <th className={thClass} onClick={() => handleSort('name')}>
                                            <div className="flex items-center">Name <SortIcon columnKey="name" /></div>
                                        </th>
                                        <th className={thClass} onClick={() => handleSort('nim')}>
                                            <div className="flex items-center">NIM <SortIcon columnKey="nim" /></div>
                                        </th>
                                        <th className={thClass} onClick={() => handleSort('title')}>
                                            <div className="flex items-center">Title <SortIcon columnKey="title" /></div>
                                        </th>
                                        <th className={thClass} onClick={() => handleSort('itemType')}>
                                            <div className="flex items-center">Type <SortIcon columnKey="itemType" /></div>
                                        </th>
                                        <th className={thClass} onClick={() => handleSort('submissionDate')}>
                                            <div className="flex items-center">Submitted <SortIcon columnKey="submissionDate" /></div>
                                        </th>
                                        <th className={thClass} onClick={() => handleSort('status')}>
                                            <div className="flex items-center">Status <SortIcon columnKey="status" /></div>
                                        </th>
                                        <th className="p-4 pr-6 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                    {paginatedTheses.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="p-8 text-center text-gray-500 dark:text-gray-400">No submissions found.</td>
                                        </tr>
                                    ) : paginatedTheses.map((thesis, index) => (
                                        <tr key={thesis._id} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                                            <td className="p-4 pl-6 align-top text-center text-gray-400 dark:text-gray-500 font-medium text-sm">
                                                {(currentPage - 1) * rowsPerPage + index + 1}
                                            </td>
                                            <td className="p-4 align-top">
                                                <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{thesis.student?.name}</span>
                                            </td>
                                            <td className="p-4 align-top">
                                                <span className="text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded text-xs font-semibold">{thesis.student?.nim || 'N/A'}</span>
                                            </td>
                                            <td className="p-4 align-top max-w-[250px]">
                                                <div className="font-medium text-gray-900 dark:text-gray-100 text-sm line-clamp-2" title={thesis.title}>{thesis.title}</div>
                                            </td>
                                            <td className="p-4 align-top">
                                                <div className="flex flex-col gap-1">
                                                    <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider inline-block w-fit ${thesis.pathway === 'regular' ? 'bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300' : 'bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300'}`}>
                                                        {thesis.pathway}
                                                    </span>
                                                    {thesis.itemType && (
                                                        <span className="px-2 py-0.5 rounded text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 capitalize inline-block w-fit">{thesis.itemType}</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 align-top">
                                                <div className="text-xs text-gray-700 dark:text-gray-300 space-y-0.5">
                                                    <div className="flex items-center">
                                                        <Clock className="w-3 h-3 mr-1 text-gray-400 flex-shrink-0" />
                                                        {new Date(thesis.submissionDate).toLocaleString()}
                                                    </div>
                                                    {thesis.lastRevisionDate && (
                                                        <div className="flex items-center text-orange-500">
                                                            <Edit3 className="w-3 h-3 mr-1 flex-shrink-0" />
                                                            {new Date(thesis.lastRevisionDate).toLocaleString()}
                                                        </div>
                                                    )}
                                                    {thesis.history && thesis.history.length > 1 && (
                                                        <span className="text-xs text-indigo-500 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/20 px-1.5 py-0.5 rounded inline-flex items-center">
                                                            <History className="w-3 h-3 mr-0.5" /> {thesis.history.length} events
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="p-4 align-top">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border
                                                    ${thesis.status === 'pending' ? 'bg-yellow-50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 border-yellow-200 dark:border-yellow-700/50' :
                                                        thesis.status === 'revision' ? 'bg-orange-50 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-700/50' :
                                                            thesis.status === 'approved' ? 'bg-green-50 dark:bg-green-900/30 text-green-700 dark:text-green-400 border-green-200 dark:border-green-700/50' :
                                                                'bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-400 border-red-200 dark:border-red-700/50'}`}>
                                                    {thesis.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                                                    {thesis.status === 'revision' && <Edit3 className="w-3 h-3 mr-1" />}
                                                    {thesis.status === 'approved' && <CheckCircle className="w-3 h-3 mr-1" />}
                                                    {thesis.status === 'rejected' && <X className="w-3 h-3 mr-1" />}
                                                    <span className="capitalize">{thesis.status}</span>
                                                </span>
                                                {thesis.checkedByName && (
                                                    <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/50">
                                                        <Lock className="w-3 h-3 mr-1" /> {thesis.checkedByName}
                                                    </span>
                                                )}
                                            </td>
                                            <td className="p-4 pr-6 align-top text-right">
                                                <button onClick={() => openReviewModal(thesis)} className="bg-indigo-500 hover:bg-indigo-600 text-white p-2 rounded-lg shadow-sm transition-colors inline-flex items-center" title="Review Details">
                                                    <Eye className="w-4 h-4" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        {/* Pagination Footer */}
                        {rowsPerPage > 0 && totalPages > 1 && (
                            <div className="flex items-center justify-between px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/30">
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Showing {(currentPage - 1) * rowsPerPage + 1}–{Math.min(currentPage * rowsPerPage, totalFiltered)} of {totalFiltered}
                                </p>
                                <div className="flex items-center gap-1">
                                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1} className="px-3 py-1.5 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                                        Prev
                                    </button>
                                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                                        let page: number;
                                        if (totalPages <= 5) { page = i + 1; }
                                        else if (currentPage <= 3) { page = i + 1; }
                                        else if (currentPage >= totalPages - 2) { page = totalPages - 4 + i; }
                                        else { page = currentPage - 2 + i; }
                                        return (
                                            <button key={page} onClick={() => setCurrentPage(page)} className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${currentPage === page ? 'bg-indigo-600 text-white' : 'bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                                                {page}
                                            </button>
                                        );
                                    })}
                                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages} className="px-3 py-1.5 text-sm font-medium bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
                                        Next
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* ====== Review Modal ====== */}
            {showModal && selectedThesis && (
                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={closeReviewModal}>
                    <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col animate-in zoom-in duration-300" onClick={(e) => e.stopPropagation()}>

                        {/* Modal Header */}
                        <div className="p-5 border-b border-gray-200 dark:border-gray-700 flex justify-between items-start flex-shrink-0 rounded-t-2xl">
                            <div>
                                <h2 className="text-xl font-bold text-gray-900 dark:text-white">Submission Review</h2>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">{selectedThesis.student?.name} — {selectedThesis.student?.nim}</p>
                            </div>
                            <button onClick={closeReviewModal} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700">
                                <X className="w-6 h-6" />
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="px-5 pt-3 pb-0 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
                            <div className="flex space-x-1 overflow-x-auto pb-3">
                                <button onClick={() => setActiveTab('overview')} className={tabBtnClass('overview')}><User className="w-4 h-4 inline mr-1.5 -mt-0.5" />Overview</button>
                                <button onClick={() => setActiveTab('metadata')} className={tabBtnClass('metadata')}><BookOpen className="w-4 h-4 inline mr-1.5 -mt-0.5" />Metadata</button>
                                <button onClick={() => setActiveTab('files')} className={tabBtnClass('files')}><Paperclip className="w-4 h-4 inline mr-1.5 -mt-0.5" />Files ({selectedThesis.files?.length || 0})</button>
                                <button onClick={() => setActiveTab('history')} className={tabBtnClass('history')}><History className="w-4 h-4 inline mr-1.5 -mt-0.5" />Changelog ({selectedThesis.history?.length || 0})</button>
                                <button onClick={() => setActiveTab('export')} className={tabBtnClass('export')}><Code className="w-4 h-4 inline mr-1.5 -mt-0.5" />Export</button>
                                <button onClick={() => { setActiveTab('edit'); setEditSaveMsg(''); }} className={tabBtnClass('edit')}><Pencil className="w-4 h-4 inline mr-1.5 -mt-0.5" />Edit</button>
                            </div>
                        </div>

                        {/* Tab Content */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-5">

                            {/* === Overview Tab === */}
                            {activeTab === 'overview' && (
                                <>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Student</h3>
                                            <MetaRow label="Name" value={selectedThesis.student?.name} />
                                            <MetaRow label="NIM" value={selectedThesis.student?.nim} />
                                            <MetaRow label="Email" value={selectedThesis.student?.email} />
                                            <MetaRow label="Student ID" value={selectedThesis.studentIdNumber} />
                                        </div>
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Submission</h3>
                                            <MetaRow label="Status" value={<span className="capitalize font-semibold">{selectedThesis.status}</span>} />
                                            <MetaRow label="Created" value={new Date(selectedThesis.submissionDate).toLocaleString()} />
                                            <MetaRow label="Last Revised" value={selectedThesis.lastRevisionDate ? new Date(selectedThesis.lastRevisionDate).toLocaleString() : '—'} />
                                            <MetaRow label="Approved by" value={selectedThesis.approvedBy?.name || '—'} />
                                        </div>
                                    </div>

                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Quick Summary</h3>
                                        <MetaRow label="Title" value={selectedThesis.title} />
                                        <MetaRow label="Type" value={<span className="capitalize">{selectedThesis.itemType || 'thesis'}</span>} />
                                        <MetaRow label="Pathway" value={<span className="uppercase">{selectedThesis.pathway}</span>} />
                                        <MetaRow label="Faculty" value={selectedThesis.faculty} />
                                        <MetaRow label="Program" value={selectedThesis.studyProgram} />
                                    </div>

                                    {selectedThesis.status === 'pending' && (
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">General Notes / Feedback</label>
                                            <textarea rows={3} value={generalNote} onChange={(e) => setGeneralNote(e.target.value)} placeholder="General feedback for the student..." className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none transition-colors" />
                                        </div>
                                    )}
                                </>
                            )}

                            {/* === Metadata Tab === */}
                            {activeTab === 'metadata' && (
                                <>
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3 flex items-center"><FileText className="w-4 h-4 mr-1.5" />Core Details</h3>
                                        <MetaRow label="Title" value={selectedThesis.title} />
                                        <MetaRow label="Item Type" value={<span className="capitalize">{selectedThesis.itemType || 'thesis'}</span>} />
                                        <MetaRow label="Pathway" value={<span className="uppercase">{selectedThesis.pathway}</span>} />
                                    </div>

                                    {selectedThesis.abstract && (
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Abstract</h3>
                                            <p className="text-sm text-gray-900 dark:text-white whitespace-pre-wrap leading-relaxed">{selectedThesis.abstract}</p>
                                        </div>
                                    )}

                                    {selectedThesis.keywords && (
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Keywords</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {selectedThesis.keywords.split(',').map((kw: string, i: number) => (
                                                    <span key={i} className="bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 px-3 py-1 rounded-full text-xs font-medium">{kw.trim()}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {selectedThesis.authors && selectedThesis.authors.length > 0 && (
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Authors</h3>
                                            <div className="space-y-2">
                                                {selectedThesis.authors.map((a: any, i: number) => (
                                                    <div key={i} className="flex items-center bg-white dark:bg-gray-800 rounded-lg p-3 border border-gray-200 dark:border-gray-600">
                                                        <div className="w-8 h-8 bg-indigo-100 dark:bg-indigo-900/30 rounded-full flex items-center justify-center text-indigo-600 dark:text-indigo-400 font-bold text-sm mr-3">{i + 1}</div>
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-900 dark:text-white">{a.name || '—'}</p>
                                                            {a.email && <p className="text-xs text-gray-500 dark:text-gray-400">{a.email}</p>}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Academic Information</h3>
                                        <MetaRow label="Faculty" value={selectedThesis.faculty} />
                                        <MetaRow label="Study Program" value={selectedThesis.studyProgram} />
                                        <MetaRow label="NIM" value={selectedThesis.studentIdNumber} />
                                        {selectedThesis.bibliography && (
                                            <div className="py-2 border-b border-gray-100 dark:border-gray-800 last:border-b-0">
                                                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">References</span>
                                                <pre className="text-sm text-gray-800 dark:text-gray-200 whitespace-pre-wrap mt-1 bg-white dark:bg-gray-800 rounded-lg p-3 max-h-48 overflow-y-auto border border-gray-100 dark:border-gray-700">{selectedThesis.bibliography}</pre>
                                            </div>
                                        )}
                                    </div>

                                    {(selectedThesis.publicationUrl || selectedThesis.conferenceName) && (
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-3">Publication Details</h3>
                                            {selectedThesis.publicationUrl && (
                                                <MetaRow label="URL / DOI" value={<a href={selectedThesis.publicationUrl} target="_blank" rel="noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline break-all">{selectedThesis.publicationUrl}</a>} />
                                            )}
                                            <MetaRow label="Conference" value={selectedThesis.conferenceName} />
                                        </div>
                                    )}
                                </>
                            )}

                            {/* === Files Tab === */}
                            {activeTab === 'files' && (
                                <div className="space-y-3">
                                    {selectedThesis.files?.map((f: any, idx: number) => (
                                        <div key={idx} className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                            <div className="flex items-center justify-between mb-2">
                                                <div className="flex items-center">
                                                    <FileText className="w-5 h-5 text-indigo-500 mr-2.5 flex-shrink-0" />
                                                    <div>
                                                        <a href={`http://localhost:5000/${f.path}`} target="_blank" rel="noreferrer" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">{f.filename}</a>
                                                        <p className="text-xs text-gray-400">Size: {f.size ? (f.size / 1024).toFixed(1) + ' KB' : '—'}</p>
                                                    </div>
                                                </div>
                                                {f.description && (<span className="text-xs bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-300 px-2.5 py-1 rounded-lg font-medium">{f.description}</span>)}
                                            </div>
                                            {selectedThesis.status === 'pending' && (
                                                <div className="flex items-start gap-2 mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                                                    <MessageSquare className="w-4 h-4 text-orange-400 mt-2 flex-shrink-0" />
                                                    <input type="text" placeholder="Add revision note for this file..." value={fileNotes[f._id] || ''} onChange={(e) => setFileNotes({ ...fileNotes, [f._id]: e.target.value })} className="flex-1 px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-orange-400 outline-none" />
                                                </div>
                                            )}
                                            {selectedThesis.status !== 'pending' && f.adminNote && (
                                                <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-600">
                                                    <p className="text-xs text-orange-500"><strong>Admin Note:</strong> {f.adminNote}</p>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                    {(!selectedThesis.files || selectedThesis.files.length === 0) && (
                                        <p className="text-center text-gray-500 dark:text-gray-400 py-8">No files uploaded.</p>
                                    )}
                                </div>
                            )}

                            {/* === Changelog Tab === */}
                            {activeTab === 'history' && (
                                <div className="relative">
                                    <div className="absolute left-5 top-2 bottom-2 w-0.5 bg-gray-200 dark:bg-gray-700"></div>
                                    <div className="space-y-0">
                                        {selectedThesis.history && selectedThesis.history.length > 0 ? (
                                            [...selectedThesis.history].reverse().map((h: any, i: number) => (
                                                <div key={i} className="relative flex items-start pl-12 py-3">
                                                    <div className="absolute left-3 top-4 w-5 h-5 rounded-full bg-white dark:bg-gray-800 border-2 border-gray-300 dark:border-gray-600 flex items-center justify-center z-10">
                                                        {getHistoryIcon(h.action)}
                                                    </div>
                                                    <div className="flex-1 bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700">
                                                        <div className="flex items-center justify-between mb-1">
                                                            <span className="text-sm font-semibold text-gray-900 dark:text-white">{getHistoryLabel(h.action)}</span>
                                                            <span className="text-xs text-gray-400">{new Date(h.date).toLocaleString()}</span>
                                                        </div>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">by <span className="font-medium text-gray-700 dark:text-gray-300">{h.performedBy}</span></p>
                                                        {h.notes && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 bg-white dark:bg-gray-800 px-3 py-2 rounded-lg border border-gray-100 dark:border-gray-700">{h.notes}</p>}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <p className="text-center text-gray-500 dark:text-gray-400 py-8">No history recorded.</p>
                                        )}
                                    </div>
                                </div>
                            )}

                            {/* === Export Tab === */}
                            {activeTab === 'export' && (
                                <div className="space-y-6">
                                    <p className="text-sm text-gray-600 dark:text-gray-400">Export metadata for import into EPrints repository or reference manager.</p>
                                    <div className="grid md:grid-cols-2 gap-4">
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700 text-center">
                                            <div className="w-14 h-14 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <Code className="w-7 h-7 text-green-600 dark:text-green-400" />
                                            </div>
                                            <h4 className="font-bold text-gray-900 dark:text-white mb-1">BibTeX</h4>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">Standard .bib format for LaTeX, Zotero, Mendeley</p>
                                            <button onClick={() => exportFile(selectedThesis._id, 'bibtex')} className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg font-medium shadow-sm transition-colors inline-flex items-center text-sm">
                                                <Download className="w-4 h-4 mr-1.5" /> Download .bib
                                            </button>
                                        </div>
                                        <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-6 border border-gray-200 dark:border-gray-700 text-center">
                                            <div className="w-14 h-14 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
                                                <FileText className="w-7 h-7 text-blue-600 dark:text-blue-400" />
                                            </div>
                                            <h4 className="font-bold text-gray-900 dark:text-white mb-1">EPrints XML</h4>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 mb-4">XML for EPrints repository batch import</p>
                                            <button onClick={() => exportFile(selectedThesis._id, 'eprints')} className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium shadow-sm transition-colors inline-flex items-center text-sm">
                                                <Download className="w-4 h-4 mr-1.5" /> Download .xml
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {/* === Edit Tab === */}
                            {activeTab === 'edit' && editForm && (
                                <div className="space-y-5">
                                    <div className="flex items-center gap-2 p-3 bg-violet-50 dark:bg-violet-900/20 rounded-xl border border-violet-200 dark:border-violet-800/50">
                                        <Pencil className="w-4 h-4 text-violet-600 dark:text-violet-400 flex-shrink-0" />
                                        <p className="text-sm text-violet-700 dark:text-violet-300">Admin Direct Edit — changes are saved immediately and logged in the submission history. The student&apos;s status is not changed.</p>
                                    </div>

                                    {/* Core Metadata */}
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-3">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center"><FileText className="w-4 h-4 mr-1.5" />Core Metadata</h3>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Title</label>
                                            <input type="text" value={editForm.title} onChange={e => setEditForm({ ...editForm, title: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Item Type</label>
                                                <select value={editForm.itemType} onChange={e => setEditForm({ ...editForm, itemType: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none">
                                                    <option value="thesis">Thesis</option>
                                                    <option value="article">Article</option>
                                                    <option value="book">Book</option>
                                                    <option value="report">Report</option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Pathway</label>
                                                <select value={editForm.pathway} onChange={e => setEditForm({ ...editForm, pathway: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none">
                                                    <option value="regular">Regular</option>
                                                    <option value="obe">OBE</option>
                                                </select>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Abstract</label>
                                            <textarea rows={4} value={editForm.abstract} onChange={e => setEditForm({ ...editForm, abstract: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none resize-none" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Keywords</label>
                                            <input type="text" value={editForm.keywords} onChange={e => setEditForm({ ...editForm, keywords: e.target.value })} placeholder="comma-separated" className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                    </div>

                                    {/* Academic Info */}
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-3">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center"><BookOpen className="w-4 h-4 mr-1.5" />Academic Information</h3>
                                        <div className="grid grid-cols-2 gap-3">
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Faculty</label>
                                                <input type="text" value={editForm.faculty} onChange={e => setEditForm({ ...editForm, faculty: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Study Program</label>
                                                <input type="text" value={editForm.studyProgram} onChange={e => setEditForm({ ...editForm, studyProgram: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Student Registration Number (NIM)</label>
                                            <input type="text" value={editForm.studentIdNumber} onChange={e => setEditForm({ ...editForm, studentIdNumber: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Bibliography / References</label>
                                            <textarea rows={3} value={editForm.bibliography} onChange={e => setEditForm({ ...editForm, bibliography: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none resize-none" />
                                        </div>
                                    </div>

                                    {/* OBE Publication Details */}
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-3">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2">Publication Details (OBE)</h3>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Publication URL / DOI</label>
                                            <input type="text" value={editForm.publicationUrl} onChange={e => setEditForm({ ...editForm, publicationUrl: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Conference / Journal Name</label>
                                            <input type="text" value={editForm.conferenceName} onChange={e => setEditForm({ ...editForm, conferenceName: e.target.value })} className="w-full px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                        </div>
                                    </div>

                                    {/* Authors */}
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-3">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center"><User className="w-4 h-4 mr-1.5" />Authors</h3>
                                        {editForm.authors?.map((a: any, i: number) => (
                                            <div key={i} className="flex gap-2 items-start">
                                                <div className="flex-1 grid grid-cols-2 gap-2">
                                                    <input type="text" placeholder="Name" value={a.name || ''} onChange={e => { const arr = [...editForm.authors]; arr[i] = { ...arr[i], name: e.target.value }; setEditForm({ ...editForm, authors: arr }); }} className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                                    <input type="text" placeholder="Email" value={a.email || ''} onChange={e => { const arr = [...editForm.authors]; arr[i] = { ...arr[i], email: e.target.value }; setEditForm({ ...editForm, authors: arr }); }} className="px-3 py-2 text-sm border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                                </div>
                                                <button onClick={() => { const arr = editForm.authors.filter((_: any, ai: number) => ai !== i); setEditForm({ ...editForm, authors: arr }); }} className="mt-1.5 p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"><X className="w-4 h-4" /></button>
                                            </div>
                                        ))}
                                        <button onClick={() => setEditForm({ ...editForm, authors: [...(editForm.authors || []), { name: '', email: '' }] })} className="text-sm text-violet-600 dark:text-violet-400 hover:underline flex items-center gap-1">+ Add Author</button>
                                    </div>

                                    {/* Files — description & replacement */}
                                    <div className="bg-gray-50 dark:bg-gray-900/50 rounded-xl p-4 border border-gray-200 dark:border-gray-700 space-y-3">
                                        <h3 className="font-bold text-xs uppercase tracking-wider text-gray-400 mb-2 flex items-center"><Paperclip className="w-4 h-4 mr-1.5" />Uploaded Files</h3>
                                        {selectedThesis.files?.length === 0 && <p className="text-sm text-gray-400 dark:text-gray-500 italic">No files uploaded.</p>}
                                        {selectedThesis.files?.map((f: any, idx: number) => (
                                            <div key={f._id || idx} className="bg-white dark:bg-gray-800 rounded-xl p-3 border border-gray-200 dark:border-gray-600 space-y-2">
                                                <div className="flex items-center gap-2">
                                                    <FileText className="w-4 h-4 text-indigo-500 flex-shrink-0" />
                                                    <a href={`http://localhost:5000/${f.path}`} target="_blank" rel="noreferrer" className="text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline truncate">{editReplacementFiles[idx]?.name || f.filename}</a>
                                                    {editReplacementFiles[idx] && <span className="text-xs bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 px-2 py-0.5 rounded font-medium">Will be replaced</span>}
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">File Description</label>
                                                    <input type="text" value={editFileDescs[f._id] ?? f.description ?? ''} onChange={e => setEditFileDescs({ ...editFileDescs, [f._id]: e.target.value })} placeholder="e.g. Final Manuscript PDF" className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1">Admin Note</label>
                                                    <input type="text" value={editFileAdminNotes[f._id] ?? f.adminNote ?? ''} onChange={e => setEditFileAdminNotes({ ...editFileAdminNotes, [f._id]: e.target.value })} placeholder="Internal admin note for this file..." className="w-full px-3 py-1.5 text-sm border border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg focus:ring-2 focus:ring-violet-500 outline-none" />
                                                </div>
                                                <div>
                                                    <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 mb-1 flex items-center gap-1"><UploadCloud className="w-3.5 h-3.5" />Replace File (optional)</label>
                                                    <input type="file" accept=".pdf,.doc,.docx" onChange={e => { const file = e.target.files?.[0] || null; setEditReplacementFiles(prev => ({ ...prev, [idx]: file })); if (file) setEditNewFileDesc(prev => ({ ...prev, [idx]: editFileDescs[f._id] || f.description || '' })); }} className="w-full text-sm text-gray-600 dark:text-gray-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-violet-100 file:text-violet-700 dark:file:bg-violet-900/30 dark:file:text-violet-300 hover:file:bg-violet-200 cursor-pointer" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>

                                    {/* Save button and status */}
                                    <div className="flex items-center gap-4">
                                        <button onClick={saveEdit} disabled={editSaving} className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-60 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl font-medium shadow-sm transition-colors">
                                            {editSaving ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" /> : <Save className="w-4 h-4" />}
                                            {editSaving ? 'Saving...' : 'Save Changes'}
                                        </button>
                                        {editSaveMsg && <span className={`text-sm font-medium ${editSaveMsg.startsWith('✅') ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>{editSaveMsg}</span>}
                                    </div>
                                </div>
                            )}

                        </div>

                        {/* Action Buttons Footer */}
                        <div className="p-5 border-t border-gray-200 dark:border-gray-700 flex flex-wrap gap-3 justify-between items-center flex-shrink-0 rounded-b-2xl">
                            <button onClick={() => { setActiveTab('edit'); setEditSaveMsg(''); }} className="flex items-center gap-2 bg-violet-100 hover:bg-violet-200 dark:bg-violet-900/30 dark:hover:bg-violet-900/50 text-violet-700 dark:text-violet-300 px-4 py-2.5 rounded-xl font-medium transition-colors text-sm">
                                <Pencil className="w-4 h-4" /> Edit Directly
                            </button>
                            <div className="flex flex-wrap gap-3">
                                {selectedThesis.status === 'pending' && (
                                    <>
                                        <button onClick={() => updateStatus(selectedThesis._id, 'approved')} className="bg-green-500 hover:bg-green-600 text-white px-6 py-2.5 rounded-xl font-medium shadow-sm transition-colors flex items-center">
                                            <Check className="w-5 h-5 mr-2" /> Approve
                                        </button>
                                        <button onClick={() => updateStatus(selectedThesis._id, 'revision')} className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-xl font-medium shadow-sm transition-colors flex items-center">
                                            <Edit3 className="w-5 h-5 mr-2" /> Request Revision
                                        </button>
                                        <button onClick={() => updateStatus(selectedThesis._id, 'rejected')} className="bg-red-500 hover:bg-red-600 text-white px-6 py-2.5 rounded-xl font-medium shadow-sm transition-colors flex items-center">
                                            <X className="w-5 h-5 mr-2" /> Reject
                                        </button>
                                    </>
                                )}
                                {selectedThesis.status === 'revision' && (
                                    <>
                                        <button onClick={() => updateStatus(selectedThesis._id, 'approved')} className="bg-green-500 hover:bg-green-600 text-white px-5 py-2.5 rounded-xl font-medium shadow-sm transition-colors flex items-center text-sm">
                                            <Check className="w-4 h-4 mr-1.5" /> Approve Now
                                        </button>
                                        <button onClick={() => updateStatus(selectedThesis._id, 'rejected')} className="bg-red-500 hover:bg-red-600 text-white px-5 py-2.5 rounded-xl font-medium shadow-sm transition-colors flex items-center text-sm">
                                            <X className="w-4 h-4 mr-1.5" /> Reject
                                        </button>
                                    </>
                                )}
                                <button onClick={closeReviewModal} className="bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 text-gray-700 dark:text-gray-200 px-6 py-2.5 rounded-xl font-medium transition-colors">
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
