import { ArrowRight, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import Avatar from "./Avatar";
import Rating from "./Rating";

export default function TutorCard({ tutor }) {
  return (
    <article className="tutor-card">
      <Avatar name={tutor.name} color={tutor.accent} />
      <div className="tutor-card-body">
        <div className="tutor-card-heading">
          <div>
            <h3>{tutor.name}</h3>
            <p>{tutor.headline}</p>
          </div>
          <Rating value={tutor.rating} count={tutor.reviewCount} />
        </div>
        <div className="chips">
          {tutor.subjects.map((subject) => (
            <span className="chip" key={subject}>
              {subject}
            </span>
          ))}
        </div>
        <p className="muted line-clamp">{tutor.bio}</p>
        <div className="tutor-card-footer">
          <span className="location">
            <MapPin size={15} />
            {tutor.location}
          </span>
          <span>
            <strong>₾{tutor.price}</strong> / hour
          </span>
          <Link className="text-link" to={`/tutors/${tutor.id}`}>
            View profile <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}
