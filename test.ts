import bcrypt from "bcrypt";
import { passwordLength } from "../constants/user.constant.js";
import { AppError } from "../errors/appError.js";
import { findUserByEmail } from "../repositories/user.repository.js";

export const registerUser = async (
  email: string,
  password: string,
): Promise<void> => {
  if (!email || !password) {
    throw new AppError(400, "password or email field is required");
  }

  if (password.length < passwordLength.minPassword) {
    throw new AppError(400, "password must be more than 7 characters");
  }

  if (password.length > passwordLength.maxPassword) {
    throw new AppError(400, "password must be less than 129 characters");
  }

  const normalizedEmail = email.toLowerCase().trim();

  // find user if it is present in db or not

  const existingUser = await findUserByEmail(normalizedEmail);

  if (existingUser) {
    throw new AppError(409, "User already exist");
  }

  const passwordHash = await bcrypt.hash(password, passwordLength.salt);

  await createNewUser(normalizedEmail, passwordHash);
};



