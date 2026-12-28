const path = require('path');
const dotenv = require('dotenv');

// Load environment variables (server/.env and root .env fallback).
// dotenv does not overwrite variables already present in the shell, so CI/Docker MONGODB_URI takes priority.
dotenv.config({ path: path.join(__dirname, '../.env') });
dotenv.config({ path: path.join(__dirname, '../../.env') });

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');

const User = require('../models/User');
const Student = require('../models/Student');
const Recruiter = require('../models/Recruiter');
const Opening = require('../models/Opening');
const Application = require('../models/Application');
const Message = require('../models/Message');
const Notification = require('../models/Notification');

const { computeMatch } = require('../services/matchService');
const { students, openings, applications } = require('./seedData');

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const EMAIL_DOMAIN = 'talentmatch.com';

const ACCOUNTS = {
  admin: {
    name: 'System Administrator',
    email: `admin@${EMAIL_DOMAIN}`,
    password: 'AdminPassword123!',
    role: 'admin',
    status: 'approved',
  },
  approvedRecruiter: {
    name: 'Priya Nair',
    email: `recruiter.approved@${EMAIL_DOMAIN}`,
    password: 'RecruiterPassword123!',
    role: 'recruiter',
    status: 'approved',
    companyName: 'Nexus Tech Global',
    websiteUrl: 'https://nexustech.io',
  },
  pendingRecruiter: {
    name: 'Rohan Mehta',
    email: `recruiter.pending@${EMAIL_DOMAIN}`,
    password: 'RecruiterPassword123!',
    role: 'recruiter',
    status: 'pending',
    companyName: 'Apex Innovations',
    websiteUrl: 'https://apexinnovations.dev',
  },
  studentPassword: 'StudentPassword123!',
};

