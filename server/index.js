import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { allowRoles, authenticate } from "./auth.js";
import { requireData, supabaseForToken, supabasePublic } from "./supabase.js";

const app = express();
const port = Number(process.env.PORT) || 4000;
const rootDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

app.use(express.json({ limit: "200kb" }));

const required = (value) =>
  typeof value === "string" && value.trim().length > 0;
const average = (items) =>
  items.length
    ? items.reduce((sum, item) => sum + Number(item.rating), 0) / items.length
    : 0;

function registrationErrorResponse(error) {
  const message = String(error?.message || "");

  if (error?.status === 429 || /rate limit/i.test(message)) {
    return {
      status: 429,
      message:
        "Too many confirmation emails were requested. Please wait before trying again. If the account was already created, do not register it again.",
    };
  }

  if (/not authorized/i.test(message)) {
    return {
      status: 400,
      message:
        "This Supabase project cannot send a confirmation message to that address. Use an email you can access and check the project's email authentication settings.",
    };
  }

  return { status: error?.status || 400, message };
}

function publicUser(profile, email) {
  return {
    id: profile.id,
    name: profile.name,
    email,
    role: profile.role,
    profileComplete: Boolean(profile.profile_completed_at),
  };
}

function lessonDateTime(startsAt) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Tbilisi",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(new Date(startsAt))
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );

  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    time: `${parts.hour}:${parts.minute}`,
  };
}

function lessonView(lesson, subjectName, enrollmentCount = 0) {
  const { date, time } = lessonDateTime(lesson.starts_at);
  return {
    id: lesson.id,
    tutorId: lesson.tutor_id,
    subjectId: lesson.subject_id,
    subject: subjectName || "Subject",
    date,
    time,
    startsAt: lesson.starts_at,
    durationMinutes: lesson.duration_minutes,
    type: lesson.lesson_type,
    capacity: lesson.capacity,
    status: lesson.status,
    courseId: lesson.course_id || null,
    occurrenceNumber: lesson.occurrence_number || null,
    studentIds: Array(enrollmentCount).fill(null),
    enrolledCount: enrollmentCount,
    createdAt: lesson.created_at,
  };
}

function courseView(course, subjectName, enrollmentCount = 0) {
  const { date, time } = lessonDateTime(course.first_starts_at);
  return {
    id: course.id,
    tutorId: course.tutor_id,
    subjectId: course.subject_id,
    subject: subjectName || "Subject",
    title: course.title,
    description: course.description,
    firstDate: date,
    time,
    firstStartsAt: course.first_starts_at,
    endsOn: course.ends_on,
    repeatIntervalWeeks: course.repeat_interval_weeks,
    durationMinutes: course.duration_minutes,
    type: course.lesson_type,
    capacity: course.capacity,
    price: Number(course.price_per_session),
    status: course.status,
    studentIds: Array(enrollmentCount).fill(null),
    enrolledCount: enrollmentCount,
    createdAt: course.created_at,
  };
}

function studentProfileView(account, profile) {
  return {
    id: account.id,
    name: account.name,
    age: profile?.age || "",
    educationLevel: profile?.education_level || "school",
    institution: profile?.institution || "",
    gradeOrYear: profile?.grade_or_year || "",
    learningGoals: profile?.learning_goals || "",
    interests: profile?.interests || "",
    about: profile?.about || "",
    complete: Boolean(profile),
  };
}

async function loadTutorDirectory(client = supabasePublic) {
  const [
    profiles,
    tutorProfiles,
    subjects,
    tutorSubjects,
    languages,
    lessons,
    reviews,
  ] = await Promise.all([
    requireData(client.from("profiles").select("id, name, role")),
    requireData(client.from("tutor_profiles").select("*")),
    requireData(client.from("subjects").select("id, name, slug, category")),
    requireData(client.from("tutor_subjects").select("tutor_id, subject_id")),
    requireData(client.from("tutor_languages").select("tutor_id, language")),
    requireData(client.from("lessons").select("id, tutor_id")),
    requireData(client.from("reviews").select("*")),
  ]);

  const profilesById = new Map(
    profiles.map((profile) => [profile.id, profile]),
  );
  const subjectsById = new Map(
    subjects.map((subject) => [subject.id, subject]),
  );
  const lessonTutorById = new Map(
    lessons.map((lesson) => [lesson.id, lesson.tutor_id]),
  );

  return tutorProfiles.map((profile) => {
    const account = profilesById.get(profile.user_id);
    const profileSubjects = tutorSubjects
      .filter((item) => item.tutor_id === profile.id)
      .map((item) => subjectsById.get(item.subject_id))
      .filter(Boolean);
    const tutorReviews = reviews.filter(
      (review) =>
        review.tutor_id === profile.id ||
        lessonTutorById.get(review.lesson_id) === profile.id,
    );

    return {
      id: profile.id,
      userId: profile.user_id,
      name: account?.name || "Tutor",
      headline: profile.headline,
      bio: profile.bio,
      qualification: profile.qualification,
      experienceYears: profile.experience_years,
      subjects: profileSubjects.map((subject) => subject.name),
      subjectDetails: profileSubjects,
      price: Number(profile.price_per_hour),
      currency: profile.currency,
      location: profile.location,
      languages: languages
        .filter((item) => item.tutor_id === profile.id)
        .map((item) => item.language),
      accent: profile.accent_color,
      rating: Number(average(tutorReviews).toFixed(1)),
      reviewCount: tutorReviews.length,
      createdAt: profile.created_at,
    };
  });
}

