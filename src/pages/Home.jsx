import {
  ArrowRight,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  School,
  Search,
  Sparkles,
  Star,
  Target,
  University,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import TutorCard from "../components/TutorCard";
import { api } from "../lib/api";

export default function Home() {
  const [subject, setSubject] = useState("");
  const [subjectGroups, setSubjectGroups] = useState([]);
  const [tutors, setTutors] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([api("/subjects"), api("/tutors")])
      .then(([subjectData, tutorData]) => {
        setSubjectGroups(subjectData.groups);
        setTutors(tutorData.tutors.slice(0, 3));
      })
      .catch(() => {});
  }, []);

  const search = (event) => {
    event.preventDefault();
    navigate(
      `/tutors${subject ? `?subject=${encodeURIComponent(subject)}` : ""}`,
    );
  };

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">
              <span /> Personal learning, real progress
            </span>
            <h1>
              Find the tutor who makes it <em>click.</em>
            </h1>
            <p>
              Learn at your pace with experienced tutors for university
              subjects, languages and practical skills.
            </p>
            <form className="hero-search" onSubmit={search}>
              <Search size={20} />
              <select
                value={subject}
                onChange={(event) => setSubject(event.target.value)}
                aria-label="Choose a subject"
              >
                <option value="">What do you want to learn?</option>
                {subjectGroups.map((group) => (
                  <optgroup label={group.label} key={group.key}>
                    {group.subjects.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <button className="button" type="submit">
                Find a tutor
              </button>
            </form>
            <div className="hero-proof">
              <div className="proof-avatars">
                <span>ER</span>
                <span>DK</span>
                <span>SM</span>
              </div>
              <div>
                <span className="stars">★★★★★</span>
                <strong> 9.2/10</strong>
                <small> average tutor rating</small>
              </div>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="study-board">
              <div className="board-top">
                <span />
                <span />
                <span />
              </div>
              <div className="formula">f(x) = x² + 3x</div>
              <div className="graph">
                <span className="axis-x" />
                <span className="axis-y" />
                <i />
                <b />
              </div>
              <div className="board-note">
                Small steps.
                <br />
                <strong>Clear progress.</strong>
              </div>
            </div>
            <div className="floating-card lesson-float">
              <span className="icon-bubble">
                <BookOpenCheck />
              </span>
              <div>
                <strong>Next lesson</strong>
                <small>Physics · Fri, 18:00</small>
              </div>
            </div>
            <div className="floating-card rating-float">
              <Star size={18} fill="currentColor" />
              <strong>9.8</strong>
              <span>Top rated</span>
            </div>
            <div className="doodle doodle-one">+</div>
            <div className="doodle doodle-two">π</div>
          </div>
        </div>
      </section>

      <section className="level-section">
        <div className="container level-grid">
          <div className="level-intro">
            <span className="eyebrow">Choose your level</span>
            <h2>Start where you are.</h2>
            <p>
              Explore everyday school subjects or move directly to specialized
              university topics.
            </p>
          </div>
          {subjectGroups.map((group) => (
            <article
              className={`level-card level-${group.key}`}
              key={group.key}
            >
              <div className="level-card-top">
                <span className="level-icon">
                  {group.key === "school" ? <School /> : <University />}
                </span>
                <div>
                  <small>
                    {group.key === "school"
                      ? "Build strong foundations"
                      : "Go deeper"}
                  </small>
                  <h3>{group.label}</h3>
                </div>
                <Link
                  to={`/tutors?level=${group.key}`}
                  aria-label={`Browse ${group.label}`}
                >
                  <ArrowRight />
                </Link>
              </div>
              <div className="level-subjects">
                {group.subjects.slice(0, 5).map((item) => (
                  <Link
                    to={`/tutors?level=${group.key}&subject=${encodeURIComponent(item)}`}
                    key={item}
                  >
                    {item}
                  </Link>
                ))}
                <Link
                  className="more-subjects"
                  to={`/tutors?level=${group.key}`}
                >
                  +{Math.max(group.subjects.length - 5, 0)} more
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section container">
        <div className="section-heading split-heading">
          <div>
            <span className="eyebrow">Recommended tutors</span>
            <h2>Learn from people who care.</h2>
          </div>
          <Link className="text-link" to="/tutors">
            Browse all tutors <ArrowRight size={17} />
          </Link>
        </div>
        <div className="tutor-list featured-list">
          {tutors.map((tutor) => (
            <TutorCard tutor={tutor} key={tutor.id} />
          ))}
        </div>
      </section>

      <section className="how-section">
        <div className="container journey-shell">
          <div className="journey-heading">
            <span className="journey-spark">
              <Sparkles />
            </span>
            <span className="eyebrow eyebrow-light">Simple by design</span>
            <h2>Your next breakthrough is only three steps away.</h2>
            <p>
              No complicated booking process. Choose the right expert, request a
              time and start learning with a clear plan.
            </p>
            <div className="journey-result">
              <Target />
              <span>
                <strong>One clear goal</strong>
                <small>A tutor matched to the level you actually need</small>
              </span>
            </div>
          </div>
          <div className="steps-grid">
            <article>
              <span className="step-number">01</span>
              <div className="step-icon">
                <Search />
              </div>
              <div>
                <small>Discover</small>
                <h3>Find your match</h3>
                <p>
                  Compare tutors by subject, level, experience, rating and
                  price.
                </p>
              </div>
              <span className="step-check">
                <CheckCircle2 />
              </span>
            </article>
            <article>
              <span className="step-number">02</span>
              <div className="step-icon">
                <CalendarCheck2 />
              </div>
              <div>
                <small>Connect</small>
                <h3>Request a lesson</h3>
                <p>
                  Pick an individual or group time that works with your
                  schedule.
                </p>
              </div>
              <span className="step-check">
                <CheckCircle2 />
              </span>
            </article>
            <article>
              <span className="step-number">03</span>
              <div className="step-icon">
                <Users />
              </div>
              <div>
                <small>Progress</small>
                <h3>Learn and grow</h3>
                <p>
                  Meet your tutor, build confidence and share feedback
                  afterwards.
                </p>
              </div>
              <span className="step-check">
                <CheckCircle2 />
              </span>
            </article>
          </div>
        </div>
      </section>

      <section className="section container">
        <div className="tutor-cta">
          <div>
            <span className="eyebrow eyebrow-light">For tutors</span>
            <h2>
              Teach what you know.
              <br />
              Help someone grow.
            </h2>
            <p>
              Create your profile, plan lessons and manage student requests in
              one place.
            </p>
            <Link className="button button-light" to="/register?role=tutor">
              Become a tutor <ArrowRight size={17} />
            </Link>
          </div>
          <div className="cta-list">
            <span>
              <CheckCircle2 /> Set your subjects and hourly price
            </span>
            <span>
              <CheckCircle2 /> Offer individual or group lessons
            </span>
            <span>
              <CheckCircle2 /> Build trust through student reviews
            </span>
          </div>
        </div>
      </section>
    </>
  );
}