async function seed() {
  // Refuse to run in production
  if (process.env.NODE_ENV === 'production') {
    console.error('ERROR: Seed script refused to run in production environment (NODE_ENV=production).');
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const isDemo = args.includes('--demo');
  const isReset = args.includes('--reset');
  const dbArg = args.find((arg) => arg.startsWith('--db='));
  const requestedDb = dbArg ? dbArg.slice('--db='.length) : null;

  console.log(`\n=============================================================`);
  console.log(`   STARTING DATABASE SEEDING (Mode: ${isDemo ? 'DEMO' : 'STANDARD'}${isReset ? ' + RESET' : ''})`);
  console.log(`=============================================================`);

  await connectDB();

  const connectedDb = mongoose.connection.name;
  console.log(`Connected database: ${connectedDb}`);

  const now = Date.now();

  async function upsertUser({ name, email, password, role, status }) {
    const normalizedEmail = email.toLowerCase();
    const passwordHash = await bcrypt.hash(password, 10);
    return User.findOneAndUpdate(
      { email: normalizedEmail },
      {
        $set: {
          name,
          email: normalizedEmail,
          passwordHash,
          role,
          status,
        },
        $setOnInsert: {
          createdAt: new Date(now),
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
  }

  try {
    // -------------------------------------------------------------
    // 0. OPTIONAL RESET (REQUIRES MATCHING --db=<name>)
    // -------------------------------------------------------------
    if (isReset) {
      if (!requestedDb || requestedDb !== connectedDb) {
        console.error(
          `ERROR: --reset requires --db=${connectedDb} to confirm the target database (received: ${requestedDb ? `--db=${requestedDb}` : 'missing'}). No data was deleted.`
        );
        process.exitCode = 1;
        return;
      }

      console.log(`\n[0/4] Resetting app collections in database "${connectedDb}"...`);
      await Promise.all([
        Message.deleteMany({}),
        Notification.deleteMany({}),
        Application.deleteMany({}),
        Opening.deleteMany({}),
        Student.deleteMany({}),
        Recruiter.deleteMany({}),
        User.deleteMany({}),
      ]);
      console.log('  ✓ Emptied User, Student, Recruiter, Opening, Application, Message, and Notification collections.');
    }

    // -------------------------------------------------------------
    // 1. ADMIN & RECRUITERS
    // -------------------------------------------------------------
    console.log('\n[1/4] Upserting admin and recruiter accounts & profiles...');

    const admin = await upsertUser(ACCOUNTS.admin);

    const approvedRecruiter = await upsertUser(ACCOUNTS.approvedRecruiter);
    await Recruiter.findOneAndUpdate(
      { userId: approvedRecruiter._id },
      {
        $set: {
          userId: approvedRecruiter._id,
          companyName: ACCOUNTS.approvedRecruiter.companyName,
          websiteUrl: ACCOUNTS.approvedRecruiter.websiteUrl,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );

    const pendingRecruiter = await upsertUser(ACCOUNTS.pendingRecruiter);
    await Recruiter.findOneAndUpdate(
      { userId: pendingRecruiter._id },
      {
        $set: {
          userId: pendingRecruiter._id,
          companyName: ACCOUNTS.pendingRecruiter.companyName,
          websiteUrl: ACCOUNTS.pendingRecruiter.websiteUrl,
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    console.log('  ✓ Admin, Priya Nair (Nexus Tech Global), and Rohan Mehta (Apex Innovations) upserted.');

    // -------------------------------------------------------------
    // 2. FIVE STUDENT ACCOUNTS & FIXED PROFILES
    // -------------------------------------------------------------
    console.log('\n[2/4] Upserting 5 student accounts and fixed profiles...');

    const seededStudents = {};
    const studentEntries = Object.entries(students);

    for (const [key, def] of studentEntries) {
      const email = `${key}@${EMAIL_DOMAIN}`;
      const user = await upsertUser({
        name: def.name,
        email,
        password: ACCOUNTS.studentPassword,
        role: 'student',
        status: 'approved',
      });

      const studentDoc = await Student.findOneAndUpdate(
        { userId: user._id },
        {
          $set: {
            userId: user._id,
            skills: def.skills,
            interests: def.interests,
            availability: def.availability,
            githubUsername: def.githubUsername,
            githubStats: def.githubStats,
            linkedinUrl: '',
            portfolioUrl: '',
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );

      seededStudents[key] = { user, studentDoc };
    }
    console.log(`  ✓ ${studentEntries.length} student profiles upserted from seedData.js (no network calls).`);

    // -------------------------------------------------------------
    // 3. OPENINGS (OWNED BY PRIYA NAIR / NEXUS TECH GLOBAL)
    // -------------------------------------------------------------
    console.log('\n[3/4] Upserting job openings...');

    const seededOpenings = {};
    const openingEntries = Object.entries(openings);

    for (const [key, def] of openingEntries) {
      const createdAt = new Date(now - def.daysAgo * DAY_MS);
      const opening = await Opening.findOneAndUpdate(
        { recruiterId: approvedRecruiter._id, title: def.title },
        {
          $set: {
            recruiterId: approvedRecruiter._id,
            title: def.title,
            description: def.description,
            requiredSkills: def.requiredSkills,
            availabilityNeeds: def.availabilityNeeds,
            status: def.status,
            createdAt,
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );
      seededOpenings[key] = opening;
      console.log(`  ✓ Opening "${opening.title}" (${opening.status}) upserted.`);
    }

    // -------------------------------------------------------------
    // 4. DEMO DATA (APPLICATIONS, MESSAGES, NOTIFICATIONS)
    // -------------------------------------------------------------
    const demoApplicationsReport = [];
    if (isDemo) {
      console.log('\n[4/4] Demo mode active: Upserting applications, messages, and notifications...');

      // One recruiter_approved notification to Priya (read, dated before oldest opening)
      await Notification.findOneAndUpdate(
        {
          userId: approvedRecruiter._id,
          type: 'recruiter_approved',
          applicationId: { $exists: false },
        },
        {
          $set: {
            userId: approvedRecruiter._id,
            type: 'recruiter_approved',
            message: 'Your recruiter account has been approved! You can now create and post job openings.',
            isRead: true,
            createdAt: new Date(now - 50 * DAY_MS),
          },
        },
        { upsert: true, returnDocument: 'after', runValidators: true }
      );

      for (const appDef of applications) {
        const studentInfo = seededStudents[appDef.student];
        const opening = seededOpenings[appDef.opening];

        if (!studentInfo || !opening) {
          throw new Error(`Invalid application seed entry: student="${appDef.student}", opening="${appDef.opening}"`);
        }

        const { score: matchScore } = computeMatch(studentInfo.studentDoc, opening);
        const appliedAt = new Date(now - appDef.daysAgo * DAY_MS);
        const isRead = appDef.daysAgo > 7;

        const app = await Application.findOneAndUpdate(
          { studentId: studentInfo.user._id, openingId: opening._id },
          {
            $set: {
              studentId: studentInfo.user._id,
              openingId: opening._id,
              status: appDef.status,
              matchScore,
              appliedAt,
            },
          },
          { upsert: true, returnDocument: 'after', runValidators: true }
        );

        // Recruiter notification: application_received
        await Notification.findOneAndUpdate(
          {
            userId: approvedRecruiter._id,
            type: 'application_received',
            applicationId: app._id,
          },
          {
            $set: {
              userId: approvedRecruiter._id,
              type: 'application_received',
              message: `${studentInfo.user.name} applied to ${opening.title}`,
              applicationId: app._id,
              openingId: opening._id,
              isRead,
              createdAt: appliedAt,
            },
          },
          { upsert: true, returnDocument: 'after', runValidators: true }
        );

        // Student notification (shortlisted, accepted, rejected)
        if (['shortlisted', 'accepted', 'rejected'].includes(appDef.status)) {
          let notifType;
          let notifMessage;
          if (appDef.status === 'shortlisted') {
            notifType = 'application_shortlisted';
            notifMessage = `Your application for "${opening.title}" has been shortlisted!`;
          } else if (appDef.status === 'accepted') {
            notifType = 'application_accepted';
            notifMessage = `Congratulations! Your application for "${opening.title}" has been accepted!`;
          } else {
            notifType = 'application_rejected';
            notifMessage = `Your application for "${opening.title}" was not selected.`;
          }

          const statusNotifCreatedAt = new Date(Math.min(appliedAt.getTime() + 12 * HOUR_MS, now));
          await Notification.findOneAndUpdate(
            {
              userId: studentInfo.user._id,
              type: notifType,
              applicationId: app._id,
            },
            {
              $set: {
                userId: studentInfo.user._id,
                type: notifType,
                message: notifMessage,
                applicationId: app._id,
                openingId: opening._id,
                isRead,
                createdAt: statusNotifCreatedAt,
              },
            },
            { upsert: true, returnDocument: 'after', runValidators: true }
          );
        }

        // Messages: create only when that application has none
        let messageStatus = '0';
        if (Array.isArray(appDef.messages) && appDef.messages.length > 0) {
          const existingMsgCount = await Message.countDocuments({ applicationId: app._id });
          if (existingMsgCount === 0) {
            const firstMsgTime = appliedAt.getTime() + DAY_MS;
            const docs = appDef.messages.map(([fromRecruiter, text], idx) => ({
              applicationId: app._id,
              senderId: fromRecruiter ? approvedRecruiter._id : studentInfo.user._id,
              text,
              timestamp: new Date(firstMsgTime + idx * 5 * MINUTE_MS),
            }));
            await Message.create(docs);
            messageStatus = `${docs.length} (created)`;
          } else {
            messageStatus = `${existingMsgCount} (retained)`;
          }
        }

        demoApplicationsReport.push({
          Student: appDef.student,
          Opening: appDef.opening,
          Status: app.status,
          matchScore: app.matchScore,
          Messages: messageStatus,
        });
      }
    } else {
      console.log('\n[4/4] Standard mode: Skipping applications, messages, and notifications (run `npm run seed:demo` for demo data).');
    }

    // -------------------------------------------------------------
    // 5. OUTPUT & SUMMARY TABLES
    // -------------------------------------------------------------
    console.log('\n=============================================================');
    console.log('             TALENT MATCH DEMO CREDENTIALS                   ');
    console.log('=============================================================');
    console.table([
      { Role: 'Admin', Name: admin.name, Email: admin.email, Password: ACCOUNTS.admin.password, Status: admin.status },
      { Role: 'Approved Recruiter', Name: approvedRecruiter.name, Email: approvedRecruiter.email, Password: ACCOUNTS.approvedRecruiter.password, Status: approvedRecruiter.status },
      { Role: 'Pending Recruiter', Name: pendingRecruiter.name, Email: pendingRecruiter.email, Password: ACCOUNTS.pendingRecruiter.password, Status: pendingRecruiter.status },
      ...studentEntries.map(([key, def], idx) => ({
        Role: `Student ${idx + 1}`,
        Name: def.name,
        Email: `${key}@${EMAIL_DOMAIN}`,
        Password: ACCOUNTS.studentPassword,
        Status: 'approved',
      })),
    ]);

    const [
      userCount,
      recruiterCount,
      studentCount,
      openingCount,
      applicationCount,
      messageCount,
      notificationCount,
    ] = await Promise.all([
      User.countDocuments(),
      Recruiter.countDocuments(),
      Student.countDocuments(),
      Opening.countDocuments(),
      Application.countDocuments(),
      Message.countDocuments(),
      Notification.countDocuments(),
    ]);

    console.log('\n=============================================================');
    console.log('                  DATABASE DOCUMENT COUNTS                   ');
    console.log('=============================================================');
    console.table([
      { Collection: 'users', Count: userCount },
      { Collection: 'recruiters', Count: recruiterCount },
      { Collection: 'students', Count: studentCount },
      { Collection: 'openings', Count: openingCount },
      { Collection: 'applications', Count: applicationCount },
      { Collection: 'messages', Count: messageCount },
      { Collection: 'notifications', Count: notificationCount },
    ]);

    if (isDemo && demoApplicationsReport.length > 0) {
      console.log('\n=============================================================');
      console.log('               SEEDED DEMO APPLICATIONS                      ');
      console.log('=============================================================');
      console.table(demoApplicationsReport);
    }

    console.log('\nDatabase seeding completed successfully!');
  } catch (error) {
    console.error('Seeding execution error:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
    console.log('Database disconnected.');
  }
}

seed();
