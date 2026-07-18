export default function Avatar({
  name = "Tutor",
  color = "#5f6cf8",
  size = "large",
}) {
  const initials = name
    .split(" ")
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  return (
    <div
      className={`avatar avatar-${size}`}
      style={{ "--avatar-color": color }}
      aria-label={name}
    >
      {initials}
    </div>
  );
}
