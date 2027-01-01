-- Placement Hub PostgreSQL Schema

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role VARCHAR(20) NOT NULL CHECK (role IN ('college', 'company', 'student')),
  email VARCHAR(255) UNIQUE NOT NULL,
  mobile VARCHAR(40),
  password_hash TEXT NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  avatar_url TEXT,
  otp_code VARCHAR(10),
  otp_expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS colleges (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  college_name VARCHAR(255) NOT NULL,
  college_code VARCHAR(50) UNIQUE NOT NULL,
  college_type VARCHAR(80) NOT NULL DEFAULT '',
  established_year INTEGER,
  affiliated_university VARCHAR(255) DEFAULT '',
  accreditation VARCHAR(100) DEFAULT '',
  website VARCHAR(255),
  official_email VARCHAR(255) NOT NULL,
  contact_number VARCHAR(40),
  country VARCHAR(100) DEFAULT '',
  state VARCHAR(100) DEFAULT '',
  city VARCHAR(100) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  full_address TEXT,
  maps_url TEXT,
  officer_name VARCHAR(255),
  officer_designation VARCHAR(255) DEFAULT '',
  officer_email VARCHAR(255),
  officer_mobile VARCHAR(40),
  officer_alternate_number VARCHAR(40),
  banner_image_url TEXT,
  programs_summary VARCHAR(255) DEFAULT '',
  batch_size INTEGER DEFAULT 0,
  verified BOOLEAN NOT NULL DEFAULT TRUE,
  required_student_fields JSONB NOT NULL DEFAULT '[
    {"id":"f1","fieldName":"Student Name","fieldType":"Text","required":true},
    {"id":"f2","fieldName":"Department","fieldType":"Dropdown","required":true},
    {"id":"f3","fieldName":"Roll Number","fieldType":"Text","required":true},
    {"id":"f4","fieldName":"Course","fieldType":"Dropdown","required":true},
    {"id":"f5","fieldName":"Admission Year","fieldType":"Year","required":true}
  ]'::jsonb,
  institutional_cv_sections JSONB NOT NULL DEFAULT '[
    {"id":"s1","key":"personal","title":"Personal Information","enabled":true},
    {"id":"s2","key":"education","title":"Education","enabled":true},
    {"id":"s3","key":"skills","title":"Skills","enabled":true},
    {"id":"s4","key":"projects","title":"Projects","enabled":true},
    {"id":"s5","key":"certifications","title":"Certifications","enabled":true},
    {"id":"s6","key":"internship","title":"Work Experience","enabled":true},
    {"id":"s7","key":"achievements","title":"Achievements","enabled":true},
    {"id":"s8","key":"extracurricular","title":"Extracurricular Activities","enabled":false},
    {"id":"s9","key":"references","title":"References","enabled":false}
  ]'::jsonb,
  institutional_cv_template JSONB,
  meeting_settings JSONB NOT NULL DEFAULT '{"allowRecording":true,"autoPublishNotifications":true,"defaultDurationMinutes":60,"requireApprovalToPublish":true}'::jsonb,
  notification_settings JSONB NOT NULL DEFAULT '{"emailAlerts":true,"messengerAlerts":true,"meetingReminders":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE colleges ADD COLUMN IF NOT EXISTS institutional_cv_template JSONB;

CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(30) NOT NULL,
  degree_program VARCHAR(100) DEFAULT '',
  sub_admin_name VARCHAR(255),
  sub_admin_email VARCHAR(255),
  sub_admin_phone VARCHAR(40),
  sub_admin_role VARCHAR(100) DEFAULT '',
  total_students INTEGER DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  company_name VARCHAR(255) NOT NULL,
  short_code VARCHAR(10) DEFAULT '',
  business_type VARCHAR(100) DEFAULT '',
  industry VARCHAR(150) DEFAULT '',
  website VARCHAR(255),
  official_email VARCHAR(255) NOT NULL,
  contact_number VARCHAR(40),
  office_address TEXT,
  city VARCHAR(100) DEFAULT '',
  state VARCHAR(100) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  rep_name VARCHAR(255),
  rep_designation VARCHAR(150) DEFAULT '',
  rep_mobile VARCHAR(40),
  rep_email VARCHAR(255),
  logo_url TEXT,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  registered_date DATE DEFAULT CURRENT_DATE,
  meeting_settings JSONB NOT NULL DEFAULT '{"defaultMode":"Online","autoReminder":true,"allowStudentQuestions":true}'::jsonb,
  interview_settings JSONB NOT NULL DEFAULT '{"defaultDuration":45,"bufferMinutes":15,"autoSendLinks":true}'::jsonb,
  notification_settings JSONB NOT NULL DEFAULT '{"emailAlerts":true,"applicationAlerts":true,"meetingReminders":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE companies ADD COLUMN IF NOT EXISTS logo_url TEXT;

