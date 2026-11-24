import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  loginSchema,
  type AuthSuccessResponse,
  type LoginInput,
} from "@samido/shared";
import { apiClient, ApiClientError } from "../../../lib/api-client";
import { getSafeNextPath } from "../../../lib/navigation";
import { useAuthStore } from "../../../stores/auth.store";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { AuthWorkbookHero } from "../components/AuthWorkbookHero";

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = getSafeNextPath(searchParams.get("next"), "/dasbor");

  const user = useAuthStore((state) => state.user);
  const isBootstrapped = useAuthStore((state) => state.isBootstrapped);
  const setSession = useAuthStore((state) => state.setSession);

  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  if (isBootstrapped && user) {
    return <Navigate to={nextPath} replace />;
  }

  const onSubmit = async (values: LoginInput) => {
    try {
      const response = await apiClient<AuthSuccessResponse>("/auth/login", {
        method: "POST",
        body: values,
        skipAuthRefresh: true,
      });

      setSession(response.data.accessToken, response.data.user);
      toast.success(
        `Selamat datang kembali, ${response.data.user.displayName}.`,
      );
      void navigate(nextPath, { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Gagal masuk ke akun. Silakan periksa koneksi Anda.";
      toast.error(message);
    }
  };

  return (
    <div className="w-full">
      {/* Top Editorial Metadata Strip (Stitch: Masuk & Pendaftaran) */}
      <div className="mb-8 flex flex-col justify-between gap-2 border-b border-hai pb-4 md:flex-row md:items-end">
        <div className="flex items-center gap-3">
          <span
            className="font-serif text-2xl font-semibold tracking-tight text-sumi"
            lang="ja"
          >
            門出
          </span>
          <span className="text-xs uppercase tracking-widest text-nezumi">
            / Pintu Masuk Penuntut Ilmu
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-nezumi">
          <span>KODEX: SMD-AUTH-01</span>
          <span>•</span>
          <span>EDISI N5 RENSHŪ-CHŌ</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <AuthWorkbookHero />

        {/* Right Column: Authentication Workbook Card */}
        <section className="flex flex-col lg:col-span-6">
          <div className="rounded-[6px] border border-hai bg-kinari p-6 md:p-8">
            <div className="mb-4 flex items-baseline justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-nezumi">
                  Lembar Identitas Siswa
                </span>
                <h1 className="mt-0.5 font-serif text-2xl font-semibold text-sumi">
                  Masuk Buku Latihan
                </h1>
              </div>
              <div
                className="rounded-[2px] border border-hai bg-surface-container px-2.5 py-1 text-xs font-semibold tracking-wider text-shu"
                lang="ja"
              >
                第 001 頁
              </div>
            </div>

            {/* Segmented Tab: Masuk vs Daftar Baru */}
            <div className="mb-6 grid grid-cols-2 rounded-[4px] border border-hai bg-washi p-1 text-center">
              <span className="rounded-[2px] bg-sumi py-2 text-sm font-medium text-washi">
                Masuk Akun
              </span>
              <Link
                to={
                  nextPath !== "/dasbor"
                    ? `/daftar?next=${encodeURIComponent(nextPath)}`
                    : "/daftar"
                }
                className="py-2 text-sm font-medium text-nezumi no-underline hover:text-sumi"
              >
                Daftar Siswa Baru
              </Link>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(onSubmit)(e)}
              noValidate
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-username"
                  className="flex items-center justify-between text-sm font-medium text-sumi"
                >
                  <span>Username</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    ユーザー名
                  </span>
                </label>
                <Input
                  id="login-username"
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="mis. rina_n5"
                  aria-invalid={Boolean(errors.username)}
                  {...register("username")}
                />
                {errors.username ? (
                  <p className="m-0 text-xs font-medium text-benicha" role="alert">
                    {errors.username.message}
                  </p>
                ) : (
                  <span className="text-[11px] text-nezumi">
                    Gunakan username terdaftar untuk memuat progres renshū-chō Anda.
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="login-password"
                  className="flex items-center justify-between text-sm font-medium text-sumi"
                >
                  <span>Kata Sandi</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    暗証番号
                  </span>
                </label>
                <div className="relative">
                  <Input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Masukkan kata sandi Anda"
                    className="pr-10"
                    aria-invalid={Boolean(errors.password)}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-nezumi hover:text-sumi"
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                {errors.password ? (
                  <p className="m-0 text-xs font-medium text-benicha" role="alert">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  size="lg"
                  className="w-full shadow-paper"
                  disabled={isSubmitting}
                >
                  <span>
                    {isSubmitting
                      ? "Membuka Buku Latihan..."
                      : "Buka Buku Latihan (Masuk)"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-hai pt-4 text-xs text-nezumi">
              <span>Belum memiliki buku latihan?</span>
              <Link
                to={
                  nextPath !== "/dasbor"
                    ? `/daftar?next=${encodeURIComponent(nextPath)}`
                    : "/daftar"
                }
                className="font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
              >
                Daftar Siswa Baru →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
