export interface ValidationError {
  field: string;
  message: string;
}

export const MAX_USERNAME_LENGTH = 18;

/**
 * Validate registration input
 */
export function validateRegistration(
  username: string,
  email: string,
  password: string,
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!username || username.length < 3) {
    errors.push({
      field: "username",
      message: "Username must be at least 3 characters",
    });
  } else if (username.length > MAX_USERNAME_LENGTH) {
    errors.push({
      field: "username",
      message: `Username must be at most ${MAX_USERNAME_LENGTH} characters`,
    });
  }

  if (!email || !isValidEmail(email)) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (!password || password.length < 6) {
    errors.push({
      field: "password",
      message: "Password must be at least 6 characters",
    });
  }

  return errors;
}

/**
 * Validate login input
 */
export function validateLogin(email: string, password: string): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!email || !isValidEmail(email)) {
    errors.push({
      field: "email",
      message: "Invalid email address",
    });
  }

  if (!password) {
    errors.push({
      field: "password",
      message: "Password is required",
    });
  }

  return errors;
}

/**
 * Validate market creation
 */
export function validateMarketCreation(
  title: string,
  description: string,
  outcomes: string[],
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (!title || title.length < 5) {
    errors.push({
      field: "title",
      message: "Market title must be at least 5 characters",
    });
  }

  if (outcomes.length < 2) {
    errors.push({
      field: "outcomes",
      message: "Market must have at least 2 outcomes",
    });
  }

  if (outcomes.some((o) => !o || o.length === 0)) {
    errors.push({
      field: "outcomes",
      message: "All outcomes must have a title",
    });
  }

  return errors;
}

/**
 * Validate bet placement
 */
export function validateBet(amount: number | string): ValidationError[] {
  const errors: ValidationError[] = [];
  const numAmount = Number(amount);

  if (isNaN(numAmount) || numAmount <= 0) {
    errors.push({
      field: "amount",
      message: "Bet amount must be a positive number",
    });
  }

  return errors;
}

/**
 * Validate profile update input
 */
export function validateProfileUpdate(
  username?: string,
  avatarUrl?: string,
  bio?: string,
): ValidationError[] {
  const errors: ValidationError[] = [];

  if (username !== undefined) {
    const trimmedUsername = username.trim();
    if (trimmedUsername.length < 3 || trimmedUsername.length > MAX_USERNAME_LENGTH) {
      errors.push({
        field: "username",
        message: `Username must be between 3 and ${MAX_USERNAME_LENGTH} characters`,
      });
    }

    if (!/^[a-zA-Z0-9_.-]+$/.test(trimmedUsername)) {
      errors.push({
        field: "username",
        message: "Username can only contain letters, numbers, underscores, dots, and hyphens",
      });
    }
  }

  if (avatarUrl !== undefined) {
    const trimmedAvatar = avatarUrl.trim();
    if (trimmedAvatar.length > 200000) {
      errors.push({
        field: "avatarUrl",
        message: "Avatar payload is too large",
      });
    }

    const isRemoteUrl = /^https?:\/\/.+/i.test(trimmedAvatar);
    const isDataUri = /^data:image\/[a-zA-Z0-9+.-]+;base64,/.test(trimmedAvatar);

    if (trimmedAvatar.length > 0 && !isRemoteUrl && !isDataUri) {
      errors.push({
        field: "avatarUrl",
        message: "Avatar must be an http(s) URL or base64 image data URI",
      });
    }
  }

  if (bio !== undefined) {
    if (bio.trim().length > 280) {
      errors.push({
        field: "bio",
        message: "Bio must be at most 280 characters",
      });
    }
  }

  return errors;
}

/**
 * Simple email validation
 */
function isValidEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
}
