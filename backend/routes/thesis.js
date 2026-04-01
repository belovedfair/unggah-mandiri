const express = require('express');
const router = express.Router();
const Thesis = require('../models/Thesis');
const User = require('../models/User');
const auth = require('../middleware/auth');
const upload = require('../middleware/upload');
const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');

// Create or Update thesis submission (one student = one submission, always)
router.post('/upload', auth('student'), upload.array('files', 10), async (req, res) => {
    try {
        const {
            title, abstract, keywords, itemType, pathway,
            publicationUrl, conferenceName,
            faculty, studyProgram, studentIdNumber, bibliography
        } = req.body;

        let authors = [];
        if (req.body.authors) {
            try { authors = JSON.parse(req.body.authors); } catch (e) { authors = []; }
        }

        let fileDescriptions = [];
        if (req.body.fileDescriptions) {
            try { fileDescriptions = JSON.parse(req.body.fileDescriptions); } catch (e) { fileDescriptions = []; }
        }

        const files = req.files ? req.files.map((f, idx) => ({
            filename: f.originalname,
            path: f.path,
            mimetype: f.mimetype,
            size: f.size,
            description: fileDescriptions[idx] || ''
        })) : [];

        // Check if student already has a submission
        let thesis = await Thesis.findOne({ student: req.user.userId });

        if (thesis) {
            // UPDATE existing submission (upsert behavior)
            thesis.title = title || thesis.title;
            thesis.abstract = abstract !== undefined ? abstract : thesis.abstract;
            thesis.keywords = keywords !== undefined ? keywords : thesis.keywords;
            thesis.itemType = itemType || thesis.itemType;
            thesis.pathway = pathway || thesis.pathway;
            thesis.authors = authors.length > 0 ? authors : thesis.authors;
            thesis.faculty = faculty !== undefined ? faculty : thesis.faculty;
            thesis.studyProgram = studyProgram !== undefined ? studyProgram : thesis.studyProgram;
            thesis.studentIdNumber = studentIdNumber !== undefined ? studentIdNumber : thesis.studentIdNumber;
            thesis.bibliography = bibliography !== undefined ? bibliography : thesis.bibliography;
            thesis.publicationUrl = publicationUrl !== undefined ? publicationUrl : thesis.publicationUrl;
            thesis.conferenceName = conferenceName !== undefined ? conferenceName : thesis.conferenceName;

            if (files.length > 0) {
                thesis.files = files;
            }

            thesis.status = 'pending';
            thesis.notes = '';
            thesis.lastRevisionDate = new Date();
            thesis.files.forEach(f => { f.adminNote = ''; });

            thesis.history.push({
                action: 'resubmitted',
                performedBy: 'Student',
                notes: 'Student updated and resubmitted documents'
            });

            await thesis.save();
            return res.json({ message: 'Thesis updated and resubmitted successfully', thesis });
        }

        // CREATE new submission (first time only)
        const thesisData = {
            student: req.user.userId,
            title, abstract, keywords, itemType, pathway,
            authors, faculty, studyProgram, studentIdNumber, bibliography,
            files,
            history: [{ action: 'submitted', performedBy: 'Student', notes: 'Initial submission' }]
        };

        if (pathway === 'obe') {
            thesisData.publicationUrl = publicationUrl;
            thesisData.conferenceName = conferenceName;
        }

        thesis = new Thesis(thesisData);
        await thesis.save();

        res.status(201).json({ message: 'Thesis submitted successfully', thesis });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Staff: Get all theses
router.get('/', auth(['admin', 'staff']), async (req, res) => {
    try {
        const theses = await Thesis.find()
            .populate('student', 'name nim email')
            .populate('approvedBy', 'name')
            .populate('checkedBy', 'name');
        res.json(theses);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Staff: Get all staff accounts with check stats
router.get('/staff', auth(['admin', 'staff']), async (req, res) => {
    try {
        const staff = await User.find({ role: 'staff' }).select('name email');

        // Get check counts per staff (count actual review actions)
        const staffWithStats = await Promise.all(staff.map(async (s) => {
            const checkCount = await Thesis.aggregate([
                { $unwind: '$checkHistory' },
                { $match: { 'checkHistory.staffId': s._id, 'checkHistory.action': { $in: ['approved', 'rejected', 'revision_requested', 'completed'] } } },
                { $count: 'total' }
            ]);
            return {
                _id: s._id,
                name: s.name,
                email: s.email,
                totalChecks: checkCount[0]?.total || 0
            };
        }));

        res.json(staffWithStats);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Staff: Get check history (admin sees all, staff sees own)
router.get('/check-history', auth(['admin', 'staff']), async (req, res) => {
    try {
        const theses = await Thesis.find({ 'checkHistory.0': { $exists: true } })
            .select('title checkHistory student')
            .populate('student', 'name nim');

        const isStaff = req.user.role === 'staff';
        const history = [];
        theses.forEach(t => {
            t.checkHistory.forEach(ch => {
                // Staff sees only their own history
                if (isStaff && ch.staffId?.toString() !== req.user.userId) return;

                history.push({
                    thesisId: t._id,
                    thesisTitle: t.title,
                    studentName: ch.studentName || t.student?.name || 'Unknown',
                    studentNim: ch.studentNim || t.student?.nim || '',
                    staffId: ch.staffId,
                    staffName: ch.staffName,
                    startedAt: ch.startedAt,
                    endedAt: ch.endedAt,
                    action: ch.action,
                    notes: ch.notes
                });
            });
        });

        // Sort by most recent first
        history.sort((a, b) => new Date(b.startedAt || b.endedAt) - new Date(a.startedAt || a.endedAt));

        res.json(history);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Student: Get my submission (singular — one per student)
router.get('/my-submissions', auth('student'), async (req, res) => {
    try {
        const theses = await Thesis.find({ student: req.user.userId }).populate('approvedBy', 'name');

        const thesesWithQueue = await Promise.all(theses.map(async (thesis) => {
            const thesisObj = thesis.toObject();
            if (thesis.status === 'pending') {
                const countBefore = await Thesis.countDocuments({
                    status: 'pending',
                    submissionDate: { $lt: thesis.submissionDate }
                });
                thesisObj.queuePosition = countBefore + 1;
            }
            return thesisObj;
        }));

        res.json(thesesWithQueue);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Update thesis status (with optional per-file notes)
router.put('/:id/status', auth(['admin', 'staff']), async (req, res) => {
    try {
        const { status, notes, fileNotes } = req.body;

        if (!['pending', 'approved', 'rejected', 'revision'].includes(status)) {
            return res.status(400).json({ error: 'Invalid status' });
        }

        const thesis = await Thesis.findById(req.params.id).populate('student', 'name nim');
        if (!thesis) return res.status(404).json({ error: 'Thesis not found' });

        const staff = await User.findById(req.user.userId);
        const staffName = staff ? staff.name : 'Administrator';

        thesis.status = status;
        thesis.notes = notes || '';

        if (status === 'approved') {
            thesis.approvedBy = req.user.userId;
            thesis.approvalDate = new Date();
        }

        if (fileNotes && Array.isArray(fileNotes)) {
            fileNotes.forEach(fn => {
                const file = thesis.files.id(fn.fileId);
                if (file) {
                    file.adminNote = fn.note;
                }
            });
        }

        const actionMap = {
            'approved': 'approved',
            'rejected': 'rejected',
            'revision': 'revision_requested',
            'pending': 'status_reset'
        };
        thesis.history.push({
            action: actionMap[status] || status,
            performedBy: staffName,
            notes: notes || `Status changed to ${status}`
        });

        // Also record in checkHistory for staff audit trail
        const checkAction = actionMap[status];
        if (['approved', 'rejected', 'revision_requested'].includes(checkAction)) {
            thesis.checkHistory.push({
                staffId: req.user.userId,
                staffName: staffName,
                studentName: thesis.student?.name || 'Unknown',
                studentNim: thesis.student?.nim || '',
                endedAt: new Date(),
                action: checkAction,
                notes: notes || `Status changed to ${status}`
            });
        }

        // Release check lock if staff was checking this thesis
        if (thesis.checkedBy && thesis.checkedBy.toString() === req.user.userId) {
            thesis.checkedBy = null;
            thesis.checkedByName = null;
            thesis.checkLockedAt = null;
        }

        await thesis.save();

        const populated = await Thesis.findById(thesis._id)
            .populate('student', 'name nim email')
            .populate('approvedBy', 'name');

        res.json({ message: 'Status updated', thesis: populated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin/Staff: Directly edit thesis metadata and/or files (for minor corrections)
router.put('/:id/edit', auth(['admin', 'staff']), upload.array('files', 10), async (req, res) => {
    try {
        const thesis = await Thesis.findById(req.params.id);
        if (!thesis) return res.status(404).json({ error: 'Thesis not found' });

        const staff = await User.findById(req.user.userId);
        const staffName = staff ? staff.name : 'Administrator';

        const {
            title, abstract, keywords, itemType, pathway,
            publicationUrl, conferenceName,
            faculty, studyProgram, studentIdNumber, bibliography
        } = req.body;

        let authors = [];
        if (req.body.authors) {
            try { authors = JSON.parse(req.body.authors); } catch (e) { authors = []; }
        }

        // fileDescriptions: array of { fileId, description } for existing files
        let fileDescriptions = [];
        if (req.body.fileDescriptions) {
            try { fileDescriptions = JSON.parse(req.body.fileDescriptions); } catch (e) { fileDescriptions = []; }
        }

        // fileReplacementIndices: which existing file index each new upload is replacing (optional)
        let fileReplacementIndices = [];
        if (req.body.fileReplacementIndices) {
            try { fileReplacementIndices = JSON.parse(req.body.fileReplacementIndices); } catch (e) { fileReplacementIndices = []; }
        }

        // newFileDescriptions: descriptions for newly uploaded replacement files
        let newFileDescriptions = [];
        if (req.body.newFileDescriptions) {
            try { newFileDescriptions = JSON.parse(req.body.newFileDescriptions); } catch (e) { newFileDescriptions = []; }
        }

        // Update metadata fields if provided
        if (title !== undefined) thesis.title = title;
        if (abstract !== undefined) thesis.abstract = abstract;
        if (keywords !== undefined) thesis.keywords = keywords;
        if (itemType !== undefined) thesis.itemType = itemType;
        if (pathway !== undefined) thesis.pathway = pathway;
        if (faculty !== undefined) thesis.faculty = faculty;
        if (studyProgram !== undefined) thesis.studyProgram = studyProgram;
        if (studentIdNumber !== undefined) thesis.studentIdNumber = studentIdNumber;
        if (bibliography !== undefined) thesis.bibliography = bibliography;
        if (publicationUrl !== undefined) thesis.publicationUrl = publicationUrl;
        if (conferenceName !== undefined) thesis.conferenceName = conferenceName;
        if (authors.length > 0) thesis.authors = authors;

        // Update descriptions for existing files
        fileDescriptions.forEach(fd => {
            const file = thesis.files.id(fd.fileId);
            if (file) {
                file.description = fd.description;
                if (fd.adminNote !== undefined) file.adminNote = fd.adminNote;
            }
        });

        // Handle new file uploads (replacements)
        if (req.files && req.files.length > 0) {
            req.files.forEach((f, idx) => {
                const replaceIdx = fileReplacementIndices[idx];
                const newFile = {
                    filename: f.originalname,
                    path: f.path,
                    mimetype: f.mimetype,
                    size: f.size,
                    description: newFileDescriptions[idx] || ''
                };
                if (replaceIdx !== undefined && replaceIdx !== null && thesis.files[replaceIdx]) {
                    // Replace existing file at this index
                    thesis.files[replaceIdx] = newFile;
                } else {
                    // Append new file
                    thesis.files.push(newFile);
                }
            });
        }

        // Log the admin edit in history
        thesis.history.push({
            action: 'admin_edited',
            performedBy: staffName,
            notes: 'Metadata and/or files directly corrected by administrator'
        });

        await thesis.save();

        const populated = await Thesis.findById(thesis._id)
            .populate('student', 'name nim email')
            .populate('approvedBy', 'name');

        res.json({ message: 'Thesis updated successfully', thesis: populated });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Export BibTeX
router.get('/:id/export/bibtex', auth(['admin', 'staff']), async (req, res) => {
    try {
        const thesis = await Thesis.findById(req.params.id).populate('student', 'name nim');
        if (!thesis) return res.status(404).json({ error: 'Thesis not found' });

        const year = new Date(thesis.submissionDate).getFullYear();
        const authorNames = thesis.authors && thesis.authors.length > 0
            ? thesis.authors.map(a => a.name).join(' and ')
            : thesis.student.name;

        const citeKey = `${thesis.student.nim || 'unknown'}_${year}`;

        const bibtexType = {
            'thesis': 'mastersthesis',
            'book': 'book',
            'article': 'article',
            'report': 'techreport'
        }[thesis.itemType] || 'mastersthesis';

        let bibtex = `@${bibtexType}{${citeKey},\n`;
        bibtex += `  author = {${authorNames}},\n`;
        bibtex += `  title = {${thesis.title}},\n`;
        bibtex += `  year = {${year}},\n`;

        if (thesis.itemType === 'thesis') {
            bibtex += `  school = {Universitas Muhammadiyah Surakarta},\n`;
            if (thesis.faculty) bibtex += `  department = {${thesis.faculty}},\n`;
        }
        if (thesis.itemType === 'article' && thesis.conferenceName) {
            bibtex += `  journal = {${thesis.conferenceName}},\n`;
        }
        if (thesis.publicationUrl) {
            bibtex += `  url = {${thesis.publicationUrl}},\n`;
        }
        if (thesis.abstract) {
            bibtex += `  abstract = {${thesis.abstract.replace(/[{}]/g, '')}},\n`;
        }
        if (thesis.keywords) {
            bibtex += `  keywords = {${thesis.keywords}},\n`;
        }
        bibtex += `}\n`;

        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="${citeKey}.bib"`);
        res.send(bibtex);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Admin: Export EPrints XML
router.get('/:id/export/eprints', auth(['admin', 'staff']), async (req, res) => {
    try {
        const thesis = await Thesis.findById(req.params.id).populate('student', 'name nim email');
        if (!thesis) return res.status(404).json({ error: 'Thesis not found' });

        const year = new Date(thesis.submissionDate).getFullYear();

        const eprintType = {
            'thesis': 'thesis',
            'book': 'book',
            'article': 'article',
            'report': 'monograph'
        }[thesis.itemType] || 'thesis';

        const thesisType = thesis.itemType === 'thesis' ? 'masters' : '';

        let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
        xml += `<eprints xmlns="http://eprints.org/ep2/data/2.0">\n`;
        xml += `  <eprint>\n`;
        xml += `    <type>${eprintType}</type>\n`;
        if (thesisType) xml += `    <thesis_type>${thesisType}</thesis_type>\n`;
        xml += `    <title>${escapeXml(thesis.title)}</title>\n`;

        if (thesis.abstract) {
            xml += `    <abstract>${escapeXml(thesis.abstract)}</abstract>\n`;
        }

        xml += `    <creators>\n`;
        const authors = thesis.authors && thesis.authors.length > 0
            ? thesis.authors
            : [{ name: thesis.student.name, email: thesis.student.email }];

        authors.forEach(a => {
            const nameParts = (a.name || '').split(' ');
            const family = nameParts.pop() || '';
            const given = nameParts.join(' ') || '';
            xml += `      <item>\n`;
            xml += `        <name>\n`;
            xml += `          <family>${escapeXml(family)}</family>\n`;
            xml += `          <given>${escapeXml(given)}</given>\n`;
            xml += `        </name>\n`;
            if (a.email) xml += `        <id>${escapeXml(a.email)}</id>\n`;
            xml += `      </item>\n`;
        });
        xml += `    </creators>\n`;

        xml += `    <date>${year}</date>\n`;
        xml += `    <date_type>published</date_type>\n`;
        xml += `    <ispublished>pub</ispublished>\n`;
        xml += `    <institution>Universitas Muhammadiyah Surakarta</institution>\n`;

        if (thesis.faculty) xml += `    <department>${escapeXml(thesis.faculty)}</department>\n`;
        if (thesis.studyProgram) xml += `    <divisions><item>${escapeXml(thesis.studyProgram)}</item></divisions>\n`;
        if (thesis.keywords) xml += `    <keywords>${escapeXml(thesis.keywords)}</keywords>\n`;
        if (thesis.publicationUrl) xml += `    <official_url>${escapeXml(thesis.publicationUrl)}</official_url>\n`;
        if (thesis.conferenceName) xml += `    <event_title>${escapeXml(thesis.conferenceName)}</event_title>\n`;
        if (thesis.studentIdNumber) xml += `    <id_number>${escapeXml(thesis.studentIdNumber)}</id_number>\n`;

        xml += `  </eprint>\n`;
        xml += `</eprints>\n`;

        res.setHeader('Content-Type', 'application/xml; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename="eprint-${thesis.student.nim || thesis._id}.xml"`);
        res.send(xml);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

function escapeXml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

// Student: Download Certificate
router.get('/:id/certificate', auth('student'), async (req, res) => {
    try {
        const thesis = await Thesis.findOne({ _id: req.params.id, student: req.user.userId })
            .populate('student', 'name nim')
            .populate('approvedBy', 'name');

        if (!thesis) return res.status(404).json({ error: 'Thesis not found' });
        if (thesis.status !== 'approved') return res.status(403).json({ error: 'Thesis not approved yet' });

        const doc = new PDFDocument({ margin: 50 });
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename="certificate-${thesis.student.nim}.pdf"`);
        doc.pipe(res);

        doc.fontSize(20).text('UNIVERSITAS MUHAMMADIYAH SURAKARTA', { align: 'center' });
        doc.fontSize(14).text('Library & IT Services', { align: 'center' });
        doc.moveDown(2);
        doc.fontSize(24).text('Scientific Work Submission Certificate', { align: 'center', underline: true });
        doc.moveDown(2);
        doc.fontSize(12).text('This is to certify that the following student has successfully submitted their scientific work:');
        doc.moveDown(1);
        doc.text(`Name: ${thesis.student.name}`);
        doc.text(`NIM: ${thesis.student.nim}`);
        doc.text(`Title: ${thesis.title}`);
        doc.text(`Item Type: ${thesis.itemType ? thesis.itemType.charAt(0).toUpperCase() + thesis.itemType.slice(1) : 'Thesis'}`);
        doc.text(`Pathway: ${thesis.pathway.toUpperCase()}`);
        doc.text(`Submission Date: ${new Date(thesis.submissionDate).toLocaleDateString()}`);
        if (thesis.approvalDate) {
            doc.text(`Approval Date: ${new Date(thesis.approvalDate).toLocaleDateString()}`);
        }
        doc.moveDown(3);
        doc.text('This document has been verified and approved by the library officer.', { align: 'center' });

        const verifyUrl = `http://localhost:3000/verify/${thesis._id}`;
        const qrImage = await QRCode.toDataURL(verifyUrl);
        const cx = (doc.page.width - 100) / 2;
        doc.image(qrImage, cx, doc.y + 20, { width: 100 });

        doc.moveDown(8);
        doc.text(`Officer: ${thesis.approvedBy ? thesis.approvedBy.name : 'Unknown'}`, { align: 'center' });
        doc.end();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

// Public: Verify Thesis Certificate
router.get('/verify/:id', async (req, res) => {
    try {
        const thesis = await Thesis.findById(req.params.id)
            .populate('student', 'name nim')
            .populate('approvedBy', 'name');

        if (!thesis) return res.status(404).json({ error: 'Certificate not found' });
        if (thesis.status !== 'approved') return res.status(400).json({ error: 'Certificate is not valid or not approved yet' });

        res.json({
            id: thesis._id,
            studentName: thesis.student.name,
            studentNim: thesis.student.nim,
            title: thesis.title,
            itemType: thesis.itemType,
            pathway: thesis.pathway,
            submissionDate: thesis.submissionDate,
            approvalDate: thesis.approvalDate,
            approvedBy: thesis.approvedBy ? thesis.approvedBy.name : 'System Administrator'
        });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
