import { useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import {
  registerSchema,
  type AuthSuccessResponse,
  type RegisterInput,
} from "@samido/shared";
import { apiClient, ApiClientError } from "../../../lib/api-client";
import { getSafeNextPath } from "../../../lib/navigation";
import { useAuthStore } from "../../../stores/auth.store";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { AuthWorkbookHero } from "../components/AuthWorkbookHero";

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const rawNext = searchParams.get("next");
  const safeNextFromQuery = rawNext ? getSafeNextPath(rawNext, "/dasbor") : null;

  const user = useAuthStore((state) => state.user);
  const isBootstrapped = useAuthStore((state) => state.isBootstrapped);
  const setSession = useAuthStore((state) => state.setSession);

  const [showPassword, setShowPassword] = useState(false);
  const [startingTrack, setStartingTrack] = useState<"beginner" | "n5">(
    "beginner",
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      displayName: "",
      username: "",
      password: "",
    },
  });

  if (isBootstrapped && user) {
    return <Navigate to={safeNextFromQuery ?? "/dasbor"} replace />;
  }

  const onSubmit = async (values: RegisterInput) => {
    try {
      const response = await apiClient<AuthSuccessResponse>("/auth/register", {
        method: "POST",
        body: values,
        skipAuthRefresh: true,
      });

      setSession(response.data.accessToken, response.data.user);
      toast.success(
        `Selamat bergabung di Samido, ${response.data.user.displayName}!`,
      );
      const targetPath =
        safeNextFromQuery ??
        (startingTrack === "beginner" ? "/kana/hiragana" : "/tata-bahasa");
      void navigate(targetPath, { replace: true });
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : "Gagal mendaftarkan akun. Silakan coba kembali.";
      toast.error(message);
    }
  };

  const loginLink = safeNextFromQuery
    ? `/masuk?next=${encodeURIComponent(safeNextFromQuery)}`
    : "/masuk";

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
          <span>KODEX: SMD-AUTH-02</span>
          <span>•</span>
          <span>EDISI N5 RENSHŪ-CHŌ</span>
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <AuthWorkbookHero />

        {/* Right Column: Registration Workbook Card */}
        <section className="flex flex-col lg:col-span-6">
          <div className="rounded-[6px] border border-hai bg-kinari p-6 md:p-8">
            <div className="mb-4 flex items-baseline justify-between">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-nezumi">
                  Lembar Identitas Siswa
                </span>
                <h1 className="mt-0.5 font-serif text-2xl font-semibold text-sumi">
                  Buku Registrasi Baru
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
              <Link
                to={loginLink}
                className="py-2 text-sm font-medium text-nezumi no-underline hover:text-sumi"
              >
                Masuk Akun
              </Link>
              <span className="rounded-[2px] bg-sumi py-2 text-sm font-medium text-washi">
                Daftar Siswa Baru
              </span>
            </div>

            <form
              onSubmit={(e) => void handleSubmit(onSubmit)(e)}
              noValidate
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-display-name"
                  className="flex items-center justify-between text-sm font-medium text-sumi"
                >
                  <span>Nama Tampilan</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    氏名
                  </span>
                </label>
                <Input
                  id="register-display-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Contoh: Rina"
                  aria-invalid={Boolean(errors.displayName)}
                  {...register("displayName")}
                />
                {errors.displayName ? (
                  <p className="m-0 text-xs font-medium text-benicha" role="alert">
                    {errors.displayName.message}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-username"
                  className="flex items-center justify-between text-sm font-medium text-sumi"
                >
                  <span>Username</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    ユーザー名
                  </span>
                </label>
                <Input
                  id="register-username"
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
                    3–30 karakter: huruf kecil, angka, atau underscore (_).
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="register-password"
                  className="flex items-center justify-between text-sm font-medium text-sumi"
                >
                  <span>Kata Sandi</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    暗証番号
                  </span>
                </label>
                <div className="relative">
                  <Input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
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

              {/* Stitch Proficiency Starting Point Cards */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-sm font-medium text-sumi">
                  <span>Titik Awal Pembelajaran</span>
                  <span className="text-[11px] text-nezumi" lang="ja">
                    開始レベル
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setStartingTrack("beginner")}
                    className={`flex cursor-pointer flex-col justify-between rounded-[4px] border p-3.5 text-left transition-all ${
                      startingTrack === "beginner"
                        ? "border-sumi bg-washi shadow-paper"
                        : "border-hai bg-kinari opacity-85 hover:bg-surface-container"
                    }`}
                  >
                    <div className="flex w-full items-start justify-between">
                      <span
                        className="font-serif text-lg font-semibold text-sumi"
                        lang="ja"
                      >
                        入門
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          startingTrack === "beginner"
                            ? "text-shu"
                            : "text-hai"
                        }`}
                      >
                        {startingTrack === "beginner" ? "●" : "○"}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block text-sm font-semibold text-sumi">
                        Pemula Murni
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-nezumi">
                        Mulai dari nol: goresan Hiragana &amp; Katakana pertama.
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStartingTrack("n5")}
                    className={`flex cursor-pointer flex-col justify-between rounded-[4px] border p-3.5 text-left transition-all ${
                      startingTrack === "n5"
                        ? "border-sumi bg-washi shadow-paper"
                        : "border-hai bg-kinari opacity-85 hover:bg-surface-container"
                    }`}
                  >
                    <div className="flex w-full items-start justify-between">
                      <span
                        className="font-serif text-lg font-semibold text-sumi"
                        lang="ja"
                      >
                        初級
                      </span>
                      <span
                        className={`text-sm font-bold ${
                          startingTrack === "n5" ? "text-shu" : "text-hai"
                        }`}
                      >
                        {startingTrack === "n5" ? "●" : "○"}
                      </span>
                    </div>
                    <div className="mt-2">
                      <span className="block text-sm font-semibold text-sumi">
                        Lanjutan N5
                      </span>
                      <span className="mt-0.5 block text-xs leading-snug text-nezumi">
                        Sudah bisa Kana, fokus partikel S-O-P &amp; kanji dasar.
                      </span>
                    </div>
                  </button>
                </div>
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
                      ? "Menyiapkan Buku Latihan..."
                      : "Buka Buku Latihan Baru"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            <div className="mt-6 flex items-center justify-between border-t border-hai pt-4 text-xs text-nezumi">
              <span>Sudah terdaftar sebagai siswa?</span>
              <Link
                to={loginLink}
                className="font-medium text-sumi underline decoration-shu underline-offset-4 hover:text-shu"
              >
                Masuk ke Akun →
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
