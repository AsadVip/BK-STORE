import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, LogIn, Sparkles, ShieldCheck, ArrowRight } from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { loginSchema, type LoginValues } from "@/lib/validation/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BkLogo } from "@/components/ui/bk-logo";
import { useToast } from "@/components/ui/use-toast";
import { useSEO } from "@/lib/seo";

export default function LoginPage() {
    useSEO({
        title: "Sign In to Your Account | BK Store — BK Tajir",
        description: "Log in to your BK Store (bktajir.com) account to track orders, manage addresses, and view your luxury wishlist.",
        canonicalPath: "/login",
    });

    const { signIn } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const searchParams = new URLSearchParams(location.search);
    const redirectParam = searchParams.get("redirect");
    const from = redirectParam || (location.state as { from?: string })?.from || "/account";
    const [showPass, setShowPass] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) });

    const onSubmit = async (values: LoginValues) => {
        const { error } = await signIn(values.email, values.password);
        if (error) {
            toast({ variant: "destructive", title: "Sign in failed", description: error });
        } else {
            toast({ title: "Welcome back!", description: "You're successfully signed in.", variant: "success" });
            navigate(from, { replace: true });
        }
    };

    return (
        <div className="min-h-[82vh] flex items-center justify-center py-10 px-4">
            <div className="w-full max-w-5xl grid lg:grid-cols-12 overflow-hidden rounded-3xl neon-card">
                {/* Left Panel — Visual */}
                <div className="hidden lg:flex lg:col-span-5 relative overflow-hidden flex-col justify-between p-10 border-r border-neon-sky/25">
                    <img
                        src="/theme/hero-showcase.jpg"
                        alt="BK Store"
                        className="absolute inset-0 h-full w-full object-cover object-[75%_center] opacity-65"
                    />
                    <div className="absolute inset-0 bg-gradient-to-br from-[#030816]/90 via-[#05122E]/75 to-[#030816]/95" />

                    <div className="relative z-10">
                        <BkLogo size="md" variant="full" />
                    </div>

                    <div className="relative z-10">
                        <span className="inline-flex items-center gap-2 rounded-full border border-neon-cyan/40 bg-neon-blue/20 px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-neon-cyan mb-4">
                            <Sparkles className="h-3 w-3" /> New Year Sale 2027
                        </span>
                        <h2 className="font-display text-3xl font-black text-white leading-tight">
                            Your Style,<br />
                            <span className="text-neon-cyan">Our Store</span>
                        </h2>
                        <p className="mt-3 text-slate-300 text-sm leading-relaxed">
                            Sign in to access VIP member deals, live order tracking, and your saved luxury collection.
                        </p>
                    </div>

                    <div className="relative z-10 flex items-center gap-2 text-slate-300 text-xs font-semibold">
                        <ShieldCheck className="h-4 w-4 text-neon-cyan" />
                        Secure &amp; encrypted authentication
                    </div>
                </div>

                {/* Right Panel — Form */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10 lg:p-12">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45 }}
                        className="w-full max-w-md"
                    >
                        <div className="lg:hidden mb-6 flex justify-center">
                            <BkLogo size="md" variant="full" centered />
                        </div>

                        <div className="mb-7 text-center lg:text-left">
                            <h1 className="font-display text-2xl sm:text-3xl font-black text-white">Welcome Back</h1>
                            <p className="mt-1.5 text-sm text-text-secondary font-medium">
                                Sign in to your BK Store account
                            </p>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Email Address
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className="h-12 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm placeholder:text-slate-500"
                                    {...register("email")}
                                    aria-invalid={!!errors.email}
                                />
                                {errors.email && <p className="text-xs text-rose-400 font-medium">{errors.email.message}</p>}
                            </div>

                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                        Password
                                    </Label>
                                    <Link to="/forgot-password" className="text-xs font-bold text-neon-cyan hover:underline">
                                        Forgot password?
                                    </Link>
                                </div>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPass ? "text" : "password"}
                                        autoComplete="current-password"
                                        placeholder="••••••••"
                                        className="h-12 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm pr-12 placeholder:text-slate-500"
                                        {...register("password")}
                                        aria-invalid={!!errors.password}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPass((v) => !v)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-neon-cyan transition-colors"
                                    >
                                        {showPass ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                                    </button>
                                </div>
                                {errors.password && (
                                    <p className="text-xs text-rose-400 font-medium">{errors.password.message}</p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full h-12 rounded-full btn-chrome font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                {isSubmitting ? (
                                    <span>Signing in…</span>
                                ) : (
                                    <>
                                        <LogIn className="h-4.5 w-4.5" /> Sign In to BK Store
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-7 pt-6 border-t border-neon-sky/20 text-center">
                            <p className="text-sm text-text-secondary font-medium">
                                New to BK Store?{" "}
                                <Link
                                    to="/register"
                                    className="font-bold text-neon-cyan hover:underline inline-flex items-center gap-1"
                                >
                                    Create an account <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
