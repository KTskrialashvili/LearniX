import { supabaseForToken, supabasePublic } from "./supabase.js";

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) {
    return res.status(401).json({ message: "Please sign in to continue." });
  }

  try {
    const {
      data: { user },
      error,
    } = await supabasePublic.auth.getUser(token);

    if (error || !user) {
      return res
        .status(401)
        .json({ message: "Your session has expired. Please sign in again." });
    }

    const client = supabaseForToken(token);
    const { data: profile, error: profileError } = await client
      .from("profiles")
      .select("id, name, role, profile_completed_at")
      .eq("id", user.id)
      .single();

    if (profileError || !profile) {
      return res.status(403).json({
        message:
          "Your account exists, but its LearniX profile is missing. Check the Supabase signup trigger.",
      });
    }

    req.token = token;
    req.supabase = client;
    req.user = {
      id: profile.id,
      name: profile.name,
      role: profile.role,
      email: user.email,
      profileComplete: Boolean(profile.profile_completed_at),
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function allowRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ message: "You do not have permission to do that." });
    }
    next();
  };
}
