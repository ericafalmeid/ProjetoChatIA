import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthInput } from "../../../components/Auth/AuthInput";
import { AuthLayout } from "../../../components/Auth/AuthLayout";
import { AuthSubmitButton } from "../../../components/Auth/AuthSubmitButton";
import { MailIcon } from "../../../components/Auth/icons";
import { PasswordInput } from "../../../components/Auth/PasswordInput";
import { Footer } from "../../../components/Layout/Footer/Footer";
import { useAuth } from "../../../context/AuthContext";
import { authService } from "../../../services/auth/auth.service";
import { HttpError } from "../../../services/http/httpClient";

type LoginForm = {
  email: string;
  password: string;
};

type LoginLocationState = {
  redirectTo?: string;
  registeredEmail?: string;
};

function getLoginErrorMessage(error: HttpError) {
  if (error.status === 400) {
    return "Enter a valid email and password to continue.";
  }

  if (error.status === 401) {
    return "Invalid email or password. Please check your credentials.";
  }

  if (error.status === 404) {
    return "We couldn't sign you in right now. Please try again later.";
  }

  if (error.status === 0) {
    return "Unable to connect to the server. Please check if the backend is running.";
  }

  return "Something went wrong while signing in. Please try again.";
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { authenticate } = useAuth();

  const locationState = location.state as LoginLocationState | null;
  const redirectTo = locationState?.redirectTo ?? "/";

  const [form, setForm] = useState<LoginForm>({
    email: locationState?.registeredEmail ?? "",
    password: "",
  });

  const [successMessage, setSuccessMessage] = useState(
    locationState?.registeredEmail
      ? "Account created successfully. Please sign in to continue."
      : "",
  );

  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function updateField(field: keyof LoginForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));

    if (successMessage) {
      setSuccessMessage("");
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.email || !form.password) {
      setError("Enter your email and password to continue.");
      return;
    }

    try {
      setIsLoading(true);

      const session = await authService.login(form);

      authenticate(session);
      navigate(redirectTo, { replace: true });
    } catch (requestError) {
      const message =
        requestError instanceof HttpError
          ? getLoginErrorMessage(requestError)
          : "Something went wrong while signing in. Please try again.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout variant="login">
      <div className="w-full max-w-md">
        <header className="mb-8">
          <h2 className="mb-2 text-3xl font-extrabold leading-tight tracking-tight text-slate-950">
            Sign in to your account
          </h2>

          <p className="text-sm text-slate-500">
            Manage your AI processing pipeline and assets.
          </p>
        </header>

        <form className="flex flex-col gap-4.5" onSubmit={handleSubmit} noValidate>
          {successMessage && (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 shadow-sm">
              <p className="m-0 text-sm font-extrabold text-emerald-700">
                Registration completed
              </p>

              <p className="mt-1 text-sm font-medium leading-5 text-emerald-600">
                {successMessage}
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 shadow-sm">
              <p className="m-0 text-sm font-extrabold text-red-700">
                Sign in failed
              </p>

              <p className="mt-1 text-sm font-medium leading-5 text-red-600">
                {error}
              </p>
            </div>
          )}

          <AuthInput
            label="Work Email"
            name="email"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            icon={<MailIcon />}
          />

          <PasswordInput
            label="Password"
            name="password"
            placeholder="••••••••"
            autoComplete="current-password"
            value={form.password}
            onChange={(event) => updateField("password", event.target.value)}
          />

          <div className="-mt-1 flex justify-end">
            <button
              className="border-0 bg-transparent p-0 text-xs font-bold text-violet-600 transition hover:text-violet-700"
              type="button"
            >
              Forgot Password?
            </button>
          </div>

          <AuthSubmitButton isLoading={isLoading}>Sign In</AuthSubmitButton>
        </form>

        <div className="my-8 h-px bg-slate-200" />

        <p className="text-center text-sm text-slate-500">
          Don&apos;t have an account?{" "}
          <Link
            className="font-bold text-violet-600 no-underline transition hover:text-violet-700"
            to="/register"
            state={{ redirectTo }}
          >
            Sign up for free
          </Link>
        </p>

        <Footer className="mt-11" />
      </div>
    </AuthLayout>
  );
}

export default Login;