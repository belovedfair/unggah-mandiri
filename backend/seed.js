/**
 * Seed Script: Creates 50 dummy students with thesis submissions
 * Run: node seed.js
 *
 * This script connects to the same persistent database as the server.
 * It will NOT create duplicates if run multiple times.
 */

const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');
const User = require('./models/User');
const Thesis = require('./models/Thesis');

const faculties = [
    'Faculty of Engineering',
    'Faculty of Computer Science',
    'Faculty of Economics & Business',
    'Faculty of Education',
    'Faculty of Medicine',
    'Faculty of Law',
    'Faculty of Social & Political Science',
    'Faculty of Islamic Studies',
    'Faculty of Nursing',
    'Faculty of Pharmacy',
];

const programs = [
    'Informatics', 'Civil Engineering', 'Electrical Engineering',
    'Accounting', 'Management', 'Islamic Education',
    'Medical Education', 'Nursing', 'Pharmacy', 'Law',
    'Communication Studies', 'Mechanical Engineering', 'Architecture',
    'Psychology', 'English Literature',
];

const itemTypes = ['thesis', 'book', 'article', 'report'];
const pathways = ['regular', 'obe'];
const statuses = ['pending', 'pending', 'pending', 'approved', 'revision', 'rejected']; // weighted toward pending

const titles = [
    'Analysis of Machine Learning Algorithms for Predicting Student Performance',
    'Design and Implementation of IoT-Based Smart Agriculture System',
    'Effect of Gamification on E-Learning Engagement in Higher Education',
    'Development of a Mobile Health Application for Diabetes Monitoring',
    'Comparative Study of Cloud Computing Platforms for SME Adoption',
    'Blockchain-Based Supply Chain Management System for Pharmaceutical Industry',
    'Sentiment Analysis of Social Media Data Using Natural Language Processing',
    'Impact of Artificial Intelligence on Human Resource Management Practices',
    'Design of a Renewable Energy System for Rural Electrification',
    'Digital Transformation Strategy for Traditional Retail Businesses in Indonesia',
    'Evaluation of Cybersecurity Awareness Programs in Educational Institutions',
    'Development of Augmented Reality Application for Anatomy Learning',
    'Analysis of Financial Technology Adoption Among University Students',
    'Smart Traffic Management System Using Computer Vision',
    'Investigation of Green Building Materials for Sustainable Construction',
    'Machine Learning Approach to Early Detection of Cardiovascular Disease',
    'Development of E-Commerce Platform for Local Artisan Products',
    'Study of Remote Work Impact on Employee Productivity and Well-being',
    'Design of Automated Waste Sorting System Using Deep Learning',
    'Analysis of Digital Marketing Strategies for Micro-enterprises',
    'Development of Virtual Laboratory for Physics Education',
    'Optimization of Logistics Network Using Graph Theory',
    'Impact of Social Media on Political Participation Among Youth',
    'Design of Earthquake Early Warning System Using Sensor Networks',
    'Application of Big Data Analytics in Healthcare Decision Making',
    'Development of Chatbot for University Student Services',
    'Comparative Analysis of Encryption Algorithms for Data Security',
    'Study of Inclusive Education Practices in Indonesian Schools',
    'Design of Water Quality Monitoring System Using Arduino',
    'Analysis of Consumer Behavior in Online Marketplace Platforms',
    'Development of Sign Language Recognition System Using CNN',
    'Impact of Microfinance on Women Entrepreneurship in Rural Areas',
    'Design of Smart Home Energy Management System',
    'Study of Traditional Medicine Integration in Modern Healthcare',
    'Machine Learning Model for Predicting Stock Market Trends',
    'Development of Learning Management System for Blended Education',
    'Analysis of Urban Heat Island Effect in Major Indonesian Cities',
    'Design of Assistive Technology for Visually Impaired Students',
    'Study of Corporate Social Responsibility Impact on Brand Loyalty',
    'Development of Precision Agriculture System Using Drone Technology',
    'Analysis of Mental Health Support Systems in Universities',
    'Design of Real-time Air Quality Monitoring Dashboard',
    'Study of Islamic Banking Growth and Customer Satisfaction',
    'Development of Telemedicine Platform for Rural Healthcare',
    'Analysis of Sustainable Tourism Practices in Cultural Heritage Sites',
    'Design of Flood Early Warning System Using Machine Learning',
    'Study of Entrepreneurship Education Effectiveness in Universities',
    'Development of Food Delivery Optimization Algorithm',
    'Analysis of Digital Literacy Among Elementary School Teachers',
    'Design of Accessible Web Platform for People with Disabilities',
];

