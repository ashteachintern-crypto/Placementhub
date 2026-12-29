import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { pool } from "./pool";

function makeDefaultCv(
  name: string,
  email: string,
  phone: string,
  cgpa: number,
  skills: string[],
  collegeName = "ABC Institute of Technology"
) {
  return {
    personal: {
      fullName: name,
      email,
      mobile: phone,
      dob: "12 Apr 2004",
      gender: "Male",
      address: "123, MG Road, Civil Lines",
      city: "Bhopal",
      state: "Madhya Pradesh",
      pincode: "462001",
    },
    education: [
      {
        qualification: "B.Tech (CSE)",
        institute: collegeName,
        year: "2026",
        score: `${cgpa} CGPA`,
      },
      {
        qualification: "12th (CBSE)",
        institute: "XYZ Senior Secondary School",
        year: "2022",
        score: "85.4%",
      },
    ],
    skills,
    projects: [
      {
        title: "Placement Management System",
        description:
          "A web-based application to manage placement activities for students, companies, and colleges.",
      },
    ],
    internships: [
      {
        role: "Web Development Intern",
        company: "TechNova Solutions",
        duration: "Jun 2025 – Aug 2025",
      },
    ],
    certifications: [
      { name: "Python Programming", issuer: "NPTEL" },
      { name: "Web Development", issuer: "Coursera" },
    ],
    achievements: ["Winner – Smart India Campus Hackathon 2025"],
    extracurricular: ["Google Developer Student Club Core Member"],
    references: ["Dr. Rajesh Kumar – TPO, ABC Institute of Technology"],
    additionalInfo: "Available for immediate joining in 2026.",
  };
}

export async function runSchema() {
  const localSchema = path.join(__dirname, "schema.sql");
  const fallbackSchema = path.join(process.cwd(), "src", "db", "schema.sql");
  const schemaPath = fs.existsSync(localSchema) ? localSchema : fallbackSchema;
  const sql = fs.readFileSync(schemaPath, "utf8");
  await pool.query(sql);
}

