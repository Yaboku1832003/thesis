import { apiFetch } from "./client";

// 1. Send registration data to trigger the OTP email
export const registerUser = async (
  name: string,
  email: string,
  password: string,
  password_confirmation: string,
) => {
  const response = await apiFetch("/register", {
    method: "POST",
    body: JSON.stringify({ name, email, password, password_confirmation }),
  });
  return response;
};

// 2. Verify the OTP and get the login token
export const verifyUserOtp = async (email: string, otp: string) => {
  const response = (await apiFetch("/verify-otp", {
    method: "POST",
    body: JSON.stringify({ email, otp }),
  })) as { token: string; user: any };
  return response;
};
