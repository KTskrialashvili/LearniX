# Bachelor Project Description

## Project title

LearniX — A Web Application for Finding Private Tutors

## Goal

The goal of LearniX is to make it easier for students to find a suitable private tutor and organize lessons. Students can compare tutors using practical information such as subject, qualifications, experience, price, and reviews. Tutors receive a simple space for presenting their experience and managing lesson requests.

## Users and functionality

Students can register, sign in, choose between school and university-level subject groups, select a specific subject, filter tutors by rating and price in Georgian lari, view detailed tutor profiles, request individual or group lessons, follow the status of their requests, and rate an attended lesson from 1 to 10.

Tutors can register, edit their qualifications, experience, subjects and hourly price, create individual or group lessons, set the available number of places, accept or reject requests, view enrolled students, and see their reviews and average rating.

## Technology stack

- Frontend: React, JavaScript, HTML, and CSS
- Backend: Node.js and Express REST API
- Database: PostgreSQL provided by Supabase
- Authentication: Supabase Auth with student and tutor roles
- Authorization: PostgreSQL row-level security policies
- Version control: Git and GitHub
- Demonstration: Local development server or a compatible hosted deployment

## Data model

The relational data model separates profiles, tutor details, subject categories, subjects, tutor-subject assignments, lessons, lesson requests, enrollments, and reviews. Primary and foreign keys connect related records, while constraints prevent duplicate requests and reviews.

Authentication accounts are managed by Supabase Auth. A profile is created for every account and stores its student or tutor role. Tutors receive an additional profile containing their public teaching information. The Node.js API uses the authenticated user's access token, so Supabase row-level security determines which records each request may read or change.

## Scope and limitations

LearniX is designed as a university project and demonstration rather than a commercial marketplace. It does not currently include online payments, video lessons, real-time chat, automated scheduling, or administrative moderation. Those features would be reasonable future extensions.
