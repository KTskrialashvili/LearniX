import { Filter, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import TutorCard from "../components/TutorCard";
import { api } from "../lib/api";

export default function Tutors() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [subjectGroups, setSubjectGroups] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    level: searchParams.get("level") || "",
    subject: searchParams.get("subject") || "",
    minRating: "",
    maxPrice: "120",
    sort: "rating",
  });

  useEffect(() => {
    api("/subjects").then((data) => setSubjectGroups(data.groups));
  }, []);
  useEffect(() => {
    setLoading(true);
    const query = new URLSearchParams(
      Object.entries(filters).filter(([, value]) => value),
    ).toString();
    api(`/tutors?${query}`)
      .then((data) => setTutors(data.tutors))
      .finally(() => setLoading(false));
    const visibleParams = {};
    if (filters.level) visibleParams.level = filters.level;
    if (filters.subject) visibleParams.subject = filters.subject;
    setSearchParams(visibleParams, { replace: true });
  }, [filters, setSearchParams]);

  const update = (key) => (event) =>
    setFilters((current) => ({ ...current, [key]: event.target.value }));
  const chooseLevel = (level) =>
    setFilters((current) => {
      const group = subjectGroups.find((item) => item.key === level);
      const keepSubject = !level || group?.subjects.includes(current.subject);
      return { ...current, level, subject: keepSubject ? current.subject : "" };
    });
  const visibleGroups = filters.level
    ? subjectGroups.filter((group) => group.key === filters.level)
    : subjectGroups;

  return (
    <div className="page-section">
      <div className="container">
        <div className="directory-heading">
          <div className="page-title">
            <span className="eyebrow">Tutor directory</span>
            <h1>Find your next tutor.</h1>
            <p>
              Start with your learning level, then choose the exact subject you
              need.
            </p>
          </div>
          <div className="level-switch" aria-label="Choose subject level">
            <button
              className={!filters.level ? "active" : ""}
              onClick={() => chooseLevel("")}
            >
              All levels
            </button>
            <button
              className={filters.level === "school" ? "active" : ""}
              onClick={() => chooseLevel("school")}
            >
              School subjects
            </button>
            <button
              className={filters.level === "advanced" ? "active" : ""}
              onClick={() => chooseLevel("advanced")}
            >
              University & advanced
            </button>
          </div>
        </div>
        <div className="directory-layout">
          <aside className="filter-panel">
            <div className="filter-title">
              <SlidersHorizontal size={18} />
              <strong>Filters</strong>
              <button
                onClick={() =>
                  setFilters({
                    level: "",
                    subject: "",
                    minRating: "",
                    maxPrice: "120",
                    sort: "rating",
                  })
                }
              >
                Reset
              </button>
            </div>
            <label>
              Subject
              <select value={filters.subject} onChange={update("subject")}>
                <option value="">
                  All{" "}
                  {filters.level
                    ? filters.level === "school"
                      ? "school subjects"
                      : "advanced subjects"
                    : "subjects"}
                </option>
                {visibleGroups.map((group) => (
                  <optgroup label={group.label} key={group.key}>
                    {group.subjects.map((subject) => (
                      <option key={subject}>{subject}</option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label>
              Minimum rating
              <select value={filters.minRating} onChange={update("minRating")}>
                <option value="">Any rating</option>
                <option value="8">8 or higher</option>
                <option value="9">9 or higher</option>
              </select>
            </label>
            <label>
              Maximum hourly price <strong>₾{filters.maxPrice}</strong>
              <input
                type="range"
                min="20"
                max="150"
                step="10"
                value={filters.maxPrice}
                onChange={update("maxPrice")}
              />
            </label>
            <div className="filter-hint">
              <Filter size={17} />
              <span>Filters update the results immediately.</span>
            </div>
          </aside>
          <div className="directory-results">
            <div className="results-toolbar">
              <span>
                {loading ? "Searching…" : `${tutors.length} tutors found`}
              </span>
              <label>
                Sort by
                <select value={filters.sort} onChange={update("sort")}>
                  <option value="rating">Best rated</option>
                  <option value="price">Lowest price</option>
                  <option value="experience">Most experienced</option>
                </select>
              </label>
            </div>
            {loading ? (
              <div className="loading-card">
                <Search />
                Finding tutors…
              </div>
            ) : tutors.length ? (
              <div className="tutor-list">
                {tutors.map((tutor) => (
                  <TutorCard tutor={tutor} key={tutor.id} />
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <Search />
                <h3>No tutors match these filters</h3>
                <p>
                  Try choosing another subject or increasing the maximum price.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