const abstracts = [
    'This research investigates the application of modern computational techniques to solve pressing challenges in the field. Through a combination of quantitative analysis and experimental validation, we demonstrate significant improvements over existing approaches.',
    'The rapid advancement of technology has created new opportunities and challenges across various sectors. This study examines the current state of affairs and proposes innovative solutions that can be implemented with existing infrastructure.',
    'This thesis presents a comprehensive analysis of contemporary issues affecting the research domain. By employing mixed methods research design, we provide both quantitative evidence and qualitative insights to support our findings.',
    'In this work, we develop and evaluate a novel system designed to address the identified research gap. Our approach combines theoretical frameworks with practical implementation, yielding promising results in controlled experiments.',
    'This study explores the intersection of technology and human factors in the context of modern society. Through surveys, interviews, and statistical analysis, we uncover patterns that inform policy recommendations and practical applications.',
];

const supervisors = [
    'Dr. Ahmad Fauzi, M.Sc.', 'Prof. Dr. Siti Rahmawati', 'Dr. Bambang Wijayanto, M.T.',
    'Dr. Dewi Kusumawati, M.Si.', 'Prof. Dr. Muhammad Ridwan', 'Dr. Yulia Puspitasari, M.Kom.',
    'Dr. Eko Prasetyo, M.Eng.', 'Prof. Dr. Ani Widayanti', 'Dr. Rizki Amalia, M.M.',
    'Dr. Hendra Gunawan, M.Pd.',
];

const firstNames = [
    'Ahmad', 'Siti', 'Muhammad', 'Dewi', 'Rizki', 'Putri', 'Andi', 'Nurul',
    'Dian', 'Fajar', 'Indah', 'Bagus', 'Ayu', 'Budi', 'Citra', 'Dedi',
    'Eka', 'Fitri', 'Galih', 'Hana', 'Iqbal', 'Jasmine', 'Kurnia', 'Lestari',
    'Maulana', 'Nadia', 'Omar', 'Putra', 'Ratna', 'Satria', 'Tari', 'Umar',
    'Vina', 'Wahyu', 'Yoga', 'Zahra', 'Arif', 'Bella', 'Chandra', 'Dimas',
    'Elsa', 'Farhan', 'Gita', 'Haris', 'Intan', 'Joko', 'Kartika', 'Luki',
    'Maya', 'Nanda',
];

const lastNames = [
    'Pratama', 'Putri', 'Wijaya', 'Sari', 'Permana', 'Rahayu', 'Saputra', 'Handayani',
    'Kusuma', 'Purnama', 'Wibowo', 'Maharani', 'Hidayat', 'Anggraini', 'Nugroho', 'Lestari',
    'Setiawan', 'Dewanti', 'Ramadhan', 'Fitriani', 'Hakim', 'Wulandari', 'Siregar', 'Damayanti',
    'Syahputra', 'Oktaviani', 'Pranata', 'Safitri', 'Irawan', 'Novitasari', 'Firmansyah', 'Utami',
    'Kurniawan', 'Melati', 'Hermawan', 'Kartini', 'Santoso', 'Megawati', 'Gunawan', 'Susilowati',
    'Prasetyo', 'Yulianti', 'Surya', 'Hartati', 'Ananda', 'Murni', 'Prabowo', 'Ningsih',
    'Fadilah', 'Tri Utomo',
];

const random = (arr) => arr[Math.floor(Math.random() * arr.length)];

