import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthInput } from "../../../components/Auth/AuthInput";
import { AuthLayout } from "../../../components/Auth/AuthLayout";
import { AuthSubmitButton } from "../../../components/Auth/AuthSubmitButton";
import { MailIcon, UserIcon } from "../../../components/Auth/icons";
import { PasswordInput } from "../../../components/Auth/PasswordInput";
import { Footer } from "../../../components/Layout/Footer/Footer";
import { authService } from "../../../services/auth/auth.service";
import { HttpError } from "../../../services/http/httpClient";

type RegisterForm = {
  name: string;
  email: string;
  password: string;
};

type RegisterLocationState = {
  redirectTo?: string;
};

const initialForm: RegisterForm = {
  name: "",
  email: "",
  password: "",
};

function getRegisterErrorMessage(error: HttpError) {
  if (error.status === 404) {
    return "We couldn't create your account right now. Please try again later.";
  }

  if (error.status === 409) {
    return "This email is already registered. Please sign in instead.";
  }

  if (error.status === 400) {
    return error.message;
  }

  if (error.status === 401) {
    return "You are not authorized to complete this action.";
  }

  if (error.status === 0) {
    return "Unable to connect to the server. Please check if the backend is running.";
  }

  return "Something went wrong while creating your account. Please try again.";
}

function Register() {
  const navigate = useNavigate();
  const location = useLocation();

  const locationState = location.state as RegisterLocationState | null;
  const redirectTo = locationState?.redirectTo ?? "/";

  const [form, setForm] = useState<RegisterForm>(initialForm);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function updateField(field: keyof RegisterForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!form.name || !form.email || !form.password) {
      setError("Fill in your name, email, and password to create your account.");
      return;
    }

    if (form.password.length < 6) {
      setError("Password must have at least 6 characters.");
      return;
    }

    try {
      setIsLoading(true);

      await authService.register(form);

      navigate("/login", {
        replace: true,
        state: {
          redirectTo,
          registeredEmail: form.email,
        },
      });
    } catch (requestError) {
      const message =
        requestError instanceof HttpError
          ? getRegisterErrorMessage(requestError)
          : "Something went wrong while creating your account. Please try again.";

      setError(message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthLayout variant="register">
      <div className="w-full max-w-md">
        <header className="mb-8">
          <h2 className="mb-2 text-3xl font-extrabold leading-tight tracking-tight text-slate-950">
            Create your account
          </h2>

          <p className="text-sm text-slate-500">
            Start your technology journey today.
          </p>
        </header>

        <form className="flex flex-col gap-4.5" onSubmit={handleSubmit} noValidate>
          {error && (
            <div className="rounded-2xl border border-red-100 bg-red-50 px-4 py-3 shadow-sm">
              <p className="m-0 text-sm font-extrabold text-red-700">
                Account creation failed
              </p>

              <p className="mt-1 text-sm font-medium leading-5 text-red-600">
                {error}
              </p>
            </div>
          )}

          <AuthInput
            label="Full Name"
            name="name"
            type="text"
            placeholder="What should we call you?"
            autoComplete="name"
            value={form.name}
            onChange={(event) => updateField("name", event.target.value)}
            icon={<UserIcon />}
          />

          <AuthInput
            label="Work Email"
            name="email"
            type="email"
            placeholder="example@company.com"
            autoComplete="email"
            value={form.email}
            onChange={(event) => updateField("email", event.target.value)}
            icon={<MailIcon />}
          />

          <PasswordInput
            label="Password"
            name="password"
            placeholder="••••••••"
            autoComplete="new-password"
            value={form.password}
            onChange={(event) => updateField("password", event.target.value)}
          />

          <AuthSubmitButton isLoading={isLoading}>
            Sign Up Now →
          </AuthSubmitButton>
        </form>

        <div className="my-8 h-px bg-slate-200" />

        <p className="text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link
            className="font-bold text-violet-600 no-underline transition hover:text-violet-700"
            to="/login"
            state={{ redirectTo }}
          >
            Sign in
          </Link>
        </p>

        <Footer className="mt-11" />
      </div>
    </AuthLayout>
  );
}

export default Register;