app.get("/api/health", async (_req, res, next) => {
  try {
    const { error } = await supabasePublic
      .from("subjects")
      .select("id")
      .limit(1);
    if (error) throw error;
    res.json({ status: "ok", storage: "supabase" });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/register", async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    if (!required(name) || !required(email) || !required(password)) {
      return res
        .status(400)
        .json({ message: "Name, email and password are required." });
    }
    if (!["student", "tutor"].includes(role)) {
      return res.status(400).json({ message: "Choose a valid account type." });
    }
    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    const { data, error } = await supabasePublic.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: { data: { name: name.trim(), role } },
    });
    if (error) {
      const response = registrationErrorResponse(error);
      return res.status(response.status).json({ message: response.message });
    }

    if (!data.session) {
      return res.status(201).json({
        requiresEmailConfirmation: true,
        message:
          "Account created. Check your email and confirm it before signing in. The request has already been sent, so you do not need to register again.",
      });
    }

    const client = supabaseForToken(data.session.access_token);
    const profile = await requireData(
      client
        .from("profiles")
        .select("id, name, role, profile_completed_at")
        .eq("id", data.user.id)
        .single(),
    );

    res.status(201).json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: publicUser(profile, data.user.email),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/login", async (req, res, next) => {
  try {
    const { data, error } = await supabasePublic.auth.signInWithPassword({
      email: String(req.body.email || "")
        .trim()
        .toLowerCase(),
      password: String(req.body.password || ""),
    });
    if (error) return res.status(401).json({ message: error.message });

    const client = supabaseForToken(data.session.access_token);
    const profile = await requireData(
      client
        .from("profiles")
        .select("id, name, role, profile_completed_at")
        .eq("id", data.user.id)
        .single(),
    );

    res.json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: publicUser(profile, data.user.email),
    });
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/refresh", async (req, res, next) => {
  try {
    const refreshToken = String(req.body.refreshToken || "");
    if (!refreshToken) {
      return res.status(401).json({ message: "Your session has expired." });
    }
    const { data, error } = await supabasePublic.auth.refreshSession({
      refresh_token: refreshToken,
    });
    if (error || !data.session || !data.user) {
      return res
        .status(401)
        .json({ message: "Your session has expired. Please sign in again." });
    }
    const client = supabaseForToken(data.session.access_token);
    const profile = await requireData(
      client
        .from("profiles")
        .select("id, name, role, profile_completed_at")
        .eq("id", data.user.id)
        .single(),
    );
    res.json({
      token: data.session.access_token,
      refreshToken: data.session.refresh_token,
      expiresAt: data.session.expires_at,
      user: publicUser(profile, data.user.email),
    });
  } catch (error) {
    next(error);
  }
});

app.get("/api/auth/me", authenticate, (req, res) => {
  res.json({ user: req.user });
});

