# LMS Backend API

A comprehensive Learning Management System (LMS) backend built with Node.js, Express, TypeScript, and Prisma with PostgreSQL database.

## 🚀 Features

- **User Management** - Student, Teacher, and Admin roles with authentication
- **Course Management** - Create, update, delete courses with hierarchical content structure
- **Assessment System** - Create quizzes/tests with scoring and leaderboards
- **Hackathon Platform** - Organize hackathons with team management and submissions
- **Enrollment System** - Course enrollment with approval workflows
- **Profile Management** - Separate profiles for students and teachers
- **Team Management** - Create teams for hackathons with invite system
- **AI Integration** - Groq SDK for AI-powered assessment generation

## 🛠️ Tech Stack

- **Runtime**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL with Prisma ORM
- **Validation**: Express Validator
- **Security**: Helmet, CORS, bcryptjs for password hashing
- **AI**: Groq SDK for AI features
- **Payment**: Stripe integration
- **Deployment**: Vercel-ready configuration

## 📦 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup**
   Create a `.env` file with:
   ```env
   DATABASE_URL="postgresql://username:password@localhost:5432/lms_db"
   DIRECT_URL="postgresql://username:password@localhost:5432/lms_db"
   PORT=3001
   GROQ_API_KEY="your_groq_api_key"
   STRIPE_SECRET_KEY="your_stripe_secret_key"
   ```

4. **Database Setup**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the server**
   ```bash
   # Development
   npm run dev

   # Production
   npm run build
   npm start
   ```

## 🗄️ Database Schema

### Core Models

- **User** - Base user model with UUID primary key (Supabase Auth compatible)
- **Course** - Course information with hierarchical content structure
- **Subtopic** - Course topics with nested sub-subtopics
- **SubSubtopic** - Detailed lesson content
- **Assessment** - Quiz/test system with questions and options
- **Enrollment** - User-course enrollment tracking
- **Hackathon** - Hackathon events with team management
- **Team** - Hackathon teams with member management
- **UserScore** - Assessment results and scoring

### Relationship Overview
```
User (1:N) → Course (1:N) → Subtopic (1:N) → SubSubtopic
User (N:M) → Course (via Enrollment)
User (1:N) → Assessment → Question (1:N) → Option
User (N:M) → Team (via TeamMember) → Hackathon
```

## 🔌 API Endpoints

### Base URL
```
http://localhost:3001/api
```

---

### 👥 Users API (`/api/users`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all users | - |
| `GET` | `/:id` | Get user by ID | - |
| `POST` | `/` | Create new user | `{id, email, password, role}` |
| `PUT` | `/:id` | Update user | `{email, role, isVerified}` |
| `DELETE` | `/:id` | Delete user | - |
| `GET` | `/role/:id` | Get user role by UUID | - |

**Example Request:**
```bash
# Create user
curl -X POST http://localhost:3001/api/users \
  -H "Content-Type: application/json" \
  -d '{
    "id": "uuid-string",
    "email": "user@example.com",
    "password": "password123",
    "role": "student"
  }'
```

---

### 📚 Courses API (`/api/courses`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all courses | - |
| `GET` | `/:id` | Get course by ID | - |
| `POST` | `/` | Create course | `{title, description, price, isPremium, createdById, subtopics}` |
| `PUT` | `/:id` | Update course | `{title, description, price, isPremium}` |
| `DELETE` | `/:id` | Delete course | - |
| `GET` | `/created-by/:userId` | Get courses by teacher | - |
| `GET` | `/created-by/:userId/summary` | Get teacher course summary | - |

**Course Structure:**
```json
{
  "title": "JavaScript Fundamentals",
  "description": "Learn JavaScript from basics",
  "price": 99.99,
  "isPremium": false,
  "createdById": "teacher-uuid",
  "subtopics": [
    {
      "name": "Variables",
      "info": "Understanding variables in JS",
      "subSubtopics": [
        {
          "name": "var vs let vs const",
          "info": "Differences between variable declarations"
        }
      ]
    }
  ]
}
```

---

### 📝 Assessments API (`/api/assessments`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all assessments | - |
| `GET` | `/leaderboard` | Get assessment leaderboard | - |
| `GET` | `/:id` | Get assessment by ID | - |
| `POST` | `/` | Create assessment | `{title, questions, createdById, courseId}` |
| `PUT` | `/:id` | Update assessment | `{title}` |
| `DELETE` | `/:id` | Delete assessment | - |
| `POST` | `/:id/submit` | Submit assessment answers | `{userId, answers}` |
| `GET` | `/user/:userId` | Get user's assessment scores | - |

**Assessment Structure:**
```json
{
  "title": "JavaScript Quiz 1",
  "courseId": 1,
  "createdById": "teacher-uuid",
  "questions": [
    {
      "text": "What is the difference between let and var?",
      "options": [
        {"text": "No difference", "isCorrect": false},
        {"text": "let has block scope", "isCorrect": true},
        {"text": "var is newer", "isCorrect": false}
      ]
    }
  ]
}
```

---

