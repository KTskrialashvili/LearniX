import {
  Award,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock,
  GraduationCap,
  Languages,
  MapPin,
  Send,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import Avatar from "../components/Avatar";
import Rating from "../components/Rating";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";
import { subjectLevel } from "../lib/subjects";

const formatDate = (date) =>
  new Intl.DateTimeFormat("en", {
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T12:00:00`));

export default function TutorDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [requestFeedback, setRequestFeedback] = useState(null);
  const [sendingRequest, setSendingRequest] = useState(false);

  useEffect(() => {
    api(`/tutors/${id}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [id]);

  async function requestLesson(event) {
    event.preventDefault();
    if (!user) return navigate("/login", { state: { from: `/tutors/${id}` } });
    if (user.role !== "student")
      return setRequestFeedback({
        type: "error",
        message: "Tutor accounts cannot request lessons.",
      });

    setSendingRequest(true);
    setRequestFeedback(null);
    try {
      const isCourse = selected.kind === "course";
      const result = await api(isCourse ? "/course-requests" : "/requests", {
        method: "POST",
        body: JSON.stringify(
          isCourse
            ? { courseId: selected.id, message }
            : { lessonId: selected.id, message },
        ),
      });
      setRequestFeedback({ type: "success", message: result.message });
      setSelected(null);
      setMessage("");
    } catch (err) {
      setRequestFeedback({ type: "error", message: err.message });
    } finally {
      setSendingRequest(false);
    }
  }

  if (!data)
    return (
      <div className="page-section container">
        <div className="loading-card">{error || "Loading tutor profile…"}</div>
      </div>
    );
  const { tutor, reviews, lessons, courses = [] } = data;

  return (
    <div className="profile-page">
      <section className="profile-hero">
        <div className="container profile-hero-grid">
          <Avatar name={tutor.name} color={tutor.accent} size="xl" />
          <div className="profile-intro">
            <div className="verified">
              <CheckCircle2 size={16} /> Verified tutor
            </div>
            <h1>{tutor.name}</h1>
            <p>{tutor.headline}</p>
            <div className="profile-meta">
              <Rating value={tutor.rating} count={tutor.reviewCount} />
              <span>
                <MapPin size={16} />
                {tutor.location}
              </span>
              <span>
                <Clock size={16} />
                {tutor.experienceYears} years experience
              </span>
            </div>
          </div>
          <div className="profile-price">
            <span>Lessons from</span>
            <strong>₾{tutor.price}</strong>
            <small>per hour</small>
            <a className="button" href="#availability">
              View availability
            </a>
          </div>
        </div>
      </section>
      <div className="container profile-layout">
        <div className="profile-main">
          {error && <div className="alert error">{error}</div>}
          <section className="content-card">
            <h2>About me</h2>
            <p className="profile-bio">{tutor.bio}</p>
            <div className="detail-grid">
              <div>
                <GraduationCap />
                <span>
                  <small>Qualification</small>
                  <strong>{tutor.qualification}</strong>
                </span>
              </div>
              <div>
                <Languages />
                <span>
                  <small>Languages</small>
                  <strong>{tutor.languages.join(", ")}</strong>
                </span>
              </div>
            </div>
          </section>
          <section className="content-card">
            <h2>Subjects</h2>
            <div className="subject-cards">
              {tutor.subjects.map((subject) => (
                <div key={subject}>
                  <span>
                    <BookOpen />
                  </span>
                  <strong>{subject}</strong>
                  <small>{subjectLevel(subject)}</small>
                </div>
              ))}
            </div>
          </section>
          <section className="content-card" id="availability">
            <div className="card-heading">
              <div>
                <h2>Courses and upcoming lessons</h2>
                <p>
                  Join a recurring course or request one specific lesson with{" "}
                  {tutor.name.split(" ")[0]}.
                </p>
              </div>
              <CalendarDays />
            </div>
            {courses.length > 0 && (
              <div className="course-options">
                <h3>Recurring courses</h3>
                {courses.map((course) => (
                  <button
                    className={
                      selected?.kind === "course" && selected.id === course.id
                        ? "course-option selected"
                        : "course-option"
                    }
                    key={course.id}
                    onClick={() => {
                      setSelected({ ...course, kind: "course" });
                      setRequestFeedback(null);
                    }}
                  >
                    <span className="course-cycle">
                      <CalendarDays />
                      Every{" "}
                      {course.repeatIntervalWeeks === 1
                        ? "week"
                        : `${course.repeatIntervalWeeks} weeks`}
                    </span>
                    <strong>{course.title}</strong>
                    <small>
                      {course.subject} · {formatDate(course.firstDate)} to{" "}
                      {formatDate(course.endsOn)}
                    </small>
                    <span>
                      {course.type} ·{" "}
                      {course.capacity - course.studentIds.length} places left ·{" "}
                      ₾{course.price} per session
                    </span>
                  </button>
                ))}
              </div>
            )}
            {lessons.length ? (
              <div className="lesson-options">
                <h3>One-time lessons</h3>
                {lessons.map((lesson) => (
                  <button
                    className={
                      selected?.kind === "lesson" && selected.id === lesson.id
                        ? "lesson-option selected"
                        : "lesson-option"
                    }
                    key={lesson.id}
                    onClick={() => {
                      setSelected({ ...lesson, kind: "lesson" });
                      setRequestFeedback(null);
                    }}
                  >
                    <span className="lesson-date">
                      <strong>{formatDate(lesson.date)}</strong>
                      <small>{lesson.time}</small>
                    </span>
                    <span>
                      <strong>{lesson.subject}</strong>
                      <small className="capitalize">
                        <Users size={14} />
                        {lesson.type} ·{" "}
                        {lesson.capacity - lesson.studentIds.length} place
                        {lesson.capacity - lesson.studentIds.length !== 1
                          ? "s"
                          : ""}{" "}
                        left
                      </small>
                    </span>
                    <span className="select-circle" />
                  </button>
                ))}
              </div>
            ) : !courses.length ? (
              <div className="empty-inline">
                No courses or upcoming lessons have been added yet.
              </div>
            ) : null}
            {requestFeedback && (
              <div
                className={`alert ${requestFeedback.type} request-feedback`}
                aria-live="polite"
              >
                {requestFeedback.type === "success" && <CheckCircle2 />}
                {requestFeedback.message}
              </div>
            )}
            {selected && (
              <form className="request-form" onSubmit={requestLesson}>
                <label>
                  Message to the tutor
                  <textarea
                    rows="3"
                    value={message}
                    onChange={(event) => setMessage(event.target.value)}
                    placeholder="Briefly describe what you would like help with…"
                  />
                </label>
                <button
                  className="button"
                  type="submit"
                  disabled={sendingRequest}
                >
                  <Send size={17} />
                  {sendingRequest
                    ? "Sending request…"
                    : selected.kind === "course"
                      ? "Request to join course"
                      : "Send lesson request"}
                </button>
              </form>
            )}
          </section>
          <section className="content-card">
            <div className="card-heading">
              <div>
                <h2>Student reviews</h2>
                <p>
                  Feedback from learners who studied with{" "}
                  {tutor.name.split(" ")[0]}.
                </p>
              </div>
              <div className="big-rating">
                <Award />
                {tutor.rating}
                <small>/10</small>
              </div>
            </div>
            <div className="reviews-list">
              {reviews.map((review) => (
                <article key={review.id}>
                  <div className="review-top">
                    <strong>{review.studentName}</strong>
                    <Rating value={review.rating} compact />
                  </div>
                  <p>“{review.comment}”</p>
                  <small>
                    {new Date(review.createdAt).toLocaleDateString("en", {
                      month: "long",
                      year: "numeric",
                    })}
                  </small>
                </article>
              ))}
            </div>
          </section>
        </div>
        <aside className="profile-aside">
          <div className="aside-card">
            <h3>Why learn on LearniX?</h3>
            <span>
              <CheckCircle2 />
              Clear tutor profiles and prices
            </span>
            <span>
              <CheckCircle2 />
              Individual and group options
            </span>
            <span>
              <CheckCircle2 />
              Reviews from real students
            </span>
          </div>
          <Link className="text-link" to="/tutors">
            ← Back to all tutors
          </Link>
        </aside>
      </div>
    </div>
  );
}
