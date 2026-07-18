export const SUBJECT_GROUPS = [
  {
    key: "school",
    label: "School subjects",
    subjects: [
      "Mathematics",
      "Physics",
      "Chemistry",
      "Biology",
      "Georgian Language & Literature",
      "English",
      "History",
      "Geography",
      "Computer Science",
    ],
  },
  {
    key: "advanced",
    label: "University & advanced",
    subjects: [
      "Calculus",
      "Linear Algebra",
      "Statistics",
      "Programming",
      "Data Structures",
      "Mechanics",
      "Organic Chemistry",
      "Economics",
      "Academic Writing",
      "Spanish",
    ],
  },
];

export function subjectLevel(subject) {
  return (
    SUBJECT_GROUPS.find((group) => group.subjects.includes(subject))?.label ||
    "Specialized subject"
  );
}
