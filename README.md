# LearniX

LearniX is a bachelor project web application that connects students with private tutors. Students can compare tutors, request lessons, and leave reviews. Tutors can maintain their teaching profile, publish lesson times, and manage student requests.

The user interface is built with React, the REST API uses Node.js and Express, and Supabase provides PostgreSQL storage, authentication, and row-level security.

## Main features

### Students

- Register and sign in with a student account
- Choose between school subjects and university/advanced topics
- Browse specialized topics such as Calculus, Programming, and Organic Chemistry
- Filter and sort tutors by rating, price, and experience
- View qualifications, experience, subjects, lesson times, and reviews
- Request an individual or group lesson
- Track pending, accepted, and rejected requests
- Review an attended lesson using a 1–10 rating
- Switch between a persistent light and dark theme

### Tutors

- Register and sign in with a tutor account
- Edit qualifications, experience, categorized subjects, price, and profile text
- Add individual or group lessons with a date, time, and capacity
- Accept or reject student requests
- View enrolled students
- View reviews and the calculated average rating

All prices in the interface use Georgian lari (`₾`).

## Technology

- React, React Router, HTML, and responsive CSS
- Node.js and Express REST API
- Supabase PostgreSQL database
- Supabase Auth and row-level security
- Vite for development and production builds

## Supabase setup

The Supabase schema must be created before running the application. If the original LearniX schema was already installed, also run [`database/supabase-patch.sql`](database/supabase-patch.sql) once in the Supabase SQL Editor. The patch connects reviews directly to tutors and lets students view lessons they requested.

After that patch, run [`database/recurring-courses-and-student-profiles.sql`](database/recurring-courses-and-student-profiles.sql). This migration adds:

- student learning profiles and profile-completion state;
- recurring courses and their automatically generated lesson occurrences;
- course requests and course enrollments;
- authorized student/group roster access;
- course review support and non-recursive row-level security helpers.

Run the migrations in that order. The recurring-course migration expects the tables and private helper functions created by the first patch.

Create a `.env` file in the project root:

```env
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

For compatibility, the server also recognizes `VITE_SUPABASE_*` and `NEXT_PUBLIC_SUPABASE_*` names. Do not put a Supabase service-role key in this project; the API deliberately uses the publishable key and the signed-in user's access token so database row-level security remains active.

In Supabase Authentication settings, keep email confirmation enabled for a realistic flow or disable it for an easier classroom demonstration. When it is enabled, a new user must confirm the registration email before signing in.

## Running the project

Requirements: Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local address shown by Vite, normally `http://localhost:5173`. This starts both the React application and the Express API.

To test the production build locally:

```bash
npm run build
npm start
```

Then open `http://localhost:4000`.

## Project structure

```text
LearniX/
├── database/               Supabase follow-up migration
├── src/                    React user interface
│   ├── components/         Shared interface components
│   ├── context/            Authentication state
│   ├── lib/                API and session helper
│   └── pages/              Public and dashboard pages
├── server/
│   ├── auth.js             Supabase authentication middleware
│   ├── config.js           Environment configuration
│   ├── supabase.js         Supabase clients and error handling
│   └── index.js            Express API routes
├── public/                 Static assets
└── PROJECT_DESCRIPTION.md  Short academic project description
```

The old JSON files in `server/data` are retained only as reference/demo seed material; the running application does not read or modify them.

## Security and validation

- Passwords are handled by Supabase Auth and are not stored by the application.
- Protected API routes verify the Supabase access token.
- Database row-level security enforces student and tutor permissions.
- Duplicate lesson requests and duplicate reviews are rejected by database constraints.
- Lesson acceptance is performed by a database function that checks capacity atomically.
- A student can review only an eligible lesson.

## Useful checks

```bash
npm run lint
npm run build
```
