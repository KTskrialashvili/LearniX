import {
  BookOpen,
  GraduationCap,
  School,
  Target,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Avatar from "../components/Avatar";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const educationLabels = {
  school: "School student",
  university: "University student",
  graduate: "Graduate student",
  professional: "Professional learner",
  other: "Independent learner",
};

export default function StudentProfile() {
  const { id } = useParams();
  const { user } = useAuth();
  const [student, setStudent] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/students/${id}`)
      .then(({ student: profile }) => setStudent(profile))
      .catch((err) => setError(err.message));
  }, [id]);

  if (!student) {
    return (
      <div className="page-section container">
        <div className="loading-card">
          {error || "Loading student profile…"}
        </div>
      </div>
    );
  }

  return (
    <div className="student-profile-page">
      <div className="container student-profile-shell">
        <header className="student-profile-header">
          <Avatar name={student.name} size="xl" />
          <div>
            <span className="eyebrow">Student profile</span>
            <h1>{student.name}</h1>
            <p>{educationLabels[student.educationLevel]}</p>
          </div>
          {user.id === student.id && (
            <Link className="button button-outline" to="/profile/setup">
              Edit my profile
            </Link>
          )}
        </header>

        {!student.complete ? (
          <div className="empty-state small">
            <UserRound />
            <h2>Profile not completed yet</h2>
            <p>This student has not added learning information.</p>
          </div>
        ) : (
          <div className="student-profile-grid">
            <article>
              <School />
              <small>Education</small>
              <strong>{educationLabels[student.educationLevel]}</strong>
              <p>
                {[student.institution, student.gradeOrYear]
                  .filter(Boolean)
                  .join(" · ") || "No institution information added"}
              </p>
            </article>
            <article>
              <UserRound />
              <small>Age</small>
              <strong>{student.age} years old</strong>
              <p>Shared to help tutors prepare age-appropriate lessons.</p>
            </article>
            <article>
              <Target />
              <small>Learning goals</small>
              <strong>What the student wants to achieve</strong>
              <p>{student.learningGoals || "No goals added yet."}</p>
            </article>
            <article>
              <BookOpen />
              <small>Subjects and interests</small>
              <strong>Current interests</strong>
              <p>{student.interests || "No interests added yet."}</p>
            </article>
            <article className="student-about-card">
              <GraduationCap />
              <small>About the student</small>
              <p>{student.about || "No additional information added yet."}</p>
            </article>
          </div>
        )}
        <Link className="text-link" to="/dashboard">
          ← Back to dashboard
        </Link>
      </div>
    </div>
  );
}