CREATE TABLE IF NOT EXISTS students (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  college_id INTEGER REFERENCES colleges(id) ON DELETE SET NULL,
  department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
  full_name VARCHAR(255) NOT NULL,
  enrollment_no VARCHAR(100),
  department_code VARCHAR(50) DEFAULT '',
  course_name VARCHAR(100) DEFAULT '',
  admission_year INTEGER,
  passing_year INTEGER,
  semester VARCHAR(40) DEFAULT '',
  email VARCHAR(255) NOT NULL,
  mobile VARCHAR(40),
  dob VARCHAR(40),
  gender VARCHAR(30) DEFAULT '',
  address TEXT,
  city VARCHAR(100) DEFAULT '',
  state VARCHAR(100) DEFAULT '',
  pincode VARCHAR(20) DEFAULT '',
  cgpa NUMERIC(4,2) DEFAULT 0,
  tenth_percent NUMERIC(5,2) DEFAULT 0,
  twelfth_percent NUMERIC(5,2) DEFAULT 0,
  experience_years NUMERIC(4,1) DEFAULT 0,
  skills TEXT[] DEFAULT '{}',
  package_expectation VARCHAR(60) DEFAULT '',
  job_preference VARCHAR(120) DEFAULT '',
  location_preference VARCHAR(120) DEFAULT '',
  availability VARCHAR(60) DEFAULT '',
  cv_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  cv_completion INTEGER DEFAULT 0,
  custom_details JSONB NOT NULL DEFAULT '{}'::jsonb,
  notification_settings JSONB NOT NULL DEFAULT '{"jobAlerts":true,"meetingReminders":true,"messengerAlerts":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS college_join_requests (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  entered_college_query VARCHAR(255) NOT NULL,
  student_name VARCHAR(255) NOT NULL,
  enrollment_no VARCHAR(100) NOT NULL,
  department_code VARCHAR(100) NOT NULL,
  course_name VARCHAR(100) DEFAULT 'B.Tech',
  admission_year INTEGER NOT NULL,
  semester VARCHAR(50) NOT NULL,
  custom_details JSONB DEFAULT '{}'::jsonb,
  cv_attached BOOLEAN NOT NULL DEFAULT FALSE,
  cv_snapshot JSONB DEFAULT '{}'::jsonb,
  cv_file_url TEXT,
  cv_file_name VARCHAR(255),
  status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Accepted', 'Rejected')),
  rejection_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS placement_requests (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  job_title VARCHAR(255) NOT NULL,
  job_type VARCHAR(80) NOT NULL DEFAULT 'Full-Time',
  num_openings INTEGER NOT NULL DEFAULT 10,
  hiring_mode VARCHAR(80) NOT NULL DEFAULT 'On-Campus & Online',
  job_description TEXT,
  package_ctc VARCHAR(100) NOT NULL,
  package_numeric_lpa NUMERIC(5,2) DEFAULT 6.0,
  employment_type VARCHAR(80) DEFAULT '',
  eligible_branches TEXT[] DEFAULT '{}',
  min_qualifications VARCHAR(255) DEFAULT '',
  passing_years INTEGER[] DEFAULT '{}',
  min_cgpa NUMERIC(4,2) DEFAULT 0,
  required_skills TEXT[] DEFAULT '{}',
  application_start_date DATE,
  application_end_date DATE,
  tentative_hiring_dates VARCHAR(150),
  selection_rounds TEXT[] DEFAULT '{}',
  status VARCHAR(30) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Draft', 'Pending', 'Accepted', 'Rejected')),
  rejection_reason TEXT,
  published_to_students BOOLEAN NOT NULL DEFAULT FALSE,
  published_audience VARCHAR(150) DEFAULT 'All Eligible Students',
  published_at TIMESTAMPTZ,
  request_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_to_students BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_audience VARCHAR(150) DEFAULT 'All Eligible Students';
ALTER TABLE placement_requests ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS applications (
  id SERIAL PRIMARY KEY,
  placement_request_id INTEGER NOT NULL REFERENCES placement_requests(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  role_applied VARCHAR(255) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Applied' CHECK (status IN ('Applied', 'Shortlisted', 'Interview Scheduled', 'Hired', 'Rejected')),
  offer_package VARCHAR(100),
  applied_on DATE NOT NULL DEFAULT CURRENT_DATE,
  notes TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (placement_request_id, student_id)
);

CREATE TABLE IF NOT EXISTS meetings (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  organizer_role VARCHAR(20) NOT NULL CHECK (organizer_role IN ('college', 'company')),
  organizer_college_id INTEGER REFERENCES colleges(id) ON DELETE SET NULL,
  organizer_company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  organizer_name VARCHAR(255) NOT NULL,
  meeting_type VARCHAR(60) NOT NULL DEFAULT 'PPT',
  meeting_date DATE NOT NULL,
  start_time VARCHAR(30) NOT NULL,
  end_time VARCHAR(30) NOT NULL,
  target_colleges JSONB DEFAULT '[]'::jsonb,
  target_departments TEXT[] DEFAULT '{"All Departments"}',
  participant_count INTEGER DEFAULT 0,
  audience_label VARCHAR(150) DEFAULT 'All Departments',
  college_status VARCHAR(40) NOT NULL DEFAULT 'Scheduled' CHECK (college_status IN ('Invitation', 'Scheduled', 'Published', 'Completed', 'Cancelled')),
  company_status VARCHAR(40) NOT NULL DEFAULT 'Upcoming' CHECK (company_status IN ('Upcoming', 'Completed', 'Cancelled')),
  published_to_students BOOLEAN NOT NULL DEFAULT FALSE,
  room_code VARCHAR(80) UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS meeting_attendance (
  id SERIAL PRIMARY KEY,
  meeting_id INTEGER NOT NULL REFERENCES meetings(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Invited' CHECK (status IN ('Invited', 'Attended', 'Missed')),
  hand_raised BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ,
  UNIQUE (meeting_id, user_id)
);

ALTER TABLE meeting_attendance ADD COLUMN IF NOT EXISTS hand_raised BOOLEAN NOT NULL DEFAULT FALSE;

CREATE TABLE IF NOT EXISTS interviews (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  college_id INTEGER NOT NULL REFERENCES colleges(id) ON DELETE CASCADE,
  placement_request_id INTEGER REFERENCES placement_requests(id) ON DELETE SET NULL,
  student_id INTEGER REFERENCES students(id) ON DELETE SET NULL,
  application_id INTEGER REFERENCES applications(id) ON DELETE SET NULL,
  round_title VARCHAR(255) NOT NULL,
  interview_type VARCHAR(80) NOT NULL DEFAULT 'Technical',
  role_title VARCHAR(255),
  scheduled_date DATE NOT NULL,
  start_time VARCHAR(30) NOT NULL,
  end_time VARCHAR(30),
  mode VARCHAR(30) NOT NULL DEFAULT 'Online' CHECK (mode IN ('Online', 'Offline')),
  location_or_venue VARCHAR(255),
  meeting_id INTEGER REFERENCES meetings(id) ON DELETE SET NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Cancelled')),
  published_to_students BOOLEAN NOT NULL DEFAULT FALSE,
  published_audience VARCHAR(100) DEFAULT 'All Eligible Students',
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversations (
  id SERIAL PRIMARY KEY,
  title VARCHAR(255),
  is_group BOOLEAN NOT NULL DEFAULT FALSE,
  group_type VARCHAR(50) DEFAULT 'direct',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS conversation_participants (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  is_muted BOOLEAN NOT NULL DEFAULT FALSE,
  is_blocked BOOLEAN NOT NULL DEFAULT FALSE,
  last_read_at TIMESTAMPTZ,
  cleared_at TIMESTAMPTZ,
  UNIQUE (conversation_id, user_id)
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message_type VARCHAR(40) NOT NULL DEFAULT 'text' CHECK (message_type IN ('text', 'attachment', 'placement_request', 'college_join_request', 'meeting_invite', 'call')),
  content TEXT NOT NULL,
  attachment_name VARCHAR(255),
  attachment_size VARCHAR(60),
  attachment_url TEXT,
  related_placement_request_id INTEGER REFERENCES placement_requests(id) ON DELETE SET NULL,
  related_join_request_id INTEGER REFERENCES college_join_requests(id) ON DELETE SET NULL,
  related_call_id INTEGER,
  is_starred BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback_forms (
  id SERIAL PRIMARY KEY,
  college_id INTEGER REFERENCES colleges(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  created_by_role VARCHAR(20) NOT NULL DEFAULT 'college' CHECK (created_by_role IN ('college', 'company')),
  creator_company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  target_audience VARCHAR(30) NOT NULL DEFAULT 'students' CHECK (target_audience IN ('students', 'companies', 'both')),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  form_type VARCHAR(80) NOT NULL DEFAULT 'Interview Feedback',
  department_filter VARCHAR(100) DEFAULT 'All Departments',
  target_company_name VARCHAR(255),
  questions JSONB NOT NULL DEFAULT '[]'::jsonb,
  deadline DATE,
  one_response_per_student BOOLEAN NOT NULL DEFAULT TRUE,
  show_response_summary BOOLEAN NOT NULL DEFAULT FALSE,
  send_notification BOOLEAN NOT NULL DEFAULT TRUE,
  status VARCHAR(30) NOT NULL DEFAULT 'Draft' CHECK (status IN ('Draft', 'Published', 'Closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at TIMESTAMPTZ
);

ALTER TABLE feedback_forms ADD COLUMN IF NOT EXISTS created_by_role VARCHAR(20) NOT NULL DEFAULT 'college';
ALTER TABLE feedback_forms ADD COLUMN IF NOT EXISTS creator_company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL;
ALTER TABLE feedback_forms ADD COLUMN IF NOT EXISTS target_audience VARCHAR(30) NOT NULL DEFAULT 'students';

CREATE TABLE IF NOT EXISTS feedback_assignments (
  id SERIAL PRIMARY KEY,
  form_id INTEGER NOT NULL REFERENCES feedback_forms(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
  assignee_type VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (assignee_type IN ('student', 'company')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE feedback_assignments ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE feedback_assignments ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE feedback_assignments ADD COLUMN IF NOT EXISTS assignee_type VARCHAR(20) NOT NULL DEFAULT 'student';
ALTER TABLE feedback_assignments DROP CONSTRAINT IF EXISTS feedback_assignments_form_id_student_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_assign_student ON feedback_assignments(form_id, student_id) WHERE student_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_assign_company ON feedback_assignments(form_id, company_id) WHERE company_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS feedback_responses (
  id SERIAL PRIMARY KEY,
  form_id INTEGER NOT NULL REFERENCES feedback_forms(id) ON DELETE CASCADE,
  student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
  responder_type VARCHAR(20) NOT NULL DEFAULT 'student' CHECK (responder_type IN ('student', 'company')),
  answers JSONB NOT NULL DEFAULT '{}'::jsonb,
  overall_experience VARCHAR(50),
  difficulty_rating INTEGER,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE feedback_responses ALTER COLUMN student_id DROP NOT NULL;
ALTER TABLE feedback_responses ADD COLUMN IF NOT EXISTS company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE;
ALTER TABLE feedback_responses ADD COLUMN IF NOT EXISTS responder_type VARCHAR(20) NOT NULL DEFAULT 'student';
ALTER TABLE feedback_responses DROP CONSTRAINT IF EXISTS feedback_responses_form_id_student_id_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_resp_student ON feedback_responses(form_id, student_id) WHERE student_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_feedback_resp_company ON feedback_responses(form_id, company_id) WHERE company_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS direct_feedbacks (
  id SERIAL PRIMARY KEY,
  sender_role VARCHAR(20) NOT NULL CHECK (sender_role IN ('company', 'college')),
  sender_company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
  sender_college_id INTEGER REFERENCES colleges(id) ON DELETE CASCADE,
  target_scope VARCHAR(20) NOT NULL CHECK (target_scope IN ('college', 'student', 'both', 'company')),
  target_college_id INTEGER REFERENCES colleges(id) ON DELETE CASCADE,
  target_student_id INTEGER REFERENCES students(id) ON DELETE CASCADE,
  target_company_id INTEGER REFERENCES companies(id) ON DELETE CASCADE,
  category VARCHAR(80) NOT NULL DEFAULT 'Interview & Performance Feedback',
  rating INTEGER NOT NULL DEFAULT 5,
  overall_experience VARCHAR(50) NOT NULL DEFAULT 'Excellent',
  comments TEXT NOT NULL,
  areas TEXT[] DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shortlists (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  status VARCHAR(40) NOT NULL DEFAULT 'Shortlisted',
  next_round_name VARCHAR(150),
  round_mode VARCHAR(40),
  scheduled_date VARCHAR(40),
  scheduled_time VARCHAR(40),
  duration VARCHAR(40),
  venue_location TEXT,
  instructions TEXT,
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (company_id, student_id)
);

ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS status VARCHAR(40) NOT NULL DEFAULT 'Shortlisted';
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS next_round_name VARCHAR(150);
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS round_mode VARCHAR(40);
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS scheduled_date VARCHAR(40);
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS scheduled_time VARCHAR(40);
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS duration VARCHAR(40);
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS venue_location TEXT;
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS instructions TEXT;
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ;
ALTER TABLE shortlists ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS saved_filters (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  filter_name VARCHAR(150) NOT NULL,
  filter_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  category VARCHAR(50) NOT NULL DEFAULT 'general',
  link_url VARCHAR(255),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS call_sessions (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  caller_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  call_type VARCHAR(20) NOT NULL CHECK (call_type IN ('video', 'voice')),
  status VARCHAR(20) NOT NULL DEFAULT 'ringing' CHECK (status IN ('ringing', 'active', 'ended', 'declined')),
  offer_sdp JSONB,
  answer_sdp JSONB,
  caller_candidates JSONB NOT NULL DEFAULT '[]'::jsonb,
  callee_candidates JSONB NOT NULL DEFAULT '[]'::jsonb,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  answered_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ
);

ALTER TABLE messages ADD COLUMN IF NOT EXISTS related_call_id INTEGER REFERENCES call_sessions(id) ON DELETE SET NULL;
ALTER TABLE messages DROP CONSTRAINT IF EXISTS messages_message_type_check;
ALTER TABLE messages ADD CONSTRAINT messages_message_type_check CHECK (message_type IN ('text', 'attachment', 'placement_request', 'college_join_request', 'meeting_invite', 'call'));

CREATE TABLE IF NOT EXISTS interview_drives (
  id SERIAL PRIMARY KEY,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  placement_request_id INTEGER REFERENCES placement_requests(id) ON DELETE SET NULL,
  title VARCHAR(255) NOT NULL,
  role_title VARCHAR(255) NOT NULL,
  batch_year VARCHAR(60) NOT NULL DEFAULT '2026 Batch',
  description TEXT DEFAULT '',
  location VARCHAR(255) DEFAULT '',
  package_ctc VARCHAR(100) DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_rounds (
  id SERIAL PRIMARY KEY,
  drive_id INTEGER NOT NULL REFERENCES interview_drives(id) ON DELETE CASCADE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  round_order INTEGER NOT NULL DEFAULT 1,
  title VARCHAR(255) NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Upcoming' CHECK (status IN ('Completed', 'In Progress', 'Upcoming', 'Pending')),
  mode VARCHAR(40) NOT NULL DEFAULT 'Online',
  scheduled_date VARCHAR(40),
  scheduled_time VARCHAR(40),
  duration VARCHAR(40) DEFAULT '60 Minutes',
  venue_location TEXT,
  meeting_id INTEGER REFERENCES meetings(id) ON DELETE SET NULL,
  notes TEXT DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT FALSE,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS interview_round_candidates (
  id SERIAL PRIMARY KEY,
  round_id INTEGER NOT NULL REFERENCES interview_rounds(id) ON DELETE CASCADE,
  drive_id INTEGER NOT NULL REFERENCES interview_drives(id) ON DELETE CASCADE,
  company_id INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  marks VARCHAR(40),
  status VARCHAR(40) NOT NULL DEFAULT 'In Review' CHECK (status IN ('In Review', 'Shortlisted', 'Selected', 'Rejected', 'On Hold')),
  remarks TEXT,
  is_draft BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (round_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_students_college ON students(college_id);
CREATE INDEX IF NOT EXISTS idx_applications_company ON applications(company_id);
CREATE INDEX IF NOT EXISTS idx_applications_college ON applications(college_id);
CREATE INDEX IF NOT EXISTS idx_applications_student ON applications(student_id);
CREATE INDEX IF NOT EXISTS idx_placement_requests_college ON placement_requests(college_id);
CREATE INDEX IF NOT EXISTS idx_placement_requests_company ON placement_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id);
CREATE INDEX IF NOT EXISTS idx_meetings_date ON meetings(meeting_date);