### 🎯 Hackathons API (`/api/hackathons`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all hackathons | - |
| `GET` | `/:id` | Get hackathon by ID | - |
| `POST` | `/` | Create hackathon | `{title, description, startDate, endDate, prize, maxTeamSize}` |
| `PUT` | `/:id` | Update hackathon | `{title, description, startDate, endDate, prize}` |
| `DELETE` | `/:id` | Delete hackathon | - |
| `GET` | `/created-by/:userId` | Get hackathons by creator | - |

---

### 👥 Teams API (`/api/teams`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/hackathon/:hackathonId` | Get teams for hackathon | - |
| `POST` | `/` | Create team | `{name, hackathonId, userId}` |
| `POST` | `/:teamId/invite` | Invite user to team | `{email}` |
| `PUT` | `/invite/:teamId/:userId` | Respond to team invite | `{action: 'accept'/'reject'}` |
| `GET` | `/invites/:userId` | Get user's team invites | - |
| `POST` | `/:teamId/submit` | Submit team project | `{githubUrl, liveUrl, reportUrl}` |

---

### 📋 Enrollments API (`/api/enrollments`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all enrollments | - |
| `POST` | `/` | Create enrollment | `{userId, courseId}` |
| `DELETE` | `/:id` | Delete enrollment | - |
| `GET` | `/user/:userId` | Get user's enrollments | - |
| `GET` | `/course/:courseId` | Get course enrollments | - |

---

### 📋 Enrollment Requests API (`/api/enrollment-requests`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all enrollment requests | - |
| `POST` | `/` | Create enrollment request | `{userId, courseId, message}` |
| `PUT` | `/:id` | Update request status | `{status: 'approved'/'rejected'}` |
| `DELETE` | `/:id` | Delete enrollment request | - |

---

### 🎓 Teacher Requests API (`/api/teacher-requests`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all teacher requests | - |
| `POST` | `/` | Submit teacher request | `{userId, qualifications, experience}` |
| `PUT` | `/:id` | Update request status | `{status: 'approved'/'rejected'}` |

---

### 📊 Profile APIs

#### Student Profile (`/api/student-profile`)
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/:userId` | Get student profile | - |
| `PUT` | `/:userId` | Update student profile | `{bio, interests, skills}` |

#### Teacher Profile (`/api/teacher-profile`)
| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/:userId` | Get teacher profile | - |
| `PUT` | `/:userId` | Update teacher profile | `{bio, expertise, experience}` |

---

### 🤖 AI Assessment Generation (`/api/generate-assessment`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `POST` | `/` | Generate AI assessment | `{topic, difficulty, questionCount}` |

---

### 📊 Topics API (`/api/topics`)

| Method | Endpoint | Description | Request Body |
|--------|----------|-------------|--------------|
| `GET` | `/` | Get all topics | - |
| `POST` | `/` | Create topic | `{name, isPremium, subtopics}` |
| `PUT` | `/` | Update topic | `{courseName, updatedCourse}` |
| `DELETE` | `/` | Delete topic | `{name}` |

## 🔐 Authentication & Authorization

The API integrates with Supabase Auth:
- User UUIDs from Supabase are used as primary keys
- Role-based access control (student, teacher, admin)
- Protected endpoints check user roles via `/api/users/role/:id`

## 📁 Project Structure

```
backend/
├── src/
│   ├── index.ts              # Main server file
│   ├── lib/
│   │   └── prisma.ts         # Prisma client setup
│   └── routes/
│       ├── users.ts          # User management
│       ├── courses.ts        # Course management
│       ├── assessments.ts    # Assessment system
│       ├── hackathons.ts     # Hackathon platform
│       ├── teams.ts          # Team management
│       ├── enrollments.ts    # Enrollment system
│       ├── topics.ts         # Topic management
│       └── ...              # Other route files
├── prisma/
│   └── schema.prisma         # Database schema
├── package.json
├── tsconfig.json
└── vercel.json              # Deployment config
```

## 🚀 Deployment

### Vercel Deployment
The project is configured for Vercel deployment:

```bash
# Deploy to Vercel
vercel --prod
```

### Environment Variables for Production
```env
DATABASE_URL="your_production_db_url"
DIRECT_URL="your_production_direct_url"
GROQ_API_KEY="your_groq_api_key"
STRIPE_SECRET_KEY="your_stripe_secret_key"
```

## 🔧 Available Scripts

```bash
npm run dev         # Start development server with nodemon
npm run build       # Build TypeScript to JavaScript
npm start           # Start production server
npm run postinstall # Generate Prisma client
npm run vercel-build # Build for Vercel deployment
```

## 🐛 Error Handling

The API includes comprehensive error handling:
- Input validation using express-validator
- Global error middleware
- JSON parsing error handling
- Database error handling
- HTTP status codes with meaningful error messages

## 📈 Monitoring & Logging

- Request logging with Morgan
- Console error logging
- Structured error responses
- Development-friendly error messages

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the ISC License.

---

For more detailed information about specific endpoints, please refer to the individual route files in the `src/routes/` directory. 