export async function seedIfEmpty() {
  const { rows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM users");
  if (rows[0].cnt > 0) {
    return;
  }

  console.log("Seeding Placement Hub PostgreSQL database...");
  const passwordHash = await bcrypt.hash("demo1234", 10);

  // 1. Seed Users
  const userInserts = [
    // Colleges (0..3)
    { role: "college", email: "tpo@abcit.ac.in", mobile: "+91 98765 43210", fullName: "Dr. Rajesh Kumar" },
    { role: "college", email: "tpo@rgpv.ac.in", mobile: "+91 98765 43211", fullName: "Prof. Sanjay Tiwari" },
    { role: "college", email: "tpo@sit.ac.in", mobile: "+91 98765 43212", fullName: "Dr. Meena Patel" },
    { role: "college", email: "tpo@bec.ac.in", mobile: "+91 98765 43213", fullName: "Prof. Vivek Dubey" },
    // Companies (4..11)
    { role: "company", email: "official@abctechnologies.com", mobile: "+91 98765 43210", fullName: "Rahul Verma" },
    { role: "company", email: "hr@technova.io", mobile: "+91 98111 22334", fullName: "Anjali Desai" },
    { role: "company", email: "talent@brightpath.in", mobile: "+91 98222 33445", fullName: "Vikram Kulkarni" },
    { role: "company", email: "hiring@datacore.io", mobile: "+91 98333 44556", fullName: "Neha Sinha" },
    { role: "company", email: "careers@innotech.com", mobile: "+91 98444 55667", fullName: "Sandeep Rao" },
    { role: "company", email: "jobs@cloudedge.in", mobile: "+91 98555 66778", fullName: "Kiran Joshi" },
    { role: "company", email: "hr@xyzsolutions.com", mobile: "+91 98666 77889", fullName: "Priya Menon" },
    { role: "company", email: "campus@lmninfotech.com", mobile: "+91 98777 88990", fullName: "Arjun Malhotra" },
    // Students (12..24)
    { role: "student", email: "demo.student@example.com", mobile: "+91 98765 43210", fullName: "Aarav Sharma" },
    { role: "student", email: "new.student@example.com", mobile: "+91 98765 99999", fullName: "Demo Student" },
    { role: "student", email: "aditi.sharma@abcit.ac.in", mobile: "+91 98100 11101", fullName: "Aditi Sharma" },
    { role: "student", email: "rohan.verma@abcit.ac.in", mobile: "+91 98100 11102", fullName: "Rohan Verma" },
    { role: "student", email: "priya.nair@abcit.ac.in", mobile: "+91 98100 11103", fullName: "Priya Nair" },
    { role: "student", email: "vivek.singh@abcit.ac.in", mobile: "+91 98100 11104", fullName: "Vivek Singh" },
    { role: "student", email: "sneha.patil@abcit.ac.in", mobile: "+91 98100 11105", fullName: "Sneha Patil" },
    { role: "student", email: "riya.mehta@abcit.ac.in", mobile: "+91 98100 11106", fullName: "Riya Mehta" },
    { role: "student", email: "kunal.verma@rgpv.ac.in", mobile: "+91 98100 11107", fullName: "Kunal Verma" },
    { role: "student", email: "sneha.kapoor@abcit.ac.in", mobile: "+91 98100 11108", fullName: "Sneha Kapoor" },
    { role: "student", email: "aditya.nair@sit.ac.in", mobile: "+91 98100 11109", fullName: "Aditya Nair" },
    { role: "student", email: "kunal.deshmukh@example.com", mobile: "+91 98100 11110", fullName: "Kunal Deshmukh" },
    { role: "student", email: "neha.kapoor@example.com", mobile: "+91 98100 11111", fullName: "Neha Kapoor" },
  ];

  const userIds: number[] = [];
  for (const u of userInserts) {
    const res = await pool.query(
      `INSERT INTO users (role, email, mobile, password_hash, full_name)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [u.role, u.email, u.mobile, passwordHash, u.fullName]
    );
    userIds.push(res.rows[0].id);
  }

  // 2. Seed Colleges
  const collegesData = [
    {
      userId: userIds[0],
      name: "ABC Institute of Technology",
      code: "ABCIT001",
      type: "Private",
      year: 2010,
      uni: "RGPV, Bhopal",
      acc: "NAAC A",
      web: "https://www.abcit.ac.in",
      email: "info@abcit.ac.in",
      phone: "+91 755 123 4567",
      city: "Bhopal",
      state: "Madhya Pradesh",
      pincode: "462021",
      addr: "Airport Road, Gandhinagar, Bhopal, Madhya Pradesh – 462021",
      officer: "Dr. Rajesh Kumar",
      officerEmail: "tpo@abcit.ac.in",
      officerMobile: "+91 98765 43210",
      officerAlt: "+91 755 987 6543",
      programs: "B.Tech, M.Tech, MCA",
      batchSize: 1200,
    },
    {
      userId: userIds[1],
      name: "RGPV College of Engineering",
      code: "RGPV002",
      type: "Government",
      year: 1998,
      uni: "RGPV, Bhopal",
      acc: "NAAC A+",
      web: "https://www.rgpv.ac.in",
      email: "info@rgpv.ac.in",
      phone: "+91 755 267 8899",
      city: "Bhopal",
      state: "Madhya Pradesh",
      pincode: "462033",
      addr: "Airport Bypass Road, Bhopal, Madhya Pradesh – 462033",
      officer: "Prof. Sanjay Tiwari",
      officerEmail: "tpo@rgpv.ac.in",
      officerMobile: "+91 98765 43211",
      officerAlt: "+91 755 267 8800",
      programs: "B.Tech, M.Tech, PhD",
      batchSize: 2000,
    },
    {
      userId: userIds[2],
      name: "Sagar Institute of Technology",
      code: "SIT003",
      type: "Private",
      year: 2007,
      uni: "RGPV, Bhopal",
      acc: "NAAC B+",
      web: "https://www.sit.ac.in",
      email: "info@sit.ac.in",
      phone: "+91 7582 223344",
      city: "Sagar",
      state: "Madhya Pradesh",
      pincode: "470001",
      addr: "Civil Lines Road, Sagar, Madhya Pradesh – 470001",
      officer: "Dr. Meena Patel",
      officerEmail: "tpo@sit.ac.in",
      officerMobile: "+91 98765 43212",
      officerAlt: "+91 7582 223300",
      programs: "B.Tech, MBA, MCA",
      batchSize: 950,
    },
    {
      userId: userIds[3],
      name: "Bhopal Engineering College",
      code: "BEC004",
      type: "Autonomous",
      year: 2003,
      uni: "Barkatullah University",
      acc: "NAAC A",
      web: "https://www.bec.ac.in",
      email: "info@bec.ac.in",
      phone: "+91 755 244 5566",
      city: "Bhopal",
      state: "Madhya Pradesh",
      pincode: "462016",
      addr: "Kolar Road, Bhopal, Madhya Pradesh – 462016",
      officer: "Prof. Vivek Dubey",
      officerEmail: "tpo@bec.ac.in",
      officerMobile: "+91 98765 43213",
      officerAlt: "+91 755 244 5500",
      programs: "B.Tech, M.Tech, MBA",
      batchSize: 1500,
    },
  ];

  const collegeIds: number[] = [];
  for (const c of collegesData) {
    const res = await pool.query(
      `INSERT INTO colleges (
        user_id, college_name, college_code, college_type, established_year,
        affiliated_university, accreditation, website, official_email, contact_number,
        city, state, pincode, full_address, officer_name, officer_email,
        officer_mobile, officer_alternate_number, programs_summary, batch_size
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20) RETURNING id`,
      [
        c.userId, c.name, c.code, c.type, c.year, c.uni, c.acc, c.web,
        c.email, c.phone, c.city, c.state, c.pincode, c.addr,
        c.officer, c.officerEmail, c.officerMobile, c.officerAlt,
        c.programs, c.batchSize,
      ]
    );
    collegeIds.push(res.rows[0].id);
  }

  // 3. Seed Departments for ABC Institute of Technology
  const deptData = [
    { name: "Computer Science & Engineering", code: "CSE", program: "B.Tech", admin: "Prof. Amitabh Roy", email: "cse.tpo@abcit.ac.in", phone: "+91 98260 10001", count: 300 },
    { name: "Information Technology", code: "IT", program: "B.Tech", admin: "Prof. Sunita Verma", email: "it.tpo@abcit.ac.in", phone: "+91 98260 10002", count: 250 },
    { name: "Electronics & Communication", code: "ECE", program: "B.Tech", admin: "Dr. Manish Saxena", email: "ece.tpo@abcit.ac.in", phone: "+91 98260 10003", count: 250 },
    { name: "Mechanical Engineering", code: "ME", program: "B.Tech", admin: "Prof. Rakesh Tiwari", email: "me.tpo@abcit.ac.in", phone: "+91 98260 10004", count: 200 },
    { name: "Civil Engineering", code: "CE", program: "B.Tech", admin: "Prof. Kavita Joshi", email: "ce.tpo@abcit.ac.in", phone: "+91 98260 10005", count: 150 },
    { name: "Finance & Management", code: "Finance", program: "MBA", admin: "Dr. Pankaj Jain", email: "finance.tpo@abcit.ac.in", phone: "+91 98260 10006", count: 100 },
  ];
  const deptIds: number[] = [];
  for (const d of deptData) {
    const res = await pool.query(
      `INSERT INTO departments (college_id, name, code, degree_program, sub_admin_name, sub_admin_email, sub_admin_phone, total_students)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [collegeIds[0], d.name, d.code, d.program, d.admin, d.email, d.phone, d.count]
    );
    deptIds.push(res.rows[0].id);
  }

  // 4. Seed Companies
  const companiesData = [
    { userId: userIds[4], name: "ABC Technologies Pvt. Ltd.", short: "A", btype: "Private Limited", ind: "IT Services & Software", web: "https://www.abctechnologies.com", email: "official@abctechnologies.com", phone: "+91 98765 43210", addr: "Plot No. 24, IT Park, Hoshangabad Road, Bhopal, Madhya Pradesh – 462026", city: "Bhopal", state: "Madhya Pradesh", pin: "462026", rep: "Rahul Verma", repDes: "HR Manager", repMob: "+91 91234 56789", repEmail: "rahul.verma@abctechnologies.com" },
    { userId: userIds[5], name: "TechNova Solutions", short: "T", btype: "Private Limited", ind: "IT Services", web: "https://www.technova.io", email: "hr@technova.io", phone: "+91 80 4123 8800", addr: "Outer Ring Road, Bellandur, Bengaluru", city: "Bengaluru", state: "Karnataka", pin: "560103", rep: "Anjali Desai", repDes: "Campus Lead", repMob: "+91 98111 22334", repEmail: "anjali@technova.io" },
    { userId: userIds[6], name: "BrightPath", short: "B", btype: "LLP", ind: "Business Analytics", web: "https://www.brightpath.in", email: "talent@brightpath.in", phone: "+91 20 6712 4500", addr: "Hinjewadi Phase 2, Pune", city: "Pune", state: "Maharashtra", pin: "411057", rep: "Vikram Kulkarni", repDes: "Talent Acquisition", repMob: "+91 98222 33445", repEmail: "vikram@brightpath.in" },
    { userId: userIds[7], name: "DataCore", short: "D", btype: "Private Limited", ind: "Cloud & Data Engineering", web: "https://www.datacore.io", email: "hiring@datacore.io", phone: "+91 40 3322 9900", addr: "HITEC City, Madhapur, Hyderabad", city: "Hyderabad", state: "Telangana", pin: "500081", rep: "Neha Sinha", repDes: "HR Specialist", repMob: "+91 98333 44556", repEmail: "neha@datacore.io" },
    { userId: userIds[8], name: "InnoTech", short: "I", btype: "Private Limited", ind: "Product Engineering", web: "https://www.innotech.com", email: "careers@innotech.com", phone: "+91 120 456 7788", addr: "Sector 62, Noida", city: "Noida", state: "Uttar Pradesh", pin: "201309", rep: "Sandeep Rao", repDes: "University Relations", repMob: "+91 98444 55667", repEmail: "sandeep@innotech.com" },
    { userId: userIds[9], name: "CloudEdge", short: "C", btype: "Private Limited", ind: "Quality Assurance & SaaS", web: "https://www.cloudedge.in", email: "jobs@cloudedge.in", phone: "+91 124 445 6677", addr: "Cyber City, Gurugram", city: "Gurugram", state: "Haryana", pin: "122002", rep: "Kiran Joshi", repDes: "Recruiter", repMob: "+91 98555 66778", repEmail: "kiran@cloudedge.in" },
    { userId: userIds[10], name: "XYZ Solutions Pvt. Ltd.", short: "X", btype: "Private Limited", ind: "Enterprise Software", web: "https://www.xyzsolutions.com", email: "hr@xyzsolutions.com", phone: "+91 80 5544 3322", addr: "Electronic City, Bengaluru", city: "Bengaluru", state: "Karnataka", pin: "560100", rep: "Priya Menon", repDes: "HR Director", repMob: "+91 98666 77889", repEmail: "priya@xyzsolutions.com" },
    { userId: userIds[11], name: "LMN Infotech Pvt. Ltd.", short: "L", btype: "Private Limited", ind: "IT Consulting", web: "https://www.lmninfotech.com", email: "campus@lmninfotech.com", phone: "+91 20 8899 7766", addr: "Magarpatta City, Pune", city: "Pune", state: "Maharashtra", pin: "411013", rep: "Arjun Malhotra", repDes: "Campus Partner", repMob: "+91 98777 88990", repEmail: "arjun@lmninfotech.com" },
  ];

  const companyIds: number[] = [];
  for (const c of companiesData) {
    const res = await pool.query(
      `INSERT INTO companies (
        user_id, company_name, short_code, business_type, industry, website,
        official_email, contact_number, office_address, city, state, pincode,
        rep_name, rep_designation, rep_mobile, rep_email, registered_date
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,'2024-03-15') RETURNING id`,
      [
        c.userId, c.name, c.short, c.btype, c.ind, c.web, c.email, c.phone,
        c.addr, c.city, c.state, c.pin, c.rep, c.repDes, c.repMob, c.repEmail,
      ]
    );
    companyIds.push(res.rows[0].id);
  }

  // 5. Seed Students
  const studentsData = [
    { userId: userIds[12], collegeId: collegeIds[0], deptId: deptIds[0], name: "Aarav Sharma", roll: "ABCIT23001", dept: "CSE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "demo.student@example.com", mobile: "+91 98765 43210", cgpa: 8.8, tenth: 94.0, twelfth: 92.0, exp: 1.5, skills: ["Financial Modelling", "Excel", "Java", "Python", "JavaScript", "React", "SQL"] },
    { userId: userIds[13], collegeId: null, deptId: null, name: "Demo Student", roll: "", dept: "CSE", course: "B.Tech", adm: 2022, pass: 2026, sem: "7th Semester", email: "new.student@example.com", mobile: "+91 98765 99999", cgpa: 8.2, tenth: 91.0, twelfth: 88.0, exp: 0.5, skills: ["Java", "Python", "React", "MySQL"] },
    { userId: userIds[14], collegeId: collegeIds[0], deptId: deptIds[0], name: "Aditi Sharma", roll: "2024CSE0018", dept: "CSE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "aditi.sharma@abcit.ac.in", mobile: "+91 98100 11101", cgpa: 8.9, tenth: 95.0, twelfth: 93.0, exp: 1.0, skills: ["Java", "Spring Boot", "SQL", "React"] },
    { userId: userIds[15], collegeId: collegeIds[0], deptId: deptIds[0], name: "Rohan Verma", roll: "2024CSE0024", dept: "CSE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "rohan.verma@abcit.ac.in", mobile: "+91 98100 11102", cgpa: 8.5, tenth: 90.0, twelfth: 89.0, exp: 1.0, skills: ["Financial Modelling", "Power BI", "SQL", "Python"] },
    { userId: userIds[16], collegeId: collegeIds[0], deptId: deptIds[2], name: "Priya Nair", roll: "2024ECE0031", dept: "ECE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "priya.nair@abcit.ac.in", mobile: "+91 98100 11103", cgpa: 8.7, tenth: 93.0, twelfth: 91.0, exp: 1.0, skills: ["Embedded C", "Python", "React", "Node.js"] },
    { userId: userIds[17], collegeId: collegeIds[0], deptId: deptIds[1], name: "Vivek Singh", roll: "2024IT0045", dept: "IT", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "vivek.singh@abcit.ac.in", mobile: "+91 98100 11104", cgpa: 7.4, tenth: 84.0, twelfth: 82.0, exp: 0.5, skills: ["Testing", "Selenium", "Java"] },
    { userId: userIds[18], collegeId: collegeIds[0], deptId: deptIds[0], name: "Sneha Patil", roll: "2024CSE0050", dept: "CSE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "sneha.patil@abcit.ac.in", mobile: "+91 98100 11105", cgpa: 9.0, tenth: 96.0, twelfth: 94.0, exp: 1.5, skills: ["Python", "SQL", "Data Engineering", "AWS"] },
    { userId: userIds[19], collegeId: collegeIds[0], deptId: deptIds[1], name: "Riya Mehta", roll: "ABCIT23017", dept: "IT", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "riya.mehta@abcit.ac.in", mobile: "+91 98100 11106", cgpa: 8.6, tenth: 95.0, twelfth: 91.0, exp: 1.0, skills: ["Financial Modelling", "Power BI", "TypeScript", "Next.js"] },
    { userId: userIds[20], collegeId: collegeIds[1], deptId: null, name: "Kunal Verma", roll: "RGPV23045", dept: "ECE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "kunal.verma@rgpv.ac.in", mobile: "+91 98100 11107", cgpa: 8.4, tenth: 92.0, twelfth: 90.0, exp: 1.2, skills: ["Financial Modelling", "SQL", "Java", "Spring Boot"] },
    { userId: userIds[21], collegeId: collegeIds[0], deptId: deptIds[0], name: "Sneha Kapoor", roll: "ABCIT23032", dept: "CSE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "sneha.kapoor@abcit.ac.in", mobile: "+91 98100 11108", cgpa: 9.1, tenth: 96.0, twelfth: 94.0, exp: 2.0, skills: ["Financial Modelling", "Python", "React", "PostgreSQL"] },
    { userId: userIds[22], collegeId: collegeIds[2], deptId: null, name: "Aditya Nair", roll: "SIT23021", dept: "ME", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "aditya.nair@sit.ac.in", mobile: "+91 98100 11109", cgpa: 8.3, tenth: 93.0, twelfth: 90.0, exp: 1.0, skills: ["Financial Modelling", "Excel", "Python", "CAD"] },
    { userId: userIds[23], collegeId: null, deptId: null, name: "Kunal Deshmukh", roll: "2024IT0062", dept: "IT", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "kunal.deshmukh@example.com", mobile: "+91 98100 11110", cgpa: 8.5, tenth: 91.0, twelfth: 89.0, exp: 1.0, skills: ["React", "Node.js", "PostgreSQL"] },
    { userId: userIds[24], collegeId: null, deptId: null, name: "Neha Kapoor", roll: "2024ECE0071", dept: "ECE", course: "B.Tech (2026)", adm: 2022, pass: 2026, sem: "7th Semester", email: "neha.kapoor@example.com", mobile: "+91 98100 11111", cgpa: 8.3, tenth: 90.0, twelfth: 88.0, exp: 0.5, skills: ["Python", "SQL", "Communication"] },
  ];

  const studentIds: number[] = [];
  for (const s of studentsData) {
    const res = await pool.query(
      `INSERT INTO students (
        user_id, college_id, department_id, full_name, enrollment_no, department_code,
        course_name, admission_year, passing_year, semester, email, mobile, dob,
        cgpa, tenth_percent, twelfth_percent, experience_years, skills, cv_data
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'12 Apr 2004',$13,$14,$15,$16,$17,$18) RETURNING id`,
      [
        s.userId, s.collegeId, s.deptId, s.name, s.roll, s.dept,
        s.course, s.adm, s.pass, s.sem, s.email, s.mobile,
        s.cgpa, s.tenth, s.twelfth, s.exp, s.skills,
        JSON.stringify(makeDefaultCv(s.name, s.email, s.mobile, s.cgpa, s.skills)),
      ]
    );
    studentIds.push(res.rows[0].id);
  }

  // 6. Seed College Join Requests (with CV attached!)
  const jrRes = await pool.query(
    `INSERT INTO college_join_requests (
      student_id, college_id, entered_college_query, student_name, enrollment_no,
      department_code, course_name, admission_year, semester, cv_attached, cv_snapshot, cv_file_name, status, created_at
    ) VALUES
    ($1, $3, 'ABCIT001', 'Kunal Deshmukh', '2024IT0062', 'IT', 'B.Tech (2026)', 2022, '7th Semester', true, $4, 'Kunal_Deshmukh_CV.pdf', 'Pending', '2026-12-10T10:00:00Z'),
    ($2, $3, 'ABC Institute of Technology', 'Neha Kapoor', '2024ECE0071', 'ECE', 'B.Tech (2026)', 2022, '7th Semester', true, $5, 'Neha_Kapoor_Resume.pdf', 'Pending', '2026-12-09T10:00:00Z')
    RETURNING id`,
    [
      studentIds[11],
      studentIds[12],
      collegeIds[0],
      JSON.stringify(makeDefaultCv("Kunal Deshmukh", "kunal.deshmukh@example.com", "+91 98100 11110", 8.5, ["React", "Node.js", "PostgreSQL"])),
      JSON.stringify(makeDefaultCv("Neha Kapoor", "neha.kapoor@example.com", "+91 98100 11111", 8.3, ["Python", "SQL", "Communication"])),
    ]
  );

  // 7. Seed Placement Requests (Company -> College)
  // companyIds: 0=ABC Tech, 1=TechNova, 2=BrightPath, 3=DataCore, 4=InnoTech, 5=CloudEdge, 6=XYZ, 7=LMN
  // collegeIds: 0=ABCIT, 1=RGPV, 2=SIT, 3=BEC
  const prInsert = await pool.query(
    `INSERT INTO placement_requests (
      company_id, college_id, job_title, job_type, num_openings, hiring_mode,
      job_description, package_ctc, package_numeric_lpa, employment_type,
      eligible_branches, min_qualifications, passing_years, min_cgpa, required_skills,
      application_start_date, application_end_date, tentative_hiring_dates, selection_rounds, status, request_date
    ) VALUES
    ($1, $7, 'Graduate Engineer Trainee, SDE Intern', 'Full-Time & Internship', 25, 'On-Campus & Online',
      'Build scalable cloud applications and enterprise APIs with modern TypeScript and Java stacks.',
      '₹4.5 – 6 LPA', 5.5, 'Full-Time', '{"CSE","IT","ECE"}', 'B.Tech, B.E., MCA', '{2026}', 7.0,
      '{"Java","Spring Boot","SQL","React"}', '2026-12-10', '2026-12-30', '15 Dec – 22 Dec 2026',
      '{"Aptitude Test","Technical Interview","HR"}', 'Pending', '2026-12-10'),
    ($2, $7, 'Business Analyst Intern', 'Internship', 15, 'Online',
      'Analyze business KPIs, create Power BI dashboards, and support product strategy teams.',
      '₹18,000/month', 4.2, 'Internship', '{"CSE","IT","ECE","Finance"}', 'Any Graduate', '{2026}', 6.5,
      '{"SQL","Excel","Power BI","Financial Modelling"}', '2026-12-09', '2026-12-29', '13 Dec – 20 Dec 2026',
      '{"Aptitude + Coding Test","Case Study","HR"}', 'Pending', '2026-12-09'),
    ($3, $7, 'Software Intern', 'Internship', 12, 'Hybrid',
      'Work with our distributed data engineering team on high-throughput analytics pipelines.',
      '₹5 – 7 LPA', 6.5, 'Internship + PPO', '{"CSE","IT"}', 'B.Tech, M.Tech', '{2026}', 7.5,
      '{"Python","SQL","AWS"}', '2026-12-01', '2026-12-28', '14 Dec – 18 Dec 2026',
      '{"Coding Test","Technical","HR Interview"}', 'Accepted', '2026-12-08'),
    ($4, $7, 'SDE Trainee', 'Full-Time', 18, 'On-Campus',
      'Join our core product engineering group building next-gen SaaS products.',
      '₹6 – 8 LPA', 7.2, 'Permanent', '{"CSE","IT","ECE"}', 'B.Tech, B.E.', '{2026}', 7.0,
      '{"JavaScript","React","Node.js","PostgreSQL"}', '2026-12-01', '2026-12-30', '15 Dec – 21 Dec 2026',
      '{"Online Test","Technical Interview","HR"}', 'Accepted', '2026-12-06'),
    ($5, $7, 'QA Intern', 'Internship', 10, 'Online',
      'Automated QA testing and API reliability engineering.',
      '₹4 – 5 LPA', 4.5, 'Internship', '{"CSE","IT"}', 'B.Tech', '{2026}', 6.0,
      '{"Selenium","Java","Testing"}', '2026-12-01', '2026-12-15', '18 Dec 2026',
      '{"Aptitude Test","Technical"}', 'Rejected', '2026-12-04'),
    ($6, $7, 'Software Engineer', 'Full-Time', 20, 'On-Campus & Online',
      'Full-stack software engineering role working on enterprise platforms using TypeScript, Java, and PostgreSQL.',
      '₹8.5 LPA', 8.5, 'Permanent', '{"CSE","IT","ECE"}', 'B.Tech, B.E., MCA', '{2026}', 7.0,
      '{"Java","Spring Boot","SQL","React"}', '2026-12-01', '2026-12-31', '15 Dec – 24 Dec 2026',
      '{"Online Test","Technical","HR"}', 'Accepted', '2026-12-05'),
    ($6, $8, 'Software Engineer', 'Full-Time', 15, 'Online',
      'Full-stack software engineering role for RGPV College of Engineering batch 2026.',
      '₹8.5 LPA', 8.5, 'Permanent', '{"CSE","IT","ECE"}', 'B.Tech, M.Tech', '{2026}', 7.0,
      '{"Java","Spring Boot","SQL"}', '2026-12-01', '2026-12-31', '16 Dec – 24 Dec 2026',
      '{"Online Test","Technical","HR"}', 'Accepted', '2026-12-05'),
    ($6, $9, 'Graduate Trainee', 'Full-Time', 10, 'On-Campus',
      'Graduate Trainee engineering program with structured mentorship.',
      '₹5.2 LPA', 5.2, 'Permanent', '{"CSE","IT","ME"}', 'B.Tech, MCA', '{2026}', 6.5,
      '{"Java","SQL","Communication"}', '2026-12-07', '2026-12-31', '20 Dec – 28 Dec 2026',
      '{"Online Test","HR"}', 'Pending', '2026-12-07'),
    ($6, $10, 'Software Engineer', 'Full-Time', 12, 'Online',
      'Backend and cloud platform engineering role.',
      '₹8.0 LPA', 8.0, 'Permanent', '{"CSE","IT"}', 'B.Tech', '{2026}', 7.5,
      '{"Java","PostgreSQL"}', '2026-12-02', '2026-12-18', '19 Dec 2026',
      '{"Online Test","Technical"}', 'Rejected', '2026-12-02')
    RETURNING id`,
    [
      companyIds[1], // $1 TechNova
      companyIds[2], // $2 BrightPath
      companyIds[3], // $3 DataCore
      companyIds[4], // $4 InnoTech
      companyIds[5], // $5 CloudEdge
      companyIds[0], // $6 ABC Technologies
      collegeIds[0], // $7 ABCIT
      collegeIds[1], // $8 RGPV
      collegeIds[2], // $9 SIT
      collegeIds[3], // $10 BEC
    ]
  );
  const prIds = prInsert.rows.map((r) => r.id);

  // 8. Seed Applications
  // prIds: 0=TechNova->ABCIT(Pending, still demo pipeline), 1=BrightPath->ABCIT, 2=DataCore->ABCIT, 3=InnoTech->ABCIT, 5=ABCTech->ABCIT, 6=ABCTech->RGPV, 7=ABCTech->SIT
  // studentIds: 0=Aarav, 2=Aditi, 3=Rohan, 4=Priya, 5=Vivek, 6=Sneha Patil, 7=Riya Mehta, 8=Kunal Verma, 9=Sneha Kapoor, 10=Aditya Nair
  await pool.query(
    `INSERT INTO applications (placement_request_id, student_id, company_id, college_id, role_applied, status, offer_package, applied_on)
     VALUES
     ($1, $11, $6, $9, 'Software Engineer', 'Shortlisted', '₹8.5 LPA', '2026-12-12'),
     ($1, $12, $6, $9, 'Software Engineer', 'Interview Scheduled', '₹8.5 LPA', '2026-12-12'),
     ($2, $13, $6, $10, 'Software Engineer', 'Shortlisted', '₹8.5 LPA', '2026-12-11'),
     ($1, $14, $6, $9, 'Software Engineer', 'Hired', '₹12.0 LPA', '2026-12-11'),
     ($3, $15, $6, $10, 'Graduate Trainee', 'Rejected', NULL, '2026-12-10'),
     ($1, $16, $6, $9, 'Software Engineer', 'Interview Scheduled', '₹8.5 LPA', '2026-12-10'),
     ($2, $17, $6, $9, 'Graduate Trainee', 'Shortlisted', '₹5.2 LPA', '2026-12-10'),
     ($1, $18, $6, $9, 'Software Engineer', 'Hired', '₹10.5 LPA', '2026-12-09'),
     ($4, $11, $7, $9, 'Software Intern', 'Shortlisted', '₹6.5 LPA', '2026-12-12'),
     ($5, $16, $8, $9, 'SDE Trainee', 'Hired', '₹7.2 LPA', '2026-12-11'),
     ($4, $19, $7, $9, 'Software Intern', 'Applied', '₹6.5 LPA', '2026-12-13'),
     ($5, $18, $8, $9, 'SDE Trainee', 'Applied', '₹7.2 LPA', '2026-12-13')`,
    [
      prIds[5], // $1 ABCTech -> ABCIT
      prIds[6], // $2 ABCTech -> RGPV
      prIds[7], // $3 ABCTech -> SIT
      prIds[2], // $4 DataCore -> ABCIT
      prIds[3], // $5 InnoTech -> ABCIT
      companyIds[0], // $6 ABCTech
      companyIds[3], // $7 DataCore
      companyIds[4], // $8 InnoTech
      collegeIds[0], // $9 ABCIT
      collegeIds[1], // $10 RGPV
      studentIds[0], // $11 Aarav Sharma
      studentIds[7], // $12 Riya Mehta
      studentIds[8], // $13 Kunal Verma
      studentIds[9], // $14 Sneha Kapoor
      studentIds[10], // $15 Aditya Nair
      studentIds[2], // $16 Aditi Sharma
      studentIds[3], // $17 Rohan Verma
      studentIds[4], // $18 Priya Nair
      studentIds[6], // $19 Sneha Patil
    ]
  );

  // 9. Seed Meetings
  const meetingsInsert = await pool.query(
    `INSERT INTO meetings (
      title, description, organizer_role, organizer_college_id, organizer_company_id,
      organizer_name, meeting_type, meeting_date, start_time, end_time,
      target_colleges, target_departments, participant_count, audience_label,
      college_status, company_status, published_to_students, room_code
    ) VALUES
    ('Technical Hiring Briefing', 'Technical hiring process, assessment expectations, and engineering team Q&A.', 'company', NULL, $1,
      'ABC Technologies Pvt. Ltd.', 'Briefing', '2026-12-15', '11:00 AM', '12:00 PM',
      $5::jsonb, '{"CSE","IT","ECE"}', 156, 'CSE, IT, ECE',
      'Invitation', 'Upcoming', false, 'room-tech-briefing-01'),
    ('Pre-Placement Talk (PPT)', 'Company culture, career tracks, compensation, and campus recruitment workflow.', 'company', NULL, $2,
      'XYZ Solutions Pvt. Ltd.', 'PPT', '2026-12-16', '02:00 PM', '03:00 PM',
      $5::jsonb, '{"All Departments"}', 238, 'All Departments',
      'Scheduled', 'Upcoming', true, 'room-xyz-ppt-02'),
    ('Industry Interaction Session', 'Interactive panel with senior alumni and industry mentors on technical readiness.', 'college', $4, NULL,
      'ABC Institute of Technology', 'Discussion', '2026-12-17', '11:00 AM', '12:00 PM',
      $5::jsonb, '{"CSE","ME"}', 120, 'CSE, ME',
      'Scheduled', 'Upcoming', true, 'room-abcit-ind-03'),
    ('Final Interview Round', 'Final leadership and technical panel interviews for shortlisted candidates.', 'company', NULL, $1,
      'ABC Technologies Pvt. Ltd.', 'Interview', '2026-12-12', '10:00 AM', '05:00 PM',
      $6::jsonb, '{"CSE","IT"}', 42, 'Shortlisted (42)',
      'Completed', 'Completed', true, 'room-final-round-04'),
    ('Placement Process Overview', 'Complete walkthrough of placement rules, resume verification, and interview etiquette.', 'college', $4, NULL,
      'ABC Institute of Technology', 'PPT', '2026-12-10', '03:00 PM', '04:00 PM',
      $5::jsonb, '{"All Departments"}', 480, 'All Departments',
      'Published', 'Completed', true, 'room-abcit-overview-05'),
    ('Hiring & Selection Process', 'Overview of aptitude tests, coding evaluations, and technical panel format.', 'company', NULL, $2,
      'XYZ Solutions Pvt. Ltd.', 'Briefing', '2026-12-18', '02:00 PM', '03:00 PM',
      $5::jsonb, '{"All Departments"}', 190, 'All Departments',
      'Invitation', 'Upcoming', false, 'room-xyz-hiring-06'),
    ('Campus Engagement Session', 'Introduction to cloud engineering careers and summer internship tracks.', 'company', NULL, $3,
      'LMN Infotech Pvt. Ltd.', 'Discussion', '2026-12-20', '11:00 AM', '12:00 PM',
      $5::jsonb, '{"CSE","IT","ECE"}', 140, 'CSE, IT, ECE',
      'Invitation', 'Upcoming', false, 'room-lmn-engage-07'),
    ('Pre-Placement Talk (PPT)', 'ABC Technologies Pvt. Ltd. campus recruitment briefing and open Q&A.', 'company', NULL, $1,
      'ABC Technologies Pvt. Ltd.', 'PPT', '2026-12-15', '11:00 AM', '12:00 PM',
      $5::jsonb, '{"All Departments"}', 238, 'All Departments',
      'Scheduled', 'Upcoming', true, 'room-abctech-ppt-08'),
    ('Hiring Discussion with Colleges', 'Annual campus drive coordination sync with partner placement officers.', 'company', NULL, $1,
      'ABC Technologies Pvt. Ltd.', 'Discussion', '2026-12-10', '03:00 PM', '04:00 PM',
      $7::jsonb, '{"All Departments"}', 12, 'Placement Officers (12)',
      'Completed', 'Completed', false, 'room-abctech-sync-09')
    RETURNING id`,
    [
      companyIds[0],
      companyIds[6],
      companyIds[7],
      collegeIds[0],
      JSON.stringify([{ collegeId: collegeIds[0], collegeName: "ABC Institute of Technology" }]),
      JSON.stringify([
        { collegeId: collegeIds[0], collegeName: "ABC Institute of Technology" },
        { collegeId: collegeIds[1], collegeName: "RGPV College of Engineering" },
        { collegeId: collegeIds[2], collegeName: "Sagar Institute of Technology" },
      ]),
      JSON.stringify([{ collegeId: collegeIds[3], collegeName: "Bhopal Engineering College" }]),
    ]
  );

  const meetingIds = meetingsInsert.rows.map((r) => r.id);

  // Seed meeting attendance for Aarav Sharma so Attended / Missed / Upcoming show up cleanly
  await pool.query(
    `INSERT INTO meeting_attendance (meeting_id, user_id, student_id, status, joined_at)
     VALUES
     ($1, $4, $5, 'Attended', '2026-12-12T10:02:00Z'),
     ($2, $4, $5, 'Attended', '2026-12-10T15:01:00Z'),
     ($3, $4, $5, 'Invited', NULL)`,
    [meetingIds[3], meetingIds[4], meetingIds[1], userIds[12], studentIds[0]]
  );

  // 10. Seed Tests & Interview Schedule (both Company & College views, with published_to_students)
  await pool.query(
    `INSERT INTO interviews (
      company_id, college_id, placement_request_id, student_id, round_title, interview_type,
      role_title, scheduled_date, start_time, end_time, mode, location_or_venue, meeting_id,
      status, published_to_students, published_audience
    ) VALUES
    ($1, $6, $9, NULL, 'Aptitude Test', 'Aptitude', 'Graduate Engineer Trainee', '2026-12-12', '10:00 AM', '11:30 AM', 'Offline', 'Seminar Hall, Block A', NULL, 'Scheduled', false, 'All Eligible Students'),
    ($1, $6, $9, NULL, 'Technical Interview', 'Technical', 'Graduate Engineer Trainee', '2026-12-13', '02:00 PM', '04:00 PM', 'Offline', 'Conference Room 1', NULL, 'Scheduled', false, 'Shortlisted Students'),
    ($2, $6, $10, NULL, 'Aptitude + Coding Test', 'Coding', 'Business Analyst Intern', '2026-12-13', '11:00 AM', '12:30 PM', 'Online', 'Online (Built-in Meeting Room)', $18, 'Scheduled', true, 'All Eligible Students'),
    ($3, $6, $11, NULL, 'HR Interview', 'HR', 'Software Intern', '2026-12-14', '03:00 PM', '05:00 PM', 'Offline', 'Lab 3, CS Block', NULL, 'Scheduled', true, 'Shortlisted Students'),
    ($4, $6, $12, NULL, 'Technical Interview', 'Technical', 'SDE Trainee', '2026-12-15', '11:00 AM', '01:00 PM', 'Offline', 'Conference Room 2', NULL, 'Scheduled', false, 'Shortlisted Students'),
    ($5, $6, $13, $14, 'Technical Round 1', 'Technical', 'Software Engineer', '2026-12-15', '10:00 AM', '11:00 AM', 'Online', 'Built-in Meeting Room', $18, 'Scheduled', true, 'Shortlisted Candidate'),
    ($5, $6, $13, $15, 'Technical Round 1', 'Technical', 'Software Engineer', '2026-12-15', '11:30 AM', '12:30 PM', 'Online', 'Built-in Meeting Room', $18, 'Scheduled', true, 'Shortlisted Candidate'),
    ($5, $7, $13, $16, 'HR Discussion', 'HR', 'Graduate Trainee', '2026-12-16', '10:00 AM', '10:45 AM', 'Online', 'Built-in Meeting Room', $18, 'Scheduled', true, 'Shortlisted Candidate'),
    ($5, $8, $13, $17, 'Technical Round 1', 'Technical', 'Software Engineer', '2026-12-16', '02:00 PM', '03:00 PM', 'Offline', 'Seminar Hall, BEC', NULL, 'Scheduled', false, 'Shortlisted Candidate')`,
    [
      companyIds[1], companyIds[2], companyIds[3], companyIds[4], companyIds[0],
      collegeIds[0], collegeIds[1], collegeIds[3],
      prIds[0], prIds[1], prIds[2], prIds[3], prIds[5],
      studentIds[0], studentIds[7], studentIds[8], studentIds[9],
      meetingIds[7],
    ]
  );

  // 11. Seed Messenger Conversations & Messages (Including Placement Request Cards with Accept/Reject at bottom!)
  const createConv = async (title: string | null, isGroup: boolean, groupType: string, participantIds: number[], pinnedFirst = false) => {
    const cRes = await pool.query(
      `INSERT INTO conversations (title, is_group, group_type) VALUES ($1, $2, $3) RETURNING id`,
      [title, isGroup, groupType]
    );
    const cid = cRes.rows[0].id;
    for (let i = 0; i < participantIds.length; i++) {
      await pool.query(
        `INSERT INTO conversation_participants (conversation_id, user_id, is_pinned) VALUES ($1, $2, $3)`,
        [cid, participantIds[i], i === 0 && pinnedFirst]
      );
    }
    return cid;
  };

  // ABCIT <-> TechNova (with Pending Placement Request card!)
  const convTechNova = await createConv(null, false, "direct", [userIds[0], userIds[5]], true);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_placement_request_id, created_at)
     VALUES
     ($1, $3, 'placement_request', 'Sent a Placement Request for Graduate Engineer Trainee, SDE Intern (₹4.5 – 6 LPA)', $4, NOW() - INTERVAL '2 hours'),
     ($1, $3, 'attachment', 'Please find the interview schedule for the shortlisted students of our 2026 batch.', NULL, NOW() - INTERVAL '1 hour'),
     ($1, $2, 'text', 'Thank you for sharing the schedule. We will forward it to the shortlisted students and confirm their availability.', NULL, NOW() - INTERVAL '40 minutes')`,
    [convTechNova, userIds[0], userIds[5], prIds[0]]
  );
  await pool.query(
    `UPDATE messages SET attachment_name = 'Interview_Schedule.pdf', attachment_size = '456 KB', attachment_url = '/api/files/sample-schedule'
     WHERE conversation_id = $1 AND message_type = 'attachment'`,
    [convTechNova]
  );

  // ABCIT <-> BrightPath (with Pending Placement Request card!)
  const convBrightPath = await createConv(null, false, "direct", [userIds[0], userIds[6]], false);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_placement_request_id, created_at)
     VALUES
     ($1, $2, 'placement_request', 'Sent a Placement Request for Business Analyst Intern (₹18,000/month)', $3, NOW() - INTERVAL '1 day'),
     ($1, $2, 'text', 'Can you confirm the final list of interested students?', NULL, NOW() - INTERVAL '20 hours')`,
    [convBrightPath, userIds[6], prIds[1]]
  );

  // ABCIT <-> ABC Technologies Pvt. Ltd. (Company Messenger screenshot match!)
  const convAbcTech = await createConv(null, false, "direct", [userIds[0], userIds[4]], true);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_placement_request_id, created_at)
     VALUES
     ($1, $3, 'placement_request', 'Sent a Placement Request for Software Engineer (₹8.5 LPA)', $4, NOW() - INTERVAL '3 days'),
     ($1, $2, 'text', 'Hello Team, We have completed the shortlisting at our end. The selected students are ready for the next round of interviews. Please share the interview schedule and further details.', NULL, NOW() - INTERVAL '3 hours'),
     ($1, $3, 'text', 'Hello, Thank you for the confirmation. Please find attached the interview schedule, round details and meeting links.', NULL, NOW() - INTERVAL '2 hours'),
     ($1, $3, 'text', 'The interviews will be conducted online via the platform''s built-in meeting. Let us know if any changes are required.', NULL, NOW() - INTERVAL '110 minutes'),
     ($1, $2, 'text', 'Perfect! The schedule and details look good. We will inform the shortlisted students accordingly.', NULL, NOW() - INTERVAL '90 minutes')`,
    [convAbcTech, userIds[0], userIds[4], prIds[5]]
  );

  // ABCIT <-> DataCore
  const convDataCore = await createConv(null, false, "direct", [userIds[0], userIds[7]], false);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_placement_request_id, created_at)
     VALUES ($1, $2, 'text', 'The assessment link is shared for Software Intern applicants.', NULL, NOW() - INTERVAL '1 day')`,
    [convDataCore, userIds[7]]
  );

  // ABCIT All Companies Group
  const convGroup = await createConv("All Companies (Group)", true, "all_companies", [userIds[0], userIds[4], userIds[5], userIds[6], userIds[7]], false);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, created_at)
     VALUES ($1, $2, 'text', 'Placement drive guidelines updated for December 2026 campus interviews.', NOW() - INTERVAL '4 days')`,
    [convGroup, userIds[0]]
  );

  // ABCIT <-> Aarav Sharma (Student Messages screenshot match!)
  const convStudent = await createConv(null, false, "direct", [userIds[0], userIds[12]], true);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, created_at)
     VALUES
     ($1, $2, 'text', 'Hello Aarav, Do you have any queries regarding the upcoming placement drive?', NOW() - INTERVAL '3 hours'),
     ($1, $3, 'text', 'Yes, I wanted to know the eligibility criteria for the TechNova Solutions drive.', NOW() - INTERVAL '2 hours'),
     ($1, $2, 'text', 'The eligibility criteria are:\n• Minimum CGPA: 7.0\n• No active backlogs\n• B.E./B.Tech (All Branches)\nThe drive will be held on 12 Dec 2026.', NOW() - INTERVAL '90 minutes')`,
    [convStudent, userIds[0], userIds[12]]
  );

  // ABC Tech <-> Aarav Sharma
  const convCompStudent = await createConv(null, false, "direct", [userIds[4], userIds[12]], false);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, created_at)
     VALUES ($1, $2, 'text', 'Thank you for the interview schedule update!', NOW() - INTERVAL '1 day')`,
    [convCompStudent, userIds[12]]
  );

  // ABCIT <-> Kunal Deshmukh (Student Join Request visible in Messenger too!)
  const convJoinReq = await createConv(null, false, "direct", [userIds[0], userIds[23]], false);
  await pool.query(
    `INSERT INTO messages (conversation_id, sender_user_id, message_type, content, related_join_request_id, created_at)
     VALUES ($1, $2, 'college_join_request', 'Requested to join ABC Institute of Technology (Code: ABCIT001) with attached CV.', $3, NOW() - INTERVAL '5 hours')`,
    [convJoinReq, userIds[23], jrRes.rows[0].id]
  );

  // 12. Seed Feedback Forms, Assignments, Responses
  const questionsFinance = [
    {
      id: "q1",
      order: 1,
      text: "How would you rate your overall interview experience?",
      type: "multiple_choice",
      required: true,
      options: ["Excellent", "Good", "Average", "Poor"],
    },
    {
      id: "q2",
      order: 2,
      text: "Which areas were covered in the interview? (Select all that apply)",
      type: "checkboxes",
      required: true,
      options: ["Finance Concepts", "Aptitude", "Case Study", "HR / Behavioral", "Others"],
    },
    {
      id: "q3",
      order: 3,
      text: "Please rate the difficulty level of the interview questions.",
      type: "rating",
      required: true,
      options: [],
    },
    {
      id: "q4",
      order: 4,
      text: "Please share your key takeaways and any suggestions for improvement.",
      type: "long_answer",
      required: true,
      options: [],
    },
  ];

  const questionsTech = [
    {
      id: "q1",
      order: 1,
      text: "How was your overall interview experience?",
      type: "multiple_choice",
      required: true,
      options: ["Excellent", "Good", "Average", "Poor"],
    },
    {
      id: "q2",
      order: 2,
      text: "What type of questions were asked? (Select all that apply)",
      type: "checkboxes",
      required: true,
      options: ["Technical", "Aptitude", "HR", "Coding", "Others"],
    },
    {
      id: "q3",
      order: 3,
      text: "What was the level of difficulty of the questions?",
      type: "rating",
      required: true,
      options: [],
    },
    {
      id: "q4",
      order: 4,
      text: "Please share your interview experience, key questions, or any suggestions.",
      type: "long_answer",
      required: true,
      options: [],
    },
  ];

  const ffRes = await pool.query(
    `INSERT INTO feedback_forms (
      college_id, company_id, title, description, form_type, department_filter,
      target_company_name, questions, status, published_at, created_at
    ) VALUES
    ($1, $2, 'Finance Company Interview Feedback',
      'Collect feedback from students who attended the Finance Company interview. Your responses will help us improve the placement process and future company interactions.',
      'Interview Feedback', 'Finance', 'FinCorp Solutions', $4::jsonb, 'Published', '2026-12-12T10:00:00Z', '2026-12-12T09:00:00Z'),
    ($1, $3, 'TechNova Solutions Interview Feedback',
      'Share your honest feedback about the interview process, questions, and overall experience.',
      'Interview Feedback', 'CSE', 'TechNova Solutions', $5::jsonb, 'Published', '2026-12-12T11:00:00Z', '2026-12-12T10:30:00Z'),
    ($1, NULL, 'Training Feedback',
      'Collect students'' feedback on the placement training sessions.',
      'Training Feedback', 'All Departments', 'College Placement Cell', $5::jsonb, 'Published', '2026-12-05T10:00:00Z', '2026-12-05T09:00:00Z'),
    ($1, NULL, 'Placement Experience',
      'Overall feedback on the placement process and support from the college.',
      'General Feedback', 'All Departments', 'ABC Institute of Technology', $5::jsonb, 'Closed', '2026-11-28T10:00:00Z', '2026-11-28T09:00:00Z')
    RETURNING id`,
    [collegeIds[0], companyIds[2], companyIds[1], JSON.stringify(questionsFinance), JSON.stringify(questionsTech)]
  );
  const ffIds = ffRes.rows.map((r) => r.id);

  // Assign forms to students (including Aarav Sharma pending for TechNova + submitted for Training)
  const assignedStudents = [studentIds[0], studentIds[2], studentIds[3], studentIds[4], studentIds[6], studentIds[7]];
  for (const sid of assignedStudents) {
    await pool.query(
      `INSERT INTO feedback_assignments (form_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [ffIds[0], sid]
    );
    await pool.query(
      `INSERT INTO feedback_assignments (form_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [ffIds[1], sid]
    );
    await pool.query(
      `INSERT INTO feedback_assignments (form_id, student_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
      [ffIds[2], sid]
    );
  }

  // Seed responses for Finance Company Interview Feedback (for Analytics!) & Training Feedback (so Aarav has Pending & Submitted)
  const seedResponses = [
    { sid: studentIds[2], exp: "Excellent", diff: 4, areas: ["Finance Concepts", "Aptitude", "HR / Behavioral"] },
    { sid: studentIds[3], exp: "Good", diff: 3, areas: ["Finance Concepts", "Case Study", "HR / Behavioral"] },
    { sid: studentIds[4], exp: "Good", diff: 3, areas: ["Aptitude", "HR / Behavioral"] },
    { sid: studentIds[6], exp: "Average", diff: 2, areas: ["Finance Concepts", "Aptitude"] },
    { sid: studentIds[7], exp: "Excellent", diff: 5, areas: ["Finance Concepts", "Case Study", "HR / Behavioral"] },
  ];
  for (const r of seedResponses) {
    await pool.query(
      `INSERT INTO feedback_responses (form_id, student_id, answers, overall_experience, difficulty_rating)
       VALUES ($1, $2, $3::jsonb, $4, $5) ON CONFLICT DO NOTHING`,
      [
        ffIds[0],
        r.sid,
        JSON.stringify({
          q1: r.exp,
          q2: r.areas,
          q3: r.diff,
          q4: "Well-structured interview covering core concepts and practical scenarios.",
        }),
        r.exp,
        r.diff,
      ]
    );
  }

  await pool.query(
    `INSERT INTO feedback_responses (form_id, student_id, answers, overall_experience, difficulty_rating)
     VALUES ($1, $2, $3::jsonb, 'Excellent', 4) ON CONFLICT DO NOTHING`,
    [
      ffIds[2],
      studentIds[0],
      JSON.stringify({
        q1: "Excellent",
        q2: ["Technical", "Aptitude"],
        q3: 4,
        q4: "Mock coding tests and system design prep sessions were super helpful.",
      }),
    ]
  );

  // 13. Seed Notifications
  await pool.query(
    `INSERT INTO notifications (user_id, title, message, category, link_url) VALUES
    ($1, 'New Placement Request', 'TechNova Solutions sent a placement request for Graduate Engineer Trainee, SDE Intern.', 'request', '/college/companies'),
    ($1, 'New Meeting Invitation', 'ABC Technologies Pvt. Ltd. invited your college to Technical Hiring Briefing.', 'meeting', '/college/meetings'),
    ($1, 'Student Join Request', 'Kunal Deshmukh requested to join using College Code ABCIT001.', 'student', '/college/students'),
    ($2, 'Application Update', 'ABC Institute of Technology has shortlisted 18 students for Software Engineer.', 'application', '/company/applications'),
    ($3, 'Upcoming Meeting', 'Pre-Placement Talk (PPT) by XYZ Solutions Pvt. Ltd. starts on 16 Dec 2026.', 'meeting', '/student/meetings'),
    ($3, 'Feedback Pending', 'Please submit interview feedback for TechNova Solutions.', 'feedback', '/student/feedback')`,
    [userIds[0], userIds[4], userIds[12]]
  );

  console.log("Placement Hub PostgreSQL database seeded successfully.");
}

async function ensureBidirectionalFeedbackSeed() {
  const { rows: compFormCount } = await pool.query(
    "SELECT COUNT(*)::int AS cnt FROM feedback_forms WHERE target_audience IN ('companies', 'both')"
  );
  if (compFormCount[0].cnt === 0) {
    const colRes = await pool.query("SELECT id FROM colleges ORDER BY id ASC LIMIT 1");
    const compsRes = await pool.query("SELECT id FROM companies ORDER BY id ASC LIMIT 4");
    const collegeId = colRes.rows[0]?.id;
    const compIds = compsRes.rows.map((r) => r.id);
    if (collegeId && compIds.length > 0) {
      const companyQuestions = [
        {
          id: "q1",
          order: 1,
          text: "How would you rate the overall preparedness and quality of our students?",
          type: "multiple_choice",
          required: true,
          options: ["Excellent", "Good", "Average", "Poor"],
        },
        {
          id: "q2",
          order: 2,
          text: "Which competencies stood out during interviews? (Select all that apply)",
          type: "checkboxes",
          required: true,
          options: ["Technical", "Aptitude", "Problem Solving", "Communication", "Others"],
        },
        {
          id: "q3",
          order: 3,
          text: "Rate the coordination and hospitality of the College Placement Cell.",
          type: "rating",
          required: true,
          options: [],
        },
        {
          id: "q4",
          order: 4,
          text: "Please share key feedback for students and suggestions for future drives.",
          type: "long_answer",
          required: true,
          options: [],
        },
      ];
      const ff = await pool.query(
        `INSERT INTO feedback_forms (
          college_id, target_audience, title, description, form_type,
          department_filter, target_company_name, questions, status, published_at
        ) VALUES (
          $1, 'companies', 'Interview & Placement Feedback (Company)',
          'Share your feedback about the interview process, student performance, and overall experience with our college.',
          'Company Feedback', 'All Departments', 'Partner Hiring Companies', $2::jsonb, 'Published', NOW()
        ) RETURNING id`,
        [collegeId, JSON.stringify(companyQuestions)]
      );
      const formId = ff.rows[0].id;
      for (const cid of compIds) {
        await pool.query(
          `INSERT INTO feedback_assignments (form_id, company_id, assignee_type)
           VALUES ($1, $2, 'company') ON CONFLICT DO NOTHING`,
          [formId, cid]
        );
      }
      if (compIds[1]) {
        await pool.query(
          `INSERT INTO feedback_responses (form_id, company_id, responder_type, answers, overall_experience, difficulty_rating)
           VALUES ($1, $2, 'company', $3::jsonb, 'Excellent', 5) ON CONFLICT DO NOTHING`,
          [
            formId,
            compIds[1],
            JSON.stringify({
              q1: "Excellent",
              q2: ["Technical", "Problem Solving", "Communication"],
              q3: 5,
              q4: "Strong fundamentals in DSA and full-stack projects; smooth placement coordination.",
            }),
          ]
        );
      }
    }
  }

  const { rows: dfCount } = await pool.query("SELECT COUNT(*)::int AS cnt FROM direct_feedbacks");
  if (dfCount[0].cnt === 0) {
    const colRes = await pool.query("SELECT id FROM colleges ORDER BY id ASC LIMIT 1");
    const compRes = await pool.query("SELECT id FROM companies ORDER BY id ASC LIMIT 2");
    const stuRes = await pool.query("SELECT id FROM students WHERE college_id IS NOT NULL ORDER BY id ASC LIMIT 2");
    const collegeId = colRes.rows[0]?.id;
    const compId1 = compRes.rows[0]?.id;
    const stuId1 = stuRes.rows[0]?.id;
    if (collegeId && compId1 && stuId1) {
      await pool.query(
        `INSERT INTO direct_feedbacks (
          sender_role, sender_company_id, target_scope, target_college_id, target_student_id,
          category, rating, overall_experience, comments, areas
        ) VALUES
        ('company', $1, 'both', $2, $3, 'Interview & Candidate Feedback', 5, 'Excellent',
         'Great problem-solving approach and clean system design explanation during the technical round. Keep practicing SQL indexing.',
         '{"Technical","Communication","System Design"}'),
        ('company', $1, 'college', $2, NULL, 'Campus Drive Feedback', 5, 'Excellent',
         'ABC Institute of Technology coordinated the 2026 batch interviews seamlessly with well-prepared candidates.',
         '{"Coordination","Student Readiness"}')`,
        [compId1, collegeId, stuId1]
      );
    }
  }
}

export async function ensureDbReady() {
  await runSchema();
  await seedIfEmpty();
  await ensureBidirectionalFeedbackSeed();
}

if (require.main === module) {
  ensureDbReady()
    .then(() => {
      console.log("Database schema & seed verified.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("Database initialization failed:", err);
      process.exit(1);
    });
}
