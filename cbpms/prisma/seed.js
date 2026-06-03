// prisma/seed.js  –  run with: npx prisma db seed
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");

const prisma = new PrismaClient();

// ─── Admin user IDs ──────────────────────────────────────────────────────────
const ADMIN_IDS = [
  { id: "RA2311003010216", name: "Ramit",              email: "rs7887@srmist.edu.in" },
  { id: "RA2311003010204", name: "Jashanveer Mandhan", email: "jm5794@srmist.edu.in" },
  { id: "RA2311003010215", name: "Darshit Kaushik",    email: "dk0248@srmist.edu.in" },
];

// ─── Name pools for realistic data ──────────────────────────────────────────
const FIRST_NAMES = [
  "Aarav","Aditya","Akash","Amir","Ananya","Anjali","Ankit","Arjun","Arnav","Ayaan",
  "Bhavya","Chirag","Deepak","Divya","Farhan","Gaurav","Harshit","Ishaan","Jatin","Kabir",
  "Kavya","Kiara","Krish","Lakshmi","Manav","Meera","Mihir","Mohit","Neeraj","Neha",
  "Nikhil","Nisha","Omkar","Pallavi","Piyush","Pooja","Priya","Rahul","Raj","Ravi",
  "Ritika","Rohit","Sachin","Sanjay","Sara","Shivam","Shreya","Siddharth","Sneha","Tanvi",
  "Uday","Varun","Vikram","Vishnu","Yash","Aditi","Akanksha","Amit","Amrita","Anuj",
  "Aparna","Aryan","Ashish","Avni","Ayesha","Bharat","Chetan","Devansh","Dhruv","Diya",
  "Ekta","Hardik","Hari","Himani","Hitesh","Ishan","Jai","Jayesh","Jinal","Karan",
  "Kavitha","Khushi","Kishan","Komal","Lata","Madhav","Mahesh","Manish","Mayank","Minal",
  "Mohana","Monika","Mukesh","Namrata","Nandini","Naveen","Nitin","Paras","Pratik","Riya",
];