app.get("/api/subjects", async (_req, res, next) => {
  try {
    const subjects = await requireData(
      supabasePublic
        .from("subjects")
        .select("id, name, slug, category, parent_subject_id")
        .order("name"),
    );

    const groups = [
      {
        key: "school",
        label: "School subjects",
        description: "Core subjects taught at primary and secondary school",
      },
      {
        key: "advanced",
        label: "University & advanced",
        description:
          "Specialized topics for university study and exam preparation",
      },
    ].map((group) => ({
      ...group,
      subjects: subjects
        .filter((subject) => subject.category === group.key)
        .map((subject) => subject.name),
    }));

    res.json({ groups, subjects: groups.flatMap((group) => group.subjects) });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tutors", async (req, res, next) => {
  try {
    let tutors = await loadTutorDirectory();
    const subject = String(req.query.subject || "").toLowerCase();
    const minimumRating = Number(req.query.minRating) || 0;
    const maximumPrice = Number(req.query.maxPrice) || Infinity;

    if (subject) {
      tutors = tutors.filter((tutor) =>
        tutor.subjects.some((item) => item.toLowerCase() === subject),
      );
    } else if (["school", "advanced"].includes(req.query.level)) {
      tutors = tutors.filter((tutor) =>
        tutor.subjectDetails.some((item) => item.category === req.query.level),
      );
    }

    tutors = tutors.filter(
      (tutor) => tutor.rating >= minimumRating && tutor.price <= maximumPrice,
    );

    if (req.query.sort === "price") {
      tutors.sort((a, b) => a.price - b.price);
    } else if (req.query.sort === "experience") {
      tutors.sort((a, b) => b.experienceYears - a.experienceYears);
    } else {
      tutors.sort(
        (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      );
    }

    res.json({ tutors });
  } catch (error) {
    next(error);
  }
});

app.get("/api/tutors/:id", async (req, res, next) => {
  try {
    const tutorId = Number(req.params.id);
    const tutors = await loadTutorDirectory();
    const tutor = tutors.find((item) => item.id === tutorId);
    if (!tutor) return res.status(404).json({ message: "Tutor not found." });

    const [
      subjects,
      lessons,
      courses,
      reviews,
      profiles,
      enrollmentCounts,
      courseEnrollmentCounts,
    ] = await Promise.all([
      requireData(supabasePublic.from("subjects").select("id, name")),
      requireData(
        supabasePublic
          .from("lessons")
          .select("*")
          .eq("tutor_id", tutorId)
          .is("course_id", null)
          .eq("status", "scheduled")
          .gte("starts_at", new Date().toISOString())
          .order("starts_at"),
      ),
      requireData(
        supabasePublic
          .from("courses")
          .select("*")
          .eq("tutor_id", tutorId)
          .eq("status", "scheduled")
          .gte("ends_on", new Date().toISOString().slice(0, 10))
          .order("first_starts_at"),
      ),
      requireData(supabasePublic.from("reviews").select("*")),
      requireData(supabasePublic.from("profiles").select("id, name")),
      requireData(supabasePublic.rpc("get_lesson_enrollment_counts")),
      requireData(supabasePublic.rpc("get_course_enrollment_counts")),
    ]);
    const subjectsById = new Map(subjects.map((item) => [item.id, item.name]));
    const profilesById = new Map(profiles.map((item) => [item.id, item.name]));
    const enrollmentCountByLessonId = new Map(
      enrollmentCounts.map((item) => [item.lesson_id, item.enrollment_count]),
    );
    const enrollmentCountByCourseId = new Map(
      courseEnrollmentCounts.map((item) => [
        item.course_id,
        item.enrollment_count,
      ]),
    );
    const visibleLessonIds = new Set(lessons.map((lesson) => lesson.id));
    const publicReviews = reviews
      .filter(
        (review) =>
          review.tutor_id === tutorId || visibleLessonIds.has(review.lesson_id),
      )
      .map((review) => ({
        id: review.id,
        lessonId: review.lesson_id,
        tutorId,
        studentId: review.student_id,
        studentName: profilesById.get(review.student_id) || "Student",
        rating: review.rating,
        comment: review.comment,
        createdAt: review.created_at,
      }));

    res.json({
      tutor,
      reviews: publicReviews,
      lessons: lessons.map((lesson) =>
        lessonView(
          lesson,
          subjectsById.get(lesson.subject_id),
          enrollmentCountByLessonId.get(lesson.id) || 0,
        ),
      ),
      courses: courses.map((course) =>
        courseView(
          course,
          subjectsById.get(course.subject_id),
          enrollmentCountByCourseId.get(course.id) || 0,
        ),
      ),
    });
  } catch (error) {
    next(error);
  }
});

app.put(
  "/api/tutors/me",
  authenticate,
  allowRoles("tutor"),
  async (req, res, next) => {
    try {
      const client = req.supabase;
      const tutor = await requireData(
        client
          .from("tutor_profiles")
          .select("*")
          .eq("user_id", req.user.id)
          .single(),
      );
      const input = req.body;

      const updatedTutor = await requireData(
        client
          .from("tutor_profiles")
          .update({
            headline: String(input.headline || "").trim(),
            bio: String(input.bio || "").trim(),
            qualification: String(input.qualification || "").trim(),
            experience_years: Math.max(0, Number(input.experienceYears) || 0),
            price_per_hour: Math.max(0, Number(input.price) || 0),
            location: String(input.location || "Online").trim(),
          })
          .eq("id", tutor.id)
          .select()
          .single(),
      );

      if (Array.isArray(input.languages)) {
        await requireData(
          client.from("tutor_languages").delete().eq("tutor_id", tutor.id),
        );
        const languageRows = input.languages
          .map((language) => String(language).trim())
          .filter(Boolean)
          .map((language) => ({ tutor_id: tutor.id, language }));
        if (languageRows.length) {
          await requireData(
            client.from("tutor_languages").insert(languageRows),
          );
        }
      }

      if (Array.isArray(input.subjects)) {
        const selectedSubjects = await requireData(
          client.from("subjects").select("id, name").in("name", input.subjects),
        );
        const existing = await requireData(
          client
            .from("tutor_subjects")
            .select("subject_id")
            .eq("tutor_id", tutor.id),
        );
        const selectedIds = new Set(selectedSubjects.map((item) => item.id));
        const existingIds = new Set(existing.map((item) => item.subject_id));

        const removable = [...existingIds].filter((id) => !selectedIds.has(id));
        if (removable.length) {
          await requireData(
            client
              .from("tutor_subjects")
              .delete()
              .eq("tutor_id", tutor.id)
              .in("subject_id", removable),
          );
        }
        const additions = [...selectedIds]
          .filter((id) => !existingIds.has(id))
          .map((subjectId) => ({ tutor_id: tutor.id, subject_id: subjectId }));
        if (additions.length) {
          await requireData(client.from("tutor_subjects").insert(additions));
        }
      }

      await requireData(
        client
          .from("profiles")
          .update({ profile_completed_at: new Date().toISOString() })
          .eq("id", req.user.id),
      );

      res.json({
        tutor: updatedTutor,
        profileComplete: true,
        message: "Profile updated.",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/students/:id", authenticate, async (req, res, next) => {
  try {
    const studentId = String(req.params.id);
    if (req.user.role === "student" && req.user.id !== studentId) {
      return res.status(403).json({
        message: "Students can view only their own student profile.",
      });
    }
    if (req.user.role === "tutor") {
      const canView = await requireData(
        req.supabase.rpc("can_view_student_profile", {
          target_student_id: studentId,
        }),
      );
      if (!canView) {
        return res.status(403).json({
          message:
            "You can view this student only after they request or join one of your lessons or courses.",
        });
      }
    }

    const account = await requireData(
      req.supabase
        .from("profiles")
        .select("id, name, role")
        .eq("id", studentId)
        .eq("role", "student")
        .single(),
    );
    const profile = await requireData(
      req.supabase
        .from("student_profiles")
        .select("*")
        .eq("user_id", studentId)
        .maybeSingle(),
    );

    res.json({ student: studentProfileView(account, profile) });
  } catch (error) {
    if (error.code === "PGRST116" || error.code === "42501") {
      return res.status(403).json({
        message:
          "You can view this student only after they request or join one of your lessons or courses.",
      });
    }
    next(error);
  }
});

app.put(
  "/api/students/me",
  authenticate,
  allowRoles("student"),
  async (req, res, next) => {
    try {
      const input = req.body;
      const age = Number(input.age);
      const educationLevel = String(input.educationLevel || "school");
      if (!Number.isInteger(age) || age < 5 || age > 100) {
        return res.status(400).json({
          message: "Enter an age between 5 and 100.",
        });
      }
      if (
        !["school", "university", "graduate", "professional", "other"].includes(
          educationLevel,
        )
      ) {
        return res.status(400).json({ message: "Choose an education level." });
      }

      const profile = await requireData(
        req.supabase
          .from("student_profiles")
          .upsert(
            {
              user_id: req.user.id,
              age,
              education_level: educationLevel,
              institution: String(input.institution || "").trim(),
              grade_or_year: String(input.gradeOrYear || "").trim(),
              learning_goals: String(input.learningGoals || "").trim(),
              interests: String(input.interests || "").trim(),
              about: String(input.about || "").trim(),
              updated_at: new Date().toISOString(),
            },
            { onConflict: "user_id" },
          )
          .select()
          .single(),
      );
      await requireData(
        req.supabase
          .from("profiles")
          .update({ profile_completed_at: new Date().toISOString() })
          .eq("id", req.user.id),
      );
      const account = { id: req.user.id, name: req.user.name };
      res.json({
        student: studentProfileView(account, profile),
        profileComplete: true,
        message: "Student profile saved.",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/lessons",
  authenticate,
  allowRoles("tutor"),
  async (req, res, next) => {
    try {
      const client = req.supabase;
      const { subject, date, time, type } = req.body;
      if (
        !required(subject) ||
        !required(date) ||
        !required(time) ||
        !["individual", "group"].includes(type)
      ) {
        return res.status(400).json({ message: "Complete all lesson fields." });
      }

      const [tutor, selectedSubject] = await Promise.all([
        requireData(
          client
            .from("tutor_profiles")
            .select("id")
            .eq("user_id", req.user.id)
            .single(),
        ),
        requireData(
          client
            .from("subjects")
            .select("id, name")
            .eq("name", subject)
            .single(),
        ),
      ]);
      const capacity =
        type === "individual" ? 1 : Math.max(2, Number(req.body.capacity) || 2);
      const startsAt = new Date(`${date}T${time}:00+04:00`);
      if (Number.isNaN(startsAt.getTime())) {
        return res
          .status(400)
          .json({ message: "Choose a valid date and time." });
      }

      const lesson = await requireData(
        client
          .from("lessons")
          .insert({
            tutor_id: tutor.id,
            subject_id: selectedSubject.id,
            starts_at: startsAt.toISOString(),
            duration_minutes: Number(req.body.durationMinutes) || 60,
            lesson_type: type,
            capacity,
          })
          .select()
          .single(),
      );
      res.status(201).json({
        lesson: lessonView(lesson, selectedSubject.name),
        message: "Lesson added.",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/courses",
  authenticate,
  allowRoles("tutor"),
  async (req, res, next) => {
    try {
      const client = req.supabase;
      const { title, description, subject, startDate, endDate, time, type } =
        req.body;
      const repeatIntervalWeeks = Number(req.body.repeatIntervalWeeks) || 1;
      if (
        !required(title) ||
        !required(subject) ||
        !required(startDate) ||
        !required(endDate) ||
        !required(time) ||
        !["individual", "group"].includes(type) ||
        !Number.isInteger(repeatIntervalWeeks) ||
        repeatIntervalWeeks < 1 ||
        repeatIntervalWeeks > 4
      ) {
        return res.status(400).json({
          message: "Complete the recurring course details.",
        });
      }

      const startsAt = new Date(`${startDate}T${time}:00+04:00`);
      const finalStartsAt = new Date(`${endDate}T23:59:59+04:00`);
      if (
        Number.isNaN(startsAt.getTime()) ||
        Number.isNaN(finalStartsAt.getTime()) ||
        finalStartsAt < startsAt
      ) {
        return res.status(400).json({
          message: "Choose a valid course start and end date.",
        });
      }
      if (finalStartsAt - startsAt > 366 * 24 * 60 * 60 * 1000) {
        return res.status(400).json({
          message: "A course can generate at most one year of sessions.",
        });
      }

      const [tutor, selectedSubject] = await Promise.all([
        requireData(
          client
            .from("tutor_profiles")
            .select("id, price_per_hour")
            .eq("user_id", req.user.id)
            .single(),
        ),
        requireData(
          client
            .from("subjects")
            .select("id, name")
            .eq("name", subject)
            .single(),
        ),
      ]);
      const capacity =
        type === "individual" ? 1 : Math.max(2, Number(req.body.capacity) || 2);
      const durationMinutes = Math.min(
        240,
        Math.max(30, Number(req.body.durationMinutes) || 60),
      );
      const price = Math.max(
        0,
        Number(req.body.price) || Number(tutor.price_per_hour) || 0,
      );

      const course = await requireData(
        client
          .from("courses")
          .insert({
            tutor_id: tutor.id,
            subject_id: selectedSubject.id,
            title: title.trim(),
            description: String(description || "").trim(),
            first_starts_at: startsAt.toISOString(),
            ends_on: endDate,
            repeat_interval_weeks: repeatIntervalWeeks,
            duration_minutes: durationMinutes,
            lesson_type: type,
            capacity,
            price_per_session: price,
          })
          .select()
          .single(),
      );

      const occurrences = [];
      const step = repeatIntervalWeeks * 7 * 24 * 60 * 60 * 1000;
      for (
        let occurrenceTime = startsAt.getTime(), number = 1;
        occurrenceTime <= finalStartsAt.getTime() && number <= 60;
        occurrenceTime += step, number += 1
      ) {
        occurrences.push({
          tutor_id: tutor.id,
          subject_id: selectedSubject.id,
          starts_at: new Date(occurrenceTime).toISOString(),
          duration_minutes: durationMinutes,
          lesson_type: type,
          capacity,
          course_id: course.id,
          occurrence_number: number,
        });
      }

      try {
        await requireData(client.from("lessons").insert(occurrences));
      } catch (error) {
        await client.from("courses").delete().eq("id", course.id);
        throw error;
      }

      res.status(201).json({
        course: courseView(course, selectedSubject.name),
        occurrenceCount: occurrences.length,
        message: `Course created with ${occurrences.length} repeating sessions.`,
      });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/course-requests",
  authenticate,
  allowRoles("student"),
  async (req, res, next) => {
    try {
      const courseId = Number(req.body.courseId);
      if (!Number.isInteger(courseId) || courseId < 1) {
        return res.status(400).json({ message: "Choose a valid course." });
      }
      const course = await requireData(
        req.supabase
          .from("courses")
          .select("id, status, ends_on")
          .eq("id", courseId)
          .single(),
      );
      if (
        course.status !== "scheduled" ||
        course.ends_on < new Date().toISOString().slice(0, 10)
      ) {
        return res.status(409).json({
          message: "This recurring course is no longer accepting requests.",
        });
      }
      const existingRequest = await requireData(
        req.supabase
          .from("course_requests")
          .select("id, status")
          .eq("course_id", courseId)
          .eq("student_id", req.user.id)
          .maybeSingle(),
      );
      if (existingRequest) {
        return res.status(409).json({
          message: `You already requested this course. Its status is ${existingRequest.status}.`,
        });
      }
      const request = await requireData(
        req.supabase
          .from("course_requests")
          .insert({
            course_id: courseId,
            student_id: req.user.id,
            message: String(req.body.message || "").trim(),
          })
          .select()
          .single(),
      );
      res.status(201).json({
        request,
        message: "Recurring course request sent.",
      });
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/course-requests/:id",
  authenticate,
  allowRoles("tutor"),
  async (req, res, next) => {
    try {
      const status = req.body.status;
      if (!["accepted", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid request status." });
      }
      await requireData(
        req.supabase.rpc("respond_to_course_request", {
          request_id: Number(req.params.id),
          response_status: status,
        }),
      );
      res.json({ message: `Course request ${status}.` });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/requests",
  authenticate,
  allowRoles("student"),
  async (req, res, next) => {
    try {
      const lessonId = Number(req.body.lessonId);
      if (!Number.isInteger(lessonId) || lessonId < 1) {
        return res.status(400).json({ message: "Choose a valid lesson." });
      }

      const lesson = await requireData(
        req.supabase
          .from("lessons")
          .select("id, status, starts_at")
          .eq("id", lessonId)
          .single(),
      );
      if (
        lesson.status !== "scheduled" ||
        new Date(lesson.starts_at) <= new Date()
      ) {
        return res
          .status(409)
          .json({ message: "This lesson is no longer available." });
      }

      const existingRequest = await requireData(
        req.supabase
          .from("lesson_requests")
          .select("id, status")
          .eq("lesson_id", lessonId)
          .eq("student_id", req.user.id)
          .maybeSingle(),
      );
      if (existingRequest) {
        return res.status(409).json({
          message: `You already sent a request for this lesson. Its status is ${existingRequest.status}.`,
        });
      }

      const request = await requireData(
        req.supabase
          .from("lesson_requests")
          .insert({
            lesson_id: lessonId,
            student_id: req.user.id,
            message: String(req.body.message || "").trim(),
          })
          .select()
          .single(),
      );
      res.status(201).json({ request, message: "Lesson request sent." });
    } catch (error) {
      next(error);
    }
  },
);

app.patch(
  "/api/requests/:id",
  authenticate,
  allowRoles("tutor"),
  async (req, res, next) => {
    try {
      const status = req.body.status;
      if (!["accepted", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Invalid request status." });
      }
      await requireData(
        req.supabase.rpc("respond_to_lesson_request", {
          request_id: Number(req.params.id),
          response_status: status,
        }),
      );
      res.json({ message: `Request ${status}.` });
    } catch (error) {
      next(error);
    }
  },
);

app.post(
  "/api/reviews",
  authenticate,
  allowRoles("student"),
  async (req, res, next) => {
    try {
      const rating = Number(req.body.rating);
      if (!Number.isInteger(rating) || rating < 1 || rating > 10) {
        return res
          .status(400)
          .json({ message: "Rating must be between 1 and 10." });
      }
      let lessonId = Number(req.body.lessonId);
      if (req.body.courseId) {
        const courseId = Number(req.body.courseId);
        const reviewableLesson = await requireData(
          req.supabase
            .from("lessons")
            .select("id")
            .eq("course_id", courseId)
            .lt("starts_at", new Date().toISOString())
            .order("starts_at")
            .limit(1)
            .maybeSingle(),
        );
        if (!reviewableLesson) {
          return res.status(409).json({
            message: "You can review a course after its first session.",
          });
        }
        lessonId = reviewableLesson.id;
      }
      if (!Number.isInteger(lessonId) || lessonId < 1) {
        return res.status(400).json({ message: "Choose a valid lesson." });
      }
      const review = await requireData(
        req.supabase
          .from("reviews")
          .insert({
            lesson_id: lessonId,
            student_id: req.user.id,
            rating,
            comment: String(req.body.comment || "").trim(),
          })
          .select()
          .single(),
      );
      res.status(201).json({ review, message: "Thank you for your review." });
    } catch (error) {
      next(error);
    }
  },
);

app.get("/api/dashboard", authenticate, async (req, res, next) => {
  try {
    const client = req.supabase;
    const [subjects, profiles] = await Promise.all([
      requireData(client.from("subjects").select("id, name")),
      requireData(client.from("profiles").select("id, name, role")),
    ]);
    const subjectsById = new Map(subjects.map((item) => [item.id, item.name]));
    const profilesById = new Map(profiles.map((item) => [item.id, item]));

    if (req.user.role === "student") {
      const [requests, courseRequests, reviews, studentProfile] =
        await Promise.all([
          requireData(
            client
              .from("lesson_requests")
              .select("*")
              .eq("student_id", req.user.id)
              .order("created_at", { ascending: false }),
          ),
          requireData(
            client
              .from("course_requests")
              .select("*")
              .eq("student_id", req.user.id)
              .order("created_at", { ascending: false }),
          ),
          requireData(
            client
              .from("reviews")
              .select("lesson_id, course_id")
              .eq("student_id", req.user.id),
          ),
          requireData(
            client
              .from("student_profiles")
              .select("*")
              .eq("user_id", req.user.id)
              .maybeSingle(),
          ),
        ]);
      const lessonIds = requests.map((request) => request.lesson_id);
      const lessons = lessonIds.length
        ? await requireData(
            client.from("lessons").select("*").in("id", lessonIds),
          )
        : [];
      const courseIds = courseRequests.map((request) => request.course_id);
      const courses = courseIds.length
        ? await requireData(
            client.from("courses").select("*").in("id", courseIds),
          )
        : [];
      const courseLessons = courseIds.length
        ? await requireData(
            client
              .from("lessons")
              .select("*")
              .in("course_id", courseIds)
              .order("starts_at"),
          )
        : [];
      const tutorIds = [
        ...new Set([
          ...lessons.map((lesson) => lesson.tutor_id),
          ...courses.map((course) => course.tutor_id),
        ]),
      ];
      const tutors = tutorIds.length
        ? await requireData(
            client
              .from("tutor_profiles")
              .select("id, user_id")
              .in("id", tutorIds),
          )
        : [];
      const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
      const coursesById = new Map(courses.map((course) => [course.id, course]));
      const tutorsById = new Map(tutors.map((tutor) => [tutor.id, tutor]));
      const reviewedLessonIds = new Set(
        reviews.map((review) => review.lesson_id),
      );
      const reviewedCourseIds = new Set(
        reviews.map((review) => review.course_id).filter(Boolean),
      );

      const lessonMembersById = new Map();
      await Promise.all(
        requests
          .filter((request) => request.status === "accepted")
          .map(async (request) => {
            const members = await requireData(
              client.rpc("get_lesson_member_profiles", {
                target_lesson_id: request.lesson_id,
              }),
            );
            lessonMembersById.set(
              request.lesson_id,
              members.map((member) => ({
                id: member.student_id,
                name: member.student_name,
              })),
            );
          }),
      );

      const courseMembersById = new Map();
      await Promise.all(
        courseRequests
          .filter((request) => request.status === "accepted")
          .map(async (request) => {
            const members = await requireData(
              client.rpc("get_course_member_profiles", {
                target_course_id: request.course_id,
              }),
            );
            courseMembersById.set(
              request.course_id,
              members.map((member) => ({
                id: member.student_id,
                name: member.student_name,
              })),
            );
          }),
      );

      return res.json({
        role: "student",
        profile: studentProfileView(req.user, studentProfile),
        requests: requests.map((request) => {
          const lesson = lessonsById.get(request.lesson_id);
          const tutor = lesson ? tutorsById.get(lesson.tutor_id) : null;
          return {
            id: request.id,
            lessonId: request.lesson_id,
            studentId: request.student_id,
            message: request.message,
            status: request.status,
            createdAt: request.created_at,
            lesson: lesson
              ? lessonView(lesson, subjectsById.get(lesson.subject_id))
              : null,
            tutorName: tutor
              ? profilesById.get(tutor.user_id)?.name || "Tutor"
              : "Tutor",
            tutorId: tutor?.id || null,
            members: lessonMembersById.get(request.lesson_id) || [],
            reviewed: reviewedLessonIds.has(request.lesson_id),
          };
        }),
        courseRequests: courseRequests.map((request) => {
          const course = coursesById.get(request.course_id);
          const tutor = course ? tutorsById.get(course.tutor_id) : null;
          const nextLesson = courseLessons.find(
            (lesson) =>
              lesson.course_id === request.course_id &&
              new Date(lesson.starts_at) >= new Date(),
          );
          return {
            id: request.id,
            courseId: request.course_id,
            studentId: request.student_id,
            message: request.message,
            status: request.status,
            createdAt: request.created_at,
            course: course
              ? {
                  ...courseView(course, subjectsById.get(course.subject_id)),
                  nextLesson: nextLesson
                    ? lessonView(
                        nextLesson,
                        subjectsById.get(nextLesson.subject_id),
                      )
                    : null,
                }
              : null,
            tutorName: tutor
              ? profilesById.get(tutor.user_id)?.name || "Tutor"
              : "Tutor",
            tutorId: tutor?.id || null,
            members: courseMembersById.get(request.course_id) || [],
            reviewed: reviewedCourseIds.has(request.course_id),
          };
        }),
      });
    }

    const profile = await requireData(
      client
        .from("tutor_profiles")
        .select("*")
        .eq("user_id", req.user.id)
        .single(),
    );
    const [lessons, tutorSubjects, languages, courses] = await Promise.all([
      requireData(
        client
          .from("lessons")
          .select("*")
          .eq("tutor_id", profile.id)
          .order("starts_at"),
      ),
      requireData(
        client
          .from("tutor_subjects")
          .select("subject_id")
          .eq("tutor_id", profile.id),
      ),
      requireData(
        client
          .from("tutor_languages")
          .select("language")
          .eq("tutor_id", profile.id),
      ),
      requireData(
        client
          .from("courses")
          .select("*")
          .eq("tutor_id", profile.id)
          .order("first_starts_at"),
      ),
    ]);
    const lessonIds = lessons.map((lesson) => lesson.id);
    const courseIds = courses.map((course) => course.id);
    const [requests, enrollments, reviews, courseRequests, courseEnrollments] =
      await Promise.all([
        lessonIds.length
          ? requireData(
              client
                .from("lesson_requests")
                .select("*")
                .in("lesson_id", lessonIds)
                .order("created_at", { ascending: false }),
            )
          : [],
        lessonIds.length
          ? requireData(
              client.from("enrollments").select("*").in("lesson_id", lessonIds),
            )
          : [],
        requireData(
          client.from("reviews").select("*").eq("tutor_id", profile.id),
        ),
        courseIds.length
          ? requireData(
              client
                .from("course_requests")
                .select("*")
                .in("course_id", courseIds)
                .order("created_at", { ascending: false }),
            )
          : [],
        courseIds.length
          ? requireData(
              client
                .from("course_enrollments")
                .select("*")
                .in("course_id", courseIds),
            )
          : [],
      ]);
    const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]));

    const dashboardProfile = {
      id: profile.id,
      userId: profile.user_id,
      headline: profile.headline,
      bio: profile.bio,
      qualification: profile.qualification,
      experienceYears: profile.experience_years,
      price: Number(profile.price_per_hour),
      location: profile.location,
      accent: profile.accent_color,
      subjects: tutorSubjects
        .map((item) => subjectsById.get(item.subject_id))
        .filter(Boolean),
      languages: languages.map((item) => item.language),
    };

    res.json({
      role: "tutor",
      profile: dashboardProfile,
      lessons: lessons
        .filter((lesson) => !lesson.course_id)
        .map((lesson) => {
          const lessonEnrollments = enrollments.filter(
            (item) => item.lesson_id === lesson.id,
          );
          return {
            ...lessonView(
              lesson,
              subjectsById.get(lesson.subject_id),
              lessonEnrollments.length,
            ),
            students: lessonEnrollments
              .map((item) => profilesById.get(item.student_id))
              .filter(Boolean),
          };
        }),
      courses: courses.map((course) => {
        const members = courseEnrollments
          .filter((item) => item.course_id === course.id)
          .map((item) => profilesById.get(item.student_id))
          .filter(Boolean);
        const nextLesson = lessons.find(
          (lesson) =>
            lesson.course_id === course.id &&
            new Date(lesson.starts_at) >= new Date(),
        );
        return {
          ...courseView(
            course,
            subjectsById.get(course.subject_id),
            members.length,
          ),
          members,
          occurrenceCount: lessons.filter(
            (lesson) => lesson.course_id === course.id,
          ).length,
          nextLesson: nextLesson
            ? lessonView(nextLesson, subjectsById.get(nextLesson.subject_id))
            : null,
        };
      }),
      requests: requests.map((request) => ({
        id: request.id,
        lessonId: request.lesson_id,
        studentId: request.student_id,
        studentName: profilesById.get(request.student_id)?.name || "Student",
        message: request.message,
        status: request.status,
        createdAt: request.created_at,
        lesson: lessonsById.has(request.lesson_id)
          ? lessonView(
              lessonsById.get(request.lesson_id),
              subjectsById.get(lessonsById.get(request.lesson_id).subject_id),
            )
          : null,
      })),
      courseRequests: courseRequests.map((request) => ({
        id: request.id,
        courseId: request.course_id,
        studentId: request.student_id,
        studentName: profilesById.get(request.student_id)?.name || "Student",
        message: request.message,
        status: request.status,
        createdAt: request.created_at,
        course: courses.find((course) => course.id === request.course_id)
          ? courseView(
              courses.find((course) => course.id === request.course_id),
              subjectsById.get(
                courses.find((course) => course.id === request.course_id)
                  .subject_id,
              ),
            )
          : null,
      })),
      reviews: reviews.map((review) => ({
        id: review.id,
        lessonId: review.lesson_id,
        studentId: review.student_id,
        studentName: profilesById.get(review.student_id)?.name || "Student",
        rating: review.rating,
        comment: review.comment,
        createdAt: review.created_at,
      })),
      rating: Number(average(reviews).toFixed(1)),
    });
  } catch (error) {
    next(error);
  }
});

app.use(express.static(path.join(rootDirectory, "dist")));
app.use((req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(rootDirectory, "dist", "index.html"), (error) =>
    error ? next(error) : undefined,
  );
});

app.use((error, _req, res, _next) => {
  console.error(error);
  const message =
    error.code === "23505"
      ? "You already sent a request for this lesson."
      : error.code === "42501"
        ? "The database blocked this request. Check the lesson request security policy in Supabase."
        : error.message || "Something went wrong on the server.";
  res.status(error.status || 500).json({ message });
});

const isMainModule =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  app.listen(port, () => {
    console.log(`LearniX API using Supabase at http://localhost:${port}`);
  });
}

export default app;
