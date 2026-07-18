import {
  ArrowRight,
  CheckCircle2,
  GraduationCap,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { SUBJECT_GROUPS } from "../lib/subjects";

export default function ProfileSetup() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [dashboard, setDashboard] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api("/dashboard")
      .then((data) => {
        setDashboard(data);
        setForm(
          user.role === "student"
            ? {
                age: data.profile?.age || "",
                educationLevel: data.profile?.educationLevel || "school",
                institution: data.profile?.institution || "",
                gradeOrYear: data.profile?.gradeOrYear || "",
                learningGoals: data.profile?.learningGoals || "",
                interests: data.profile?.interests || "",
                about: data.profile?.about || "",
              }
            : {
                ...data.profile,
                subjects: data.profile?.subjects || [],
                languages: (data.profile?.languages || []).join(", "),
              },
        );
      })
      .catch((err) => setError(err.message));
  }, [user.role]);

  function update(event) {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  }

  function toggleSubject(subject) {
    setForm((current) => ({
      ...current,
      subjects: current.subjects.includes(subject)
        ? current.subjects.filter((item) => item !== subject)
        : [...current.subjects, subject],
    }));
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (user.role === "student") {
        await api("/students/me", {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await api("/tutors/me", {
          method: "PUT",
          body: JSON.stringify({
            ...form,
            languages: form.languages
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
          }),
        });
      }
      await refreshUser();
      localStorage.removeItem(`learnix_profile_setup_skipped_${user.id}`);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!dashboard || !form) {
    return (
      <div className="page-section container">
        <div className="loading-card">{error || "Preparing your profile…"}</div>
      </div>
    );
  }

  return (
    <div className="profile-setup-page">
      <div className="container profile-setup-layout">
        <aside className="profile-setup-intro">
          <span className="eyebrow">One useful step</span>
          {user.role === "student" ? <UserRound /> : <GraduationCap />}
          <h1>Help the right people understand you.</h1>
          <p>
            {user.role === "student"
              ? "Tutors can prepare better when they know your education level, goals and learning background."
              : "Students choose more confidently when your subjects, experience, price and teaching approach are clear."}
          </p>
          <div className="setup-benefits">
            <span>
              <CheckCircle2 /> You can edit this information later
            </span>
            <span>
              <CheckCircle2 /> Only authorized tutors see student details
            </span>
            <span>
              <CheckCircle2 /> Better profiles lead to better lesson matches
            </span>
          </div>
          <Link
            className="text-link"
            to="/dashboard"
            onClick={() =>
              localStorage.setItem(
                `learnix_profile_setup_skipped_${user.id}`,
                "true",
              )
            }
          >
            Do this later
          </Link>
        </aside>
        <section className="profile-setup-card">
          <h2>Complete your {user.role} profile</h2>
          <p>This is the recommended first step after registration.</p>
          {error && <div className="alert error">{error}</div>}
          <form className="modal-form" onSubmit={submit}>
            {user.role === "student" ? (
              <StudentFields form={form} update={update} />
            ) : (
              <TutorFields
                form={form}
                update={update}
                toggleSubject={toggleSubject}
              />
            )}
            <button className="button button-wide" disabled={busy}>
              {busy ? "Saving profile…" : "Save and open dashboard"}
              {!busy && <ArrowRight size={17} />}
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}

function StudentFields({ form, update }) {
  return (
    <>
      <div className="form-row">
        <label>
          Age
          <input
            name="age"
            type="number"
            min="5"
            max="100"
            required
            value={form.age}
            onChange={update}
          />
        </label>
        <label>
          Education level
          <select
            name="educationLevel"
            value={form.educationLevel}
            onChange={update}
          >
            <option value="school">School</option>
            <option value="university">University</option>
            <option value="graduate">Graduate studies</option>
            <option value="professional">Professional learning</option>
            <option value="other">Other</option>
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>
          School or university
          <input
            name="institution"
            value={form.institution}
            onChange={update}
            placeholder="Optional institution name"
          />
        </label>
        <label>
          Grade or study year
          <input
            name="gradeOrYear"
            value={form.gradeOrYear}
            onChange={update}
            placeholder="For example: Grade 11 or Year 2"
          />
        </label>
      </div>
      <label>
        Learning goals
        <textarea
          name="learningGoals"
          rows="3"
          value={form.learningGoals}
          onChange={update}
          placeholder="Exams, stronger fundamentals, a university module…"
        />
      </label>
      <label>
        Subjects and interests
        <input
          name="interests"
          value={form.interests}
          onChange={update}
          placeholder="Mathematics, physics, programming…"
        />
      </label>
      <label>
        About you
        <textarea
          name="about"
          rows="4"
          value={form.about}
          onChange={update}
          placeholder="Anything useful for a tutor to know about how you learn."
        />
      </label>
    </>
  );
}

function TutorFields({ form, update, toggleSubject }) {
  return (
    <>
      <label>
        Profile headline
        <input name="headline" value={form.headline || ""} onChange={update} />
      </label>
      <label>
        About you and your teaching style
        <textarea
          name="bio"
          rows="4"
          value={form.bio || ""}
          onChange={update}
        />
      </label>
      <label>
        Qualification
        <input
          name="qualification"
          value={form.qualification || ""}
          onChange={update}
        />
      </label>
      <div className="form-row">
        <label>
          Experience in years
          <input
            name="experienceYears"
            type="number"
            min="0"
            value={form.experienceYears || 0}
            onChange={update}
          />
        </label>
        <label>
          Price per hour (₾)
          <input
            name="price"
            type="number"
            min="0"
            value={form.price || 0}
            onChange={update}
          />
        </label>
      </div>
      <fieldset className="subject-picker">
        <legend>Subjects</legend>
        {SUBJECT_GROUPS.map((group) => (
          <div className="subject-picker-group" key={group.key}>
            <strong>{group.label}</strong>
            <div>
              {group.subjects.map((subject) => (
                <label
                  className={form.subjects.includes(subject) ? "selected" : ""}
                  key={subject}
                >
                  <input
                    type="checkbox"
                    checked={form.subjects.includes(subject)}
                    onChange={() => toggleSubject(subject)}
                  />
                  {subject}
                </label>
              ))}
            </div>
          </div>
        ))}
      </fieldset>
      <div className="form-row">
        <label>
          Location
          <input
            name="location"
            value={form.location || ""}
            onChange={update}
          />
        </label>
        <label>
          Languages <small>Separate with commas</small>
          <input name="languages" value={form.languages} onChange={update} />
        </label>
      </div>
    </>
  );
}
