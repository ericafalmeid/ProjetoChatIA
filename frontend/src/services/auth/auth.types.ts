export type AuthUser = {
  id: string;
  name: string;
  email: string;
  role?: string;
  created_at?: string;
};

export type AuthSession = {
  token: string;
  user: AuthUser;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type RegisterPayload = {
  name: string;
  email: string;
  password: string;
};

export type LoginResponse = {
  message?: string;
  token: string;
  user?: AuthUser;
};

export type RegisterResponse = {
  message: string;
  user: AuthUser;
};