const LAST_NAMES = [
  "Agarwal","Bhatia","Chadha","Chopra","Das","Deshpande","Dubey","Ghosh","Goyal","Gupta",
  "Iyer","Jain","Joshi","Kapoor","Kaur","Khan","Khanna","Kumar","Lal","Malhotra",
  "Mehta","Mishra","Mukherjee","Nair","Pandey","Patel","Pillai","Rao","Reddy","Roy",
  "Shah","Sharma","Shukla","Singh","Sinha","Srivastava","Tiwari","Trivedi","Varma","Verma",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

const ASSIGNEES = [
  "Ramit","Aarav S.","Meera I.","Darshit K.",
  "Ishaan V.","Nisha P.","Jashanveer M.","Anaya K.",
];

// ─── Project + task templates ─────────────────────────────────────────────────
const PROJECT_TEMPLATES = [
  { name: "AI Dashboard System",       description: "ML-powered analytics and real-time decision-making platform.",    status: "active",      progress: 72,  visibility: "private" },
  { name: "Cloud Migration",           description: "Migrate legacy services to AWS infrastructure.",                   status: "in-progress", progress: 45,  visibility: "private" },
  { name: "Marketing Campaign Q2",     description: "Digital marketing campaign for product launch.",                   status: "done",        progress: 100, visibility: "public"  },
  { name: "Mobile App Redesign",       description: "Apple-inspired UI overhaul for iOS and Android apps.",             status: "active",      progress: 61,  visibility: "private" },
  { name: "Database Optimization",     description: "Query tuning and index restructuring for 10x performance.",        status: "in-progress", progress: 35,  visibility: "private" },
  { name: "Security Audit",            description: "Full OWASP audit and vulnerability remediation.",                  status: "done",        progress: 100, visibility: "private" },
  { name: "API Gateway Setup",         description: "Unified API gateway with rate-limiting and auth middleware.",      status: "active",      progress: 88,  visibility: "public"  },
  { name: "User Onboarding Flow",      description: "Step-by-step onboarding wizard with progress tracking.",          status: "in-progress", progress: 52,  visibility: "private" },
  { name: "Analytics Pipeline",        description: "Real-time data pipeline using Kafka and ClickHouse.",             status: "active",      progress: 67,  visibility: "private" },
  { name: "Documentation Portal",      description: "Developer-facing docs site with search and versioning.",          status: "done",        progress: 100, visibility: "public"  },
  { name: "CI/CD Pipeline",            description: "GitHub Actions workflows for automated testing and deploys.",     status: "active",      progress: 74,  visibility: "private" },
  { name: "Search Engine Integration", description: "Elasticsearch integration for full-text product search.",         status: "in-progress", progress: 43,  visibility: "private" },
  { name: "Payment Gateway",           description: "Stripe and Razorpay integration with webhook handling.",          status: "active",      progress: 29,  visibility: "private" },
  { name: "Real-time Notifications",   description: "WebSocket-based push notification system.",                       status: "in-progress", progress: 58,  visibility: "private" },
  { name: "Admin Panel Rebuild",       description: "Rebuild the admin dashboard using Next.js and Prisma.",           status: "paused",      progress: 31,  visibility: "private" },
  { name: "Performance Testing Suite", description: "k6 and Lighthouse automated performance test suite.",             status: "active",      progress: 85,  visibility: "public"  },
  { name: "Data Export Feature",       description: "CSV/Excel/PDF export for all major data entities.",               status: "done",        progress: 100, visibility: "public"  },
  { name: "Multi-tenancy Support",     description: "Isolated tenant workspaces with shared infrastructure.",          status: "in-progress", progress: 21,  visibility: "private" },
  { name: "Social Auth Integration",   description: "OAuth login via Google, GitHub, and LinkedIn.",                   status: "active",      progress: 95,  visibility: "public"  },
  { name: "Sprint Planning Tool",      description: "Agile sprint board with velocity tracking and burndown charts.",  status: "in-progress", progress: 67,  visibility: "private" },
];

const ALL_TASKS = [
  { title: "Set up project scaffolding",          priority: "high"   },
  { title: "Configure environment variables",      priority: "medium" },
  { title: "Implement REST API endpoints",         priority: "high"   },
  { title: "Write unit tests for core logic",      priority: "medium" },
  { title: "Add pagination to list endpoints",     priority: "low"    },
  { title: "Integrate third-party SDK",            priority: "medium" },
  { title: "Code review and merge PR",             priority: "high"   },
  { title: "Fix race condition in async handler",  priority: "high"   },
  { title: "Create wireframes in Figma",           priority: "high"   },
  { title: "Design component library",             priority: "medium" },
  { title: "Accessibility audit (WCAG 2.1)",       priority: "medium" },
  { title: "Dark mode color system",               priority: "low"    },
  { title: "Responsive layout breakpoints",        priority: "high"   },
  { title: "Set up Docker Compose locally",        priority: "high"   },
  { title: "Configure Nginx reverse proxy",        priority: "medium" },
  { title: "Terraform module for VPC",             priority: "high"   },
  { title: "Write E2E tests with Playwright",      priority: "high"   },
  { title: "Load test API with k6",                priority: "medium" },
  { title: "Write API reference docs",             priority: "medium" },
  { title: "Architecture decision record (ADR)",   priority: "medium" },
];

function weightedStatus(projectStatus) {
  if (projectStatus === "done")   return "done";
  if (projectStatus === "paused") return pick(["todo", "inprogress"]);
  const r = Math.random();
  if (r < 0.30) return "todo";
  if (r < 0.65) return "inprogress";
  return "done";
}

// ─── Generate staff data ──────────────────────────────────────────────────────
function generateStaff(count = 100) {
  const staff = [];
  for (let i = 0; i < count; i++) {
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName  = LAST_NAMES[i % LAST_NAMES.length];
    const num       = String(i + 1).padStart(3, "0");
    staff.push({
      name:    `${firstName} ${lastName}`,
      email:   `${firstName.toLowerCase()}.${lastName.toLowerCase()}${num}@srmist.edu.in`,
      staffId: `ST${String(i + 1).padStart(4, "0")}`,
    });
  }
  return staff;
}

// ─── Generate student data ────────────────────────────────────────────────────
function generateStudents(count = 1000) {
  const students = [];
  for (let i = 0; i < count; i++) {
    const firstName = FIRST_NAMES[i % FIRST_NAMES.length];
    const lastName  = LAST_NAMES[Math.floor(i / FIRST_NAMES.length) % LAST_NAMES.length];
    const num       = String(i + 1).padStart(4, "0");
    students.push({
      name:  `${firstName} ${lastName}`,
      email: `${firstName.toLowerCase()}${num}@srmist.edu.in`,
      regNo: `RA2311003${String(i + 1).padStart(6, "0")}`,
    });
  }
  return students;
}

// ─── main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log("🌱  Starting seed...\n");

  // ── 1. Hash passwords once per role (fast) ────────────────────────────────
  const [adminHash, staffHash, studentHash] = await Promise.all([
    bcrypt.hash("Admin@123",   10),
    bcrypt.hash("Staff@123",   10),
    bcrypt.hash("Student@123", 10),
  ]);
  console.log("  ✅ Passwords hashed");

  // ── 2. Upsert admin users ─────────────────────────────────────────────────
  for (const u of ADMIN_IDS) {
    await prisma.user.upsert({
      where:  { email: u.email },
      update: { name: u.name, role: "admin", password: adminHash },
      create: { id: u.id, name: u.name, email: u.email, password: adminHash, role: "admin" },
    });
  }
  console.log(`  ✅ Upserted ${ADMIN_IDS.length} admin users`);

  // ── 3. Upsert 100 teaching staff ─────────────────────────────────────────
  const staffList = generateStaff(100);
  for (const s of staffList) {
    await prisma.user.upsert({
      where:  { email: s.email },
      update: { name: s.name, staffId: s.staffId, role: "staff" },
      create: { name: s.name, email: s.email, password: staffHash, role: "staff", staffId: s.staffId },
    });
  }
  console.log(`  ✅ Seeded 100 teaching staff`);

  // ── 4. Upsert 1000 students ───────────────────────────────────────────────
  const studentList = generateStudents(1000);
  for (const s of studentList) {
    await prisma.user.upsert({
      where:  { email: s.email },
      update: { name: s.name, regNo: s.regNo, role: "student" },
      create: { name: s.name, email: s.email, password: studentHash, role: "student", regNo: s.regNo },
    });
  }
  console.log(`  ✅ Seeded 1000 students`);

  // ── 5. Seed projects + tasks for each admin ───────────────────────────────
  for (const admin of ADMIN_IDS) {
    await prisma.task.deleteMany({ where: { createdById: admin.id } });
    await prisma.project.deleteMany({ where: { createdById: admin.id } });
    console.log(`\n  Seeding projects for ${admin.name}...`);

    const shuffled = [...PROJECT_TEMPLATES].sort(() => Math.random() - 0.5);
    for (const tmpl of shuffled) {
      const createdAt = daysAgo(Math.floor(Math.random() * 180) + 1);
      const updatedAt = daysAgo(Math.floor(Math.random() * 14));
      const project   = await prisma.project.create({
        data: {
          name: tmpl.name, description: tmpl.description,
          status: tmpl.status, progress: tmpl.progress,
          visibility: tmpl.visibility, createdById: admin.id,
          createdAt, updatedAt,
        },
      });

      const taskCount = 2 + Math.floor(Math.random() * 3);
      const usedIdx = new Set();
      for (let j = 0; j < taskCount; j++) {
        let idx;
        do { idx = Math.floor(Math.random() * ALL_TASKS.length); } while (usedIdx.has(idx));
        usedIdx.add(idx);
        const t = ALL_TASKS[idx];
        const taskCreatedAt = new Date(createdAt.getTime() + Math.random() * (Date.now() - createdAt.getTime()));
        await prisma.task.create({
          data: {
            title: t.title, description: `Task for ${project.name}.`,
            priority: t.priority, status: weightedStatus(tmpl.status),
            tags: pick(["Design","Backend","Frontend","API","Docs","QA","Infra"]),
            assignedTo: pick(ASSIGNEES), projectId: project.id,
            createdById: admin.id, createdAt: taskCreatedAt, updatedAt: taskCreatedAt,
            dueDate: daysAgo(-Math.floor(Math.random() * 30)),
          },
        });
      }
    }
    console.log(`  ✅ 20 projects + tasks seeded for ${admin.name}`);
  }

  const [userCount, projectCount, taskCount] = await Promise.all([
    prisma.user.count(),
    prisma.project.count(),
    prisma.task.count(),
  ]);

  const staffCount   = await prisma.user.count({ where: { role: "staff"   } });
  const studentCount = await prisma.user.count({ where: { role: "student" } });
  const adminCount   = await prisma.user.count({ where: { role: "admin"   } });

  console.log(`\n🎉 Done!`);
  console.log(`   👥 ${userCount} users total (${adminCount} admin · ${staffCount} staff · ${studentCount} students)`);
  console.log(`   📁 ${projectCount} projects · ✅ ${taskCount} tasks\n`);
  console.log("🔑 Admin login:   rs7887@srmist.edu.in  |  Admin@123");
  console.log("👨‍🏫 Staff login:   aarav.agarwal001@srmist.edu.in  |  Staff ID: ST0001");
  console.log("🎓 Student login: aarav0001@srmist.edu.in  |  Reg No: RA2311003000001");
}

main()
  .catch(e => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