async function seed() {
    try {
        // Connect the same way as server.js
        try {
            console.log('Attempting to connect to local MongoDB...');
            await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/ums-thesis', {
                serverSelectionTimeoutMS: 5000
            });
            console.log('Connected to local MongoDB');
        } catch (err) {
            console.log('Local MongoDB not found. Starting persistent embedded MongoDB...');
            const { MongoMemoryServer } = require('mongodb-memory-server');

            const dbPath = path.join(__dirname, '.mongo-data');
            if (!fs.existsSync(dbPath)) {
                fs.mkdirSync(dbPath, { recursive: true });
            }

            // Clean up stale lock file from previous unclean shutdown
            const lockFile = path.join(dbPath, 'mongod.lock');
            if (fs.existsSync(lockFile)) {
                try {
                    const lockContent = fs.readFileSync(lockFile, 'utf8').trim();
                    if (lockContent) {
                        console.log('Cleaning up stale lock file...');
                        fs.writeFileSync(lockFile, '');
                    }
                } catch (e) {
                    try { fs.unlinkSync(lockFile); } catch (e2) { /* ignore */ }
                }
            }

            const mongoServer = await MongoMemoryServer.create({
                instance: {
                    dbPath: dbPath,
                    storageEngine: 'wiredTiger',
                    port: 27018,
                },
            });
            const mongoUri = mongoServer.getUri();
            await mongoose.connect(mongoUri + 'ums-thesis');
            console.log(`Connected to persistent embedded MongoDB`);

            // Store reference for cleanup
            global.__MONGO_SERVER = mongoServer;
        }

        // Create admin if missing
        const adminExists = await User.findOne({ email: 'admin@ums.ac.id' });
        if (!adminExists) {
            await new User({
                email: 'admin@ums.ac.id',
                password: 'adminpassword',
                role: 'admin',
                name: 'System Administrator',
            }).save();
            console.log('Created admin user');
        }

        // ===== Create 20 Staff Accounts =====
        const staffNames = [
            'Rina Wulandari', 'Teguh Prasetyo', 'Sri Mulyani', 'Bambang Hartono',
            'Endang Sari', 'Supriadi Wijaya', 'Yanti Rahayu', 'Agus Firmansyah',
            'Lilis Suryani', 'Hendra Kusuma', 'Wati Handayani', 'Doni Setiawan',
            'Rini Puspita', 'Joko Susilo', 'Nia Kurniawati', 'Eko Purnomo',
            'Dewi Maharani', 'Aris Santoso', 'Fitri Anggraini', 'Bimo Nugroho',
        ];

        const existingStaff = await User.countDocuments({ role: 'staff' });
        if (existingStaff < 20) {
            const staffToCreate = 20 - existingStaff;
            console.log(`Creating ${staffToCreate} staff accounts...`);
            let staffCreated = 0;
            for (let i = existingStaff; i < 20; i++) {
                const staffName = staffNames[i];
                const staffEmail = `${staffName.toLowerCase().replace(/\s/g, '.')}@staff.ums.ac.id`;
                const exists = await User.findOne({ email: staffEmail });
                if (exists) continue;

                await new User({
                    email: staffEmail,
                    password: 'staff123',
                    role: 'staff',
                    name: staffName,
                }).save();
                staffCreated++;
            }
            console.log(`  ✅ ${staffCreated} staff accounts created (password: staff123)`);
        } else {
            console.log(`Already have ${existingStaff} staff accounts. Skipping.`);
        }

        // Check how many students already exist
        const existingStudents = await User.countDocuments({ role: 'student' });
        if (existingStudents >= 50) {
            console.log(`Already have ${existingStudents} students. Skipping seed.`);
            await cleanup();
            return;
        }

        const toCreate = 50 - existingStudents;
        console.log(`Creating ${toCreate} dummy students with thesis submissions...`);

        let created = 0;
        for (let i = existingStudents; i < 50; i++) {
            const firstName = firstNames[i];
            const lastName = lastNames[i];
            const fullName = `${firstName} ${lastName}`;
            const nim = `L20021${String(i + 1).padStart(4, '0')}`;
            const email = `${firstName.toLowerCase()}.${lastName.toLowerCase().replace(/\s/g, '')}@student.ums.ac.id`;

            // Check if this student already exists
            const exists = await User.findOne({ email });
            if (exists) continue;

            // Create student user
            const student = await new User({
                email,
                password: 'student123',
                role: 'student',
                name: fullName,
                nim,
            }).save();

            // Create thesis submission
            const selectedFaculty = random(faculties);
            const selectedProgram = random(programs);
            const selectedItemType = random(itemTypes);
            const selectedPathway = random(pathways);
            const selectedStatus = random(statuses);
            const selectedTitle = titles[i];

            // Random date between 2025-01-01 and 2026-03-08
            const startDate = new Date('2025-01-01').getTime();
            const endDate = new Date('2026-03-08').getTime();
            const randomDate = new Date(startDate + Math.random() * (endDate - startDate));

            const history = [
                { action: 'submitted', performedBy: 'Student', notes: 'Initial submission', date: randomDate }
            ];

            const thesisData = {
                student: student._id,
                title: selectedTitle,
                abstract: random(abstracts),
                keywords: ['machine learning', 'education', 'technology', 'innovation', 'Indonesia', 'sustainability', 'healthcare'].sort(() => Math.random() - 0.5).slice(0, 3).join(', '),
                itemType: selectedItemType,
                pathway: selectedPathway,
                faculty: selectedFaculty,
                studyProgram: selectedProgram,
                studentIdNumber: nim,
                bibliography: random(['APA 7th Edition', 'IEEE', 'Chicago Style', 'Harvard', 'Vancouver']),
                status: selectedStatus,
                authors: [
                    { name: fullName, email },
                    ...(Math.random() > 0.5 ? [{ name: `${random(firstNames)} ${random(lastNames)}`, email: `coauthor${i}@ums.ac.id` }] : []),
                ],
                files: [
                    { filename: `${nim}_cover.pdf`, path: `uploads/${nim}_cover.pdf`, mimetype: 'application/pdf', size: Math.floor(Math.random() * 500000) + 50000, description: 'Cover page' },
                    { filename: `${nim}_chapter1.pdf`, path: `uploads/${nim}_chapter1.pdf`, mimetype: 'application/pdf', size: Math.floor(Math.random() * 2000000) + 100000, description: 'Chapter 1' },
                    { filename: `${nim}_fulltext.pdf`, path: `uploads/${nim}_fulltext.pdf`, mimetype: 'application/pdf', size: Math.floor(Math.random() * 5000000) + 500000, description: 'Publication manuscript' },
                ],
                submissionDate: randomDate,
                history,
            };

            if (selectedPathway === 'regular') {
                thesisData.supervisor = random(supervisors);
            } else {
                thesisData.publicationUrl = `https://doi.org/10.1234/ums.${2025 + Math.floor(Math.random() * 2)}.${String(i + 1).padStart(4, '0')}`;
                thesisData.conferenceName = random([
                    'IEEE International Conference on Information Technology',
                    'ACM SIGCHI Conference',
                    'International Journal of Computer Science',
                    'Journal of Engineering Education',
                    'Indonesian Journal of Applied Sciences',
                ]);
            }

            // Add more history and approval data based on status
            if (selectedStatus === 'approved') {
                const approvalDate = new Date(randomDate.getTime() + Math.random() * 7 * 24 * 60 * 60 * 1000);
                thesisData.approvalDate = approvalDate;
                thesisData.history.push({
                    action: 'approved', performedBy: 'System Administrator', notes: 'All documents verified and approved', date: approvalDate
                });
            } else if (selectedStatus === 'revision') {
                const revDate = new Date(randomDate.getTime() + Math.random() * 3 * 24 * 60 * 60 * 1000);
                thesisData.notes = random([
                    'Please revise chapter formatting and bibliography style.',
                    'Abstract needs to be updated with clearer methodology description.',
                    'Cover page is missing the supervisor signature field.',
                    'File format for appendices should be PDF, not DOCX.',
                    'Please add the publication DOI to your manuscript.',
                ]);
                thesisData.files[0].adminNote = 'Please update the header layout';
                thesisData.history.push({
                    action: 'revision_requested', performedBy: 'System Administrator', notes: thesisData.notes, date: revDate
                });
            } else if (selectedStatus === 'rejected') {
                const rejDate = new Date(randomDate.getTime() + Math.random() * 5 * 24 * 60 * 60 * 1000);
                thesisData.notes = random([
                    'Submission does not meet the minimum requirements. Please consult your supervisor.',
                    'Plagiarism detected above threshold. Rewrite required.',
                    'Duplicate submission detected. This has been rejected.',
                ]);
                thesisData.history.push({
                    action: 'rejected', performedBy: 'System Administrator', notes: thesisData.notes, date: rejDate
                });
            }

            await new Thesis(thesisData).save();
            created++;

            if (created % 10 === 0) {
                console.log(`  Created ${created}/${toCreate}...`);
            }
        }

        console.log(`\n✅ Seeding complete! ${created} students and theses created.`);
        console.log(`\nLogin credentials for all students: password = "student123"`);
        console.log(`Admin login: admin@ums.ac.id / adminpassword`);

    } catch (err) {
        console.error('Seed error:', err);
    }

    await cleanup();
}

async function cleanup() {
    await mongoose.disconnect();
    if (global.__MONGO_SERVER) {
        await global.__MONGO_SERVER.stop({ doCleanup: false });
    }
    process.exit(0);
}

seed();
