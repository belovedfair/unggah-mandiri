const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema({
    name: String,
    email: String,
});

const fileSchema = new mongoose.Schema({
    filename: String,
    path: String,
    mimetype: String,
    size: Number,
    description: String,
    adminNote: String,
});

const historySchema = new mongoose.Schema({
    action: String,        // 'submitted', 'revision_requested', 'resubmitted', 'approved', 'rejected', 'admin_edited'
    date: { type: Date, default: Date.now },
    performedBy: String,   // Name of admin or 'Student'
    notes: String,
});


const thesisSchema = new mongoose.Schema({
    student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true },
    abstract: { type: String },
    keywords: { type: String },
    itemType: { type: String, enum: ['thesis', 'book', 'article', 'report'], default: 'thesis' },
    pathway: { type: String, enum: ['regular', 'obe'], required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'revision'], default: 'pending' },
    notes: { type: String },

    // Authors (first author + additional)
    authors: [authorSchema],

    // Academic info
    faculty: String,
    studyProgram: String,
    studentIdNumber: String,
    bibliography: String,


    // OBE pathway specific conditional fields
    publicationUrl: String,
    conferenceName: String,

    // Files attached
    files: [fileSchema],

    // Changelog / History
    history: [historySchema],

    submissionDate: { type: Date, default: Date.now },
    lastRevisionDate: { type: Date },
    approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    approvalDate: { type: Date },

    // Real-time checking lock (prevents double-checking)
    checkedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    checkedByName: { type: String, default: null },
    checkLockedAt: { type: Date, default: null }, // ms-precision lock timestamp

    // Check history audit trail
    checkHistory: [{
        staffId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        staffName: String,
        studentName: String,
        studentNim: String,
        startedAt: Date,
        endedAt: Date,
        action: { type: String, enum: ['started', 'completed', 'released', 'approved', 'rejected', 'revision_requested'] },
        notes: String,
    }],
});

module.exports = mongoose.model('Thesis', thesisSchema);
