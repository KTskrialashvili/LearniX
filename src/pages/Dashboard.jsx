import {
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Plus,
  Repeat2,
  Star,
  Users,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Rating from "../components/Rating";
import { useAuth } from "../context/AuthContext";
import { api } from "../lib/api";

const today = () => new Date().toISOString().slice(0, 10);
const prettyDate = (value) =>
  value
    ? new Date(`${value}T12:00:00`).toLocaleDateString("en", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "Date unavailable";

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(() => {
    setError("");
    return api("/dashboard")
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <div className="page-section container">
        <div className="loading-card">
          {error || "Preparing your dashboard…"}
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="container">
        <header className="dashboard-header">
          <div>
            <span className="eyebrow">{user.role} dashboard</span>
            <h1>Welcome back, {user.name.split(" ")[0]}.</h1>
            <p>
              {user.role === "student"
                ? "Manage your profile, lessons, recurring courses and reviews."
                : "Manage one-time lessons, recurring courses, students and your profile."}
            </p>
          </div>
          {user.role === "student" && (
            <Link className="button" to="/tutors">
              Find a tutor
            </Link>
          )}
        </header>
        {notice && (
          <div className="alert success">
            <CheckCircle2 />
            {notice}
          </div>
        )}
        {error && <div className="alert error">{error}</div>}
        {user.role === "student" ? (
          <StudentDashboard
            data={data}
            reload={load}
            setNotice={setNotice}
            setError={setError}
          />
        ) : (
          <TutorDashboard
            data={data}
            reload={load}
            setNotice={setNotice}
            setError={setError}
          />
        )}
      </div>
    </div>
  );
}

function StudentDashboard({ data, reload, setNotice, setError }) {
  const [reviewing, setReviewing] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [review, setReview] = useState({ rating: 10, comment: "" });
  const bookings = useMemo(
    () =>
      [
        ...data.requests.map((request) => ({
          ...request,
          kind: "lesson",
          title: request.lesson?.subject || "Lesson",
          date: request.lesson?.date,
          time: request.lesson?.time,
          type: request.lesson?.type,
        })),
        ...(data.courseRequests || []).map((request) => ({
          ...request,
          kind: "course",
          title: request.course?.title || "Recurring course",
          date: request.course?.nextLesson?.date || request.course?.firstDate,
          time: request.course?.nextLesson?.time || request.course?.time,
          type: request.course?.type,
        })),
      ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)),
    [data],
  );

  async function submitReview(event) {
    event.preventDefault();
    try {
      const result = await api("/reviews", {
        method: "POST",
        body: JSON.stringify({
          ...(reviewing.kind === "course"
            ? { courseId: reviewing.courseId }
            : { lessonId: reviewing.lessonId }),
          ...review,
        }),
      });
      setNotice(result.message);
      setReviewing(null);
      setReview({ rating: 10, comment: "" });
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="stats-grid">
        <Stat
          icon={<CalendarDays />}
          value={bookings.length}
          label="Lessons and courses"
        />
        <Stat
          icon={<CheckCircle2 />}
          value={bookings.filter((item) => item.status === "accepted").length}
          label="Accepted bookings"
        />
        <Stat
          icon={<Clock />}
          value={bookings.filter((item) => item.status === "pending").length}
          label="Awaiting reply"
        />
        <Stat
          icon={<Repeat2 />}
          value={(data.courseRequests || []).length}
          label="Recurring courses"
        />
      </div>

      <section className="dashboard-card">
        <div className="card-heading">
          <div>
            <h2>My lessons and courses</h2>
            <p>Open an accepted booking to see the tutor and group roster.</p>
          </div>
        </div>
        {bookings.length ? (
          <div className="table-list">
            {bookings.map((booking) => {
              const reviewDate =
                booking.kind === "course"
                  ? booking.course?.firstDate
                  : booking.date;
              return (
                <article
                  className="request-row booking-row"
                  key={`${booking.kind}-${booking.id}`}
                >
                  <div className="date-tile">
                    <strong>{booking.date?.slice(8, 10) || "--"}</strong>
                    <small>
                      {booking.date
                        ? new Date(
                            `${booking.date}T12:00:00`,
                          ).toLocaleDateString("en", { month: "short" })
                        : ""}
                    </small>
                  </div>
                  <div className="request-info">
                    <h3>
                      {booking.title} with{" "}
                      <Link to={`/tutors/${booking.tutorId}`}>
                        {booking.tutorName}
                      </Link>
                    </h3>
                    <p>
                      {booking.kind === "course" ? (
                        <Repeat2 size={15} />
                      ) : (
                        <Clock size={15} />
                      )}
                      {booking.kind === "course" ? "Recurring · " : ""}
                      {prettyDate(booking.date)} at {booking.time} ·{" "}
                      <span className="capitalize">{booking.type}</span>
                    </p>
                  </div>
                  <Status value={booking.status} />
                  <div className="row-actions">
                    {booking.status === "accepted" && (
                      <button
                        className="button button-outline button-small"
                        onClick={() => setSelectedBooking(booking)}
                      >
                        <Eye size={15} /> Open
                      </button>
                    )}
                    {booking.status === "accepted" &&
                      !booking.reviewed &&
                      reviewDate < today() && (
                        <button
                          className="button button-outline button-small"
                          onClick={() => setReviewing(booking)}
                        >
                          <Star size={15} /> Review
                        </button>
                      )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty
            icon={<BookOpen />}
            title="No lessons or courses yet"
            text="Browse tutors and choose a one-time lesson or recurring course."
            action={
              <Link className="button" to="/tutors">
                Find a tutor
              </Link>
            }
          />
        )}
      </section>

      <section className="dashboard-card profile-summary student-own-profile">
        <div className="card-heading">
          <div>
            <h2>My student profile</h2>
            <p>Tutors can review this before accepting your request.</p>
          </div>
          <Link
            className="button button-outline button-small"
            to="/profile/setup"
          >
            <Edit3 size={15} /> Edit profile
          </Link>
        </div>
        <div className="profile-summary-grid">
          <ProfileValue label="Age" value={data.profile?.age || "Not added"} />
          <ProfileValue
            label="Education level"
            value={data.profile?.educationLevel || "Not added"}
          />
          <ProfileValue
            label="Institution"
            value={data.profile?.institution || "Not added"}
          />
          <ProfileValue
            label="Grade or year"
            value={data.profile?.gradeOrYear || "Not added"}
          />
          <div className="full">
            <small>Learning goals</small>
            <p>
              {data.profile?.learningGoals || "No learning goals added yet."}
            </p>
          </div>
        </div>
      </section>

      {selectedBooking && (
        <Modal
          title={selectedBooking.title}
          close={() => setSelectedBooking(null)}
        >
          <div className="booking-details">
            <span className="booking-kind">
              {selectedBooking.kind === "course" ? (
                <Repeat2 />
              ) : (
                <CalendarDays />
              )}
              {selectedBooking.kind === "course"
                ? "Recurring course"
                : "One-time lesson"}
            </span>
            <p>
              <strong>Next meeting:</strong> {prettyDate(selectedBooking.date)}{" "}
              at {selectedBooking.time}
            </p>
            <p>
              <strong>Tutor:</strong>{" "}
              <Link to={`/tutors/${selectedBooking.tutorId}`}>
                {selectedBooking.tutorName}
              </Link>
            </p>
            <div>
              <strong>Group members</strong>
              {selectedBooking.members?.length ? (
                <div className="member-links">
                  {selectedBooking.members.map((member) => (
                    <span key={member.id}>{member.name}</span>
                  ))}
                </div>
              ) : (
                <p>No other students are enrolled.</p>
              )}
            </div>
          </div>
        </Modal>
      )}

      {reviewing && (
        <Modal
          title={`Review ${reviewing.title}`}
          close={() => setReviewing(null)}
        >
          <form className="modal-form" onSubmit={submitReview}>
            <label>
              Your rating
              <div className="rating-picker">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((number) => (
                  <button
                    type="button"
                    className={review.rating === number ? "selected" : ""}
                    onClick={() => setReview({ ...review, rating: number })}
                    key={number}
                  >
                    {number}
                  </button>
                ))}
              </div>
            </label>
            <label>
              Comment
              <textarea
                rows="4"
                required
                value={review.comment}
                onChange={(event) =>
                  setReview({ ...review, comment: event.target.value })
                }
                placeholder="What was helpful about this teacher?"
              />
            </label>
            <button className="button">Publish review</button>
          </form>
        </Modal>
      )}
    </>
  );
}

function TutorDashboard({ data, reload, setNotice, setError }) {
  const [tab, setTab] = useState("overview");
  const [lessonOpen, setLessonOpen] = useState(false);
  const [courseOpen, setCourseOpen] = useState(false);
  const [lesson, setLesson] = useState({
    subject: data.profile.subjects[0] || "",
    date: "",
    time: "",
    type: "individual",
    capacity: 1,
  });
  const [course, setCourse] = useState({
    title: "",
    description: "",
    subject: data.profile.subjects[0] || "",
    startDate: "",
    endDate: "",
    time: "",
    repeatIntervalWeeks: 1,
    durationMinutes: 60,
    type: "group",
    capacity: 6,
    price: data.profile.price || 0,
  });
  const pending = [
    ...data.requests
      .filter((item) => item.status === "pending")
      .map((item) => ({ ...item, kind: "lesson" })),
    ...(data.courseRequests || [])
      .filter((item) => item.status === "pending")
      .map((item) => ({ ...item, kind: "course" })),
  ];

  async function updateRequest(request, status) {
    try {
      const path =
        request.kind === "course"
          ? `/course-requests/${request.id}`
          : `/requests/${request.id}`;
      const result = await api(path, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      setNotice(result.message);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addLesson(event) {
    event.preventDefault();
    try {
      const result = await api("/lessons", {
        method: "POST",
        body: JSON.stringify(lesson),
      });
      setNotice(result.message);
      setLessonOpen(false);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  async function addCourse(event) {
    event.preventDefault();
    try {
      const result = await api("/courses", {
        method: "POST",
        body: JSON.stringify(course),
      });
      setNotice(result.message);
      setCourseOpen(false);
      reload();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="stats-grid">
        <Stat
          icon={<CalendarDays />}
          value={data.lessons.length}
          label="One-time lessons"
        />
        <Stat
          icon={<Repeat2 />}
          value={(data.courses || []).length}
          label="Recurring courses"
        />
        <Stat
          icon={<Users />}
          value={
            data.lessons.reduce(
              (sum, item) => sum + item.studentIds.length,
              0,
            ) +
            (data.courses || []).reduce(
              (sum, item) => sum + item.studentIds.length,
              0,
            )
          }
          label="Student places"
        />
        <Stat
          icon={<Star />}
          value={data.rating || "—"}
          label="Average rating"
        />
      </div>

      <div className="dashboard-tabs">
        {[
          ["overview", "Overview"],
          ["lessons", "One-time lessons"],
          ["courses", "Recurring courses"],
          ["reviews", "Reviews"],
          ["profile", "Profile"],
        ].map(([key, label]) => (
          <button
            className={tab === key ? "active" : ""}
            onClick={() => setTab(key)}
            key={key}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="dashboard-columns">
          <section className="dashboard-card">
            <div className="card-heading">
              <div>
                <h2>Student requests</h2>
                <p>Open each student profile before accepting or declining.</p>
              </div>
              <span className="count-badge">{pending.length}</span>
            </div>
            {pending.length ? (
              <div className="request-stack">
                {pending.map((request) => (
                  <article key={`${request.kind}-${request.id}`}>
                    <div className="mini-avatar">
                      {request.studentName?.[0]}
                    </div>
                    <div>
                      <h3>
                        <Link to={`/students/${request.studentId}`}>
                          {request.studentName}
                        </Link>
                      </h3>
                      <p>
                        {request.kind === "course"
                          ? request.course?.title
                          : request.lesson?.subject}{" "}
                        ·{" "}
                        {request.kind === "course"
                          ? "Recurring course"
                          : `${prettyDate(request.lesson?.date)} at ${request.lesson?.time}`}
                      </p>
                      {request.message && (
                        <blockquote>“{request.message}”</blockquote>
                      )}
                      <div className="request-actions">
                        <Link
                          className="button button-outline button-small"
                          to={`/students/${request.studentId}`}
                        >
                          <Eye size={15} /> View profile
                        </Link>
                        <button
                          className="button button-small"
                          onClick={() => updateRequest(request, "accepted")}
                        >
                          <Check size={15} /> Accept
                        </button>
                        <button
                          className="button button-outline button-small"
                          onClick={() => updateRequest(request, "rejected")}
                        >
                          <X size={15} /> Decline
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty
                icon={<CheckCircle2 />}
                title="All caught up"
                text="You have no pending student requests."
              />
            )}
          </section>
          <section className="dashboard-card quick-create-card">
            <div className="card-heading">
              <div>
                <h2>Create teaching time</h2>
                <p>Use one lesson or a repeating course.</p>
              </div>
            </div>
            <button
              className="create-choice"
              onClick={() => setLessonOpen(true)}
            >
              <CalendarDays />
              <span>
                <strong>One-time lesson</strong>
                <small>One specific date and time</small>
              </span>
              <Plus />
            </button>
            <button
              className="create-choice"
              onClick={() => setCourseOpen(true)}
            >
              <Repeat2 />
              <span>
                <strong>Recurring course</strong>
                <small>Weekly or every few weeks</small>
              </span>
              <Plus />
            </button>
          </section>
        </div>
      )}

      {tab === "lessons" && (
        <ScheduleSection
          title="One-time lessons"
          description="Single lesson dates and enrolled students."
          actionLabel="Add lesson"
          action={() => setLessonOpen(true)}
        >
          <div className="lesson-management">
            {data.lessons.map((item) => (
              <article key={item.id}>
                <div>
                  <h3>{item.subject}</h3>
                  <p>
                    {prettyDate(item.date)} at {item.time} ·{" "}
                    <span className="capitalize">{item.type}</span>
                  </p>
                </div>
                <Roster students={item.students} capacity={item.capacity} />
              </article>
            ))}
            {!data.lessons.length && (
              <Empty
                icon={<CalendarDays />}
                title="No one-time lessons"
                text="Add one specific lesson or create a recurring course instead."
              />
            )}
          </div>
        </ScheduleSection>
      )}

      {tab === "courses" && (
        <ScheduleSection
          title="Recurring courses"
          description="Each course automatically creates its repeating session dates."
          actionLabel="Create course"
          action={() => setCourseOpen(true)}
        >
          <div className="course-management">
            {(data.courses || []).map((item) => (
              <article key={item.id}>
                <div className="course-management-main">
                  <span className="booking-kind">
                    <Repeat2 /> Every{" "}
                    {item.repeatIntervalWeeks === 1
                      ? "week"
                      : `${item.repeatIntervalWeeks} weeks`}
                  </span>
                  <h3>{item.title}</h3>
                  <p>
                    {item.subject} · {item.occurrenceCount} sessions · next{" "}
                    {item.nextLesson
                      ? `${prettyDate(item.nextLesson.date)} at ${item.nextLesson.time}`
                      : "date unavailable"}
                  </p>
                </div>
                <Roster students={item.members} capacity={item.capacity} />
              </article>
            ))}
            {!data.courses?.length && (
              <Empty
                icon={<Repeat2 />}
                title="No recurring courses"
                text="Create a weekly or repeating schedule once; LearniX generates the sessions."
              />
            )}
          </div>
        </ScheduleSection>
      )}

      {tab === "reviews" && (
        <section className="dashboard-card">
          <div className="card-heading">
            <div>
              <h2>Student reviews</h2>
              <p>
                Your average rating is {data.rating || "not available yet"} out
                of 10.
              </p>
            </div>
            <Rating value={data.rating} count={data.reviews.length} />
          </div>
          <div className="reviews-list dashboard-reviews">
            {data.reviews.map((review) => (
              <article key={review.id}>
                <div className="review-top">
                  <Link to={`/students/${review.studentId}`}>
                    {review.studentName}
                  </Link>
                  <Rating value={review.rating} compact />
                </div>
                <p>“{review.comment}”</p>
              </article>
            ))}
          </div>
        </section>
      )}

      {tab === "profile" && (
        <section className="dashboard-card profile-summary">
          <div className="card-heading">
            <div>
              <h2>Tutor profile</h2>
              <p>Students can open this profile from every booking.</p>
            </div>
            <Link
              className="button button-outline button-small"
              to="/profile/setup"
            >
              <Edit3 size={15} /> Edit profile
            </Link>
          </div>
          <div className="profile-summary-grid">
            <ProfileValue label="Headline" value={data.profile.headline} />
            <ProfileValue
              label="Qualification"
              value={data.profile.qualification}
            />
            <ProfileValue
              label="Experience"
              value={`${data.profile.experienceYears} years`}
            />
            <ProfileValue
              label="Price"
              value={`₾${data.profile.price} / hour`}
            />
            <ProfileValue
              label="Subjects"
              value={data.profile.subjects.join(", ")}
            />
            <ProfileValue
              label="Languages"
              value={data.profile.languages.join(", ")}
            />
            <div className="full">
              <small>About</small>
              <p>{data.profile.bio}</p>
            </div>
          </div>
        </section>
      )}

      {lessonOpen && (
        <Modal title="Add a one-time lesson" close={() => setLessonOpen(false)}>
          <form className="modal-form" onSubmit={addLesson}>
            <SubjectSelect
              value={lesson.subject}
              subjects={data.profile.subjects}
              onChange={(value) => setLesson({ ...lesson, subject: value })}
            />
            <div className="form-row">
              <label>
                Date
                <input
                  type="date"
                  required
                  value={lesson.date}
                  onChange={(event) =>
                    setLesson({ ...lesson, date: event.target.value })
                  }
                />
              </label>
              <label>
                Time
                <input
                  type="time"
                  required
                  value={lesson.time}
                  onChange={(event) =>
                    setLesson({ ...lesson, time: event.target.value })
                  }
                />
              </label>
            </div>
            <LessonTypeFields value={lesson} setValue={setLesson} />
            <button className="button">Add one-time lesson</button>
          </form>
        </Modal>
      )}

      {courseOpen && (
        <Modal
          title="Create a recurring course"
          close={() => setCourseOpen(false)}
          wide
        >
          <form className="modal-form" onSubmit={addCourse}>
            <label>
              Course name
              <input
                required
                value={course.title}
                onChange={(event) =>
                  setCourse({ ...course, title: event.target.value })
                }
                placeholder="For example: Tuesday Calculus Group"
              />
            </label>
            <label>
              Description
              <textarea
                rows="3"
                value={course.description}
                onChange={(event) =>
                  setCourse({ ...course, description: event.target.value })
                }
                placeholder="Goals, expected level and what students will cover."
              />
            </label>
            <SubjectSelect
              value={course.subject}
              subjects={data.profile.subjects}
              onChange={(value) => setCourse({ ...course, subject: value })}
            />
            <div className="form-row">
              <label>
                First session
                <input
                  type="date"
                  required
                  value={course.startDate}
                  onChange={(event) =>
                    setCourse({ ...course, startDate: event.target.value })
                  }
                />
              </label>
              <label>
                Course end date
                <input
                  type="date"
                  required
                  min={course.startDate}
                  value={course.endDate}
                  onChange={(event) =>
                    setCourse({ ...course, endDate: event.target.value })
                  }
                />
              </label>
            </div>
            <div className="form-row">
              <label>
                Time
                <input
                  type="time"
                  required
                  value={course.time}
                  onChange={(event) =>
                    setCourse({ ...course, time: event.target.value })
                  }
                />
              </label>
              <label>
                Repeat cycle
                <select
                  value={course.repeatIntervalWeeks}
                  onChange={(event) =>
                    setCourse({
                      ...course,
                      repeatIntervalWeeks: Number(event.target.value),
                    })
                  }
                >
                  <option value="1">Every week</option>
                  <option value="2">Every 2 weeks</option>
                  <option value="3">Every 3 weeks</option>
                  <option value="4">Every 4 weeks</option>
                </select>
              </label>
            </div>
            <LessonTypeFields value={course} setValue={setCourse} />
            <div className="form-row">
              <label>
                Duration (minutes)
                <input
                  type="number"
                  min="30"
                  max="240"
                  value={course.durationMinutes}
                  onChange={(event) =>
                    setCourse({
                      ...course,
                      durationMinutes: Number(event.target.value),
                    })
                  }
                />
              </label>
              <label>
                Price per session (₾)
                <input
                  type="number"
                  min="0"
                  value={course.price}
                  onChange={(event) =>
                    setCourse({ ...course, price: Number(event.target.value) })
                  }
                />
              </label>
            </div>
            <div className="course-generation-note">
              <Repeat2 /> Sessions repeat on the weekday of the first session
              until the selected end date.
            </div>
            <button className="button">
              Create course and generate sessions
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

function ScheduleSection({
  title,
  description,
  actionLabel,
  action,
  children,
}) {
  return (
    <section className="dashboard-card">
      <div className="card-heading">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <button className="button button-small" onClick={action}>
          <Plus size={16} /> {actionLabel}
        </button>
      </div>
      {children}
    </section>
  );
}

function SubjectSelect({ value, subjects, onChange }) {
  return (
    <label>
      Subject
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
      >
        {subjects.map((subject) => (
          <option key={subject}>{subject}</option>
        ))}
      </select>
    </label>
  );
}

function LessonTypeFields({ value, setValue }) {
  return (
    <div className="form-row">
      <label>
        Format
        <select
          value={value.type}
          onChange={(event) =>
            setValue({
              ...value,
              type: event.target.value,
              capacity: event.target.value === "individual" ? 1 : 4,
            })
          }
        >
          <option value="individual">Individual</option>
          <option value="group">Group</option>
        </select>
      </label>
      <label>
        Places
        <input
          type="number"
          min="2"
          max="20"
          disabled={value.type === "individual"}
          value={value.capacity}
          onChange={(event) =>
            setValue({ ...value, capacity: Number(event.target.value) })
          }
        />
      </label>
    </div>
  );
}

function Roster({ students = [], capacity }) {
  return (
    <div className="roster-summary">
      <span>
        <Users size={15} /> {students.length}/{capacity}
      </span>
      {students.length ? (
        <div className="member-links">
          {students.map((student) => (
            <Link to={`/students/${student.id}`} key={student.id}>
              {student.name}
            </Link>
          ))}
        </div>
      ) : (
        <small>No students enrolled</small>
      )}
    </div>
  );
}

function ProfileValue({ label, value }) {
  return (
    <div>
      <small>{label}</small>
      <strong>{value || "Not added"}</strong>
    </div>
  );
}

function Stat({ icon, value, label }) {
  return (
    <article className="stat-card">
      <span>{icon}</span>
      <div>
        <strong>{value}</strong>
        <small>{label}</small>
      </div>
    </article>
  );
}

function Status({ value }) {
  return <span className={`status status-${value}`}>{value}</span>;
}

function Empty({ icon, title, text, action }) {
  return (
    <div className="empty-state small">
      {icon}
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

function Modal({ title, close, children, wide }) {
  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div
        className={wide ? "modal modal-wide" : "modal"}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <h2>{title}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
