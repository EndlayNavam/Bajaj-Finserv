const DEFAULT_IDENTITY = {
  user_id: "fullname_ddmmyyyy",
  email_id: "you@college.edu",
  college_roll_number: "YOUR_ROLL_NUMBER"
};

const readEnv = (name, fallback) => {
  const value = process.env[name];
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
};

export const getIdentityFields = () => ({
  user_id: readEnv("BFHL_USER_ID", DEFAULT_IDENTITY.user_id),
  email_id: readEnv("BFHL_EMAIL_ID", DEFAULT_IDENTITY.email_id),
  college_roll_number: readEnv(
    "BFHL_COLLEGE_ROLL_NUMBER",
    DEFAULT_IDENTITY.college_roll_number
  )
});

