import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { Eye, EyeOff, UserPlus, Sparkles, ShieldCheck, ArrowRight, Mail, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { registerSchema, type RegisterValues } from "@/lib/validation/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BkLogo } from "@/components/ui/bk-logo";
import { useToast } from "@/components/ui/use-toast";
import { useSEO } from "@/lib/seo";

export default function RegisterPage() {
    useSEO({
        title: "Create an Account | BK Store — BK Tajir",
        description: "Join BK Store (bktajir.com) Inner Circle. Enjoy VIP access, fast order tracking, and exclusive discounts on luxury watches & shoes.",
        canonicalPath: "/register",
    });

    const { signUp } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [showPass, setShowPass] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [emailSent, setEmailSent] = useState<string | null>(null);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterValues>({ resolver: zodResolver(registerSchema) });

    const onSubmit = async (values: RegisterValues) => {
        const { error, session } = await signUp(values.email, values.password, values.first_name, values.last_name);
        if (error) {
            toast({ variant: "destructive", title: "Registration failed", description: error });
        } else if (session) {
            toast({
                title: "Account Created Successfully!",
                description: "Welcome to BK Store! Your account is active and you are now logged in.",
                variant: "success",
            });
            navigate("/");
        } else {
            setEmailSent(values.email);
            toast({
                title: "Account Created Successfully!",
                description: `A confirmation email has been sent to ${values.email}. Please check your inbox to activate your account.`,
                variant: "success",
            });
        }
    };

    if (emailSent) {
        return (
            <div className="min-h-[75vh] flex items-center justify-center p-4 sm:p-6">
                <motion.div
                    initial={{ opacity: 0, scale: 0.94 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4 }}
                    className="w-full max-w-md text-center p-7 sm:p-8 rounded-3xl neon-card"
                >
                    <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full btn-electric text-white shadow-neon-strong">
                        <CheckCircle2 className="h-10 w-10 text-white" />
                    </div>

                    <h1 className="font-display text-2xl sm:text-3xl font-black text-white mb-3">
                        Almost There!
                    </h1>
                    <p className="text-text-secondary text-sm leading-relaxed mb-5 font-medium">
                        Your BK Store account has been created! We&apos;ve sent a confirmation email to:
                    </p>

                    <div className="inline-flex items-center gap-2 rounded-2xl border border-neon-cyan/40 bg-neon-blue/15 px-4 py-2.5 mb-6 max-w-full">
                        <Mail className="h-4 w-4 text-neon-cyan shrink-0" />
                        <span className="font-bold text-white text-xs sm:text-sm truncate">{emailSent}</span>
                    </div>

                    <div className="rounded-2xl border border-neon-sky/20 bg-[#040B1D] p-4 text-left mb-7">
                        <p className="text-xs font-bold text-neon-cyan mb-2">Next Steps:</p>
                        <ol className="space-y-1.5 text-xs text-slate-300 font-medium">
                            <li>1. Check your email inbox (and spam folder)</li>
                            <li>2. Click the &ldquo;Confirm Email&rdquo; link</li>
                            <li>3. Come back and sign in to shop!</li>
                        </ol>
                    </div>

                    <Link
                        to="/login"
                        className="w-full h-12 rounded-full btn-chrome font-display font-black text-xs sm:text-sm uppercase tracking-wider inline-flex items-center justify-center gap-2"
                    >
                        Go to Sign In <ArrowRight className="h-4 w-4" />
                    </Link>

                    <p className="mt-4 text-xs text-text-secondary font-medium">
                        Didn&apos;t receive the email?{" "}
                        <button
                            type="button"
                            onClick={() => setEmailSent(null)}
                            className="text-neon-cyan font-bold hover:underline"
                        >
                            Try again
                        </button>
                    </p>
                </motion.div>
            </div>
        );
    }

    return (
        <div className="min-h-[84vh] flex items-center justify-center py-10 px-4">
            <div className="w-full max-w-5xl grid lg:grid-cols-12 overflow-hidden rounded-3xl neon-card">
                {/* Left Visual */}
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
                            <Sparkles className="h-3 w-3" /> Join the Inner Circle
                        </span>
                        <h2 className="font-display text-3xl font-black text-white leading-tight">
                            Become a <span className="text-neon-cyan">VIP</span><br />
                            BK Member
                        </h2>
                        <div className="mt-5 space-y-2.5 text-sm text-slate-200 font-medium">
                            {[
                                "Exclusive New Year combo pricing",
                                "Early access to flash drops",
                                "Live order tracking & history",
                                "Saved wishlist across devices",
                            ].map((b) => (
                                <div key={b} className="flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-neon-cyan shrink-0" />
                                    <span>{b}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="relative z-10 flex items-center gap-2 text-slate-300 text-xs font-semibold">
                        <ShieldCheck className="h-4 w-4 text-neon-cyan" />
                        Your data is encrypted &amp; never shared
                    </div>
                </div>

                {/* Right Form */}
                <div className="lg:col-span-7 flex flex-col items-center justify-center p-6 sm:p-10">
                    <motion.div
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45 }}
                        className="w-full max-w-md"
                    >
                        <div className="lg:hidden mb-6 flex justify-center">
                            <BkLogo size="md" variant="full" centered />
                        </div>

                        <div className="mb-6 text-center lg:text-left">
                            <h1 className="font-display text-2xl sm:text-3xl font-black text-white">Create Account</h1>
                            <p className="mt-1.5 text-sm text-text-secondary font-medium">
                                Join the BK Store Inner Circle today
                            </p>
                        </div>

                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1.5">
                                    <Label htmlFor="first_name" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                        First Name
                                    </Label>
                                    <Input
                                        id="first_name"
                                        autoComplete="given-name"
                                        placeholder="Ali"
                                        className="h-11 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm placeholder:text-slate-500"
                                        {...register("first_name")}
                                        aria-invalid={!!errors.first_name}
                                    />
                                    {errors.first_name && <p className="text-xs text-rose-400">{errors.first_name.message}</p>}
                                </div>
                                <div className="space-y-1.5">
                                    <Label htmlFor="last_name" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                        Last Name
                                    </Label>
                                    <Input
                                        id="last_name"
                                        autoComplete="family-name"
                                        placeholder="Khan"
                                        className="h-11 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm placeholder:text-slate-500"
                                        {...register("last_name")}
                                        aria-invalid={!!errors.last_name}
                                    />
                                    {errors.last_name && <p className="text-xs text-rose-400">{errors.last_name.message}</p>}
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Email Address
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    placeholder="you@example.com"
                                    className="h-11 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm placeholder:text-slate-500"
                                    {...register("email")}
                                    aria-invalid={!!errors.email}
                                />
                                {errors.email && <p className="text-xs text-rose-400">{errors.email.message}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Password
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPass ? "text" : "password"}
                                        autoComplete="new-password"
                                        placeholder="Min 8 characters"
                                        className="h-11 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm pr-11 placeholder:text-slate-500"
                                        {...register("password")}
                                        aria-invalid={!!errors.password}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPass((v) => !v)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-neon-cyan transition-colors"
                                    >
                                        {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {errors.password && <p className="text-xs text-rose-400">{errors.password.message}</p>}
                                <p className="text-[11px] text-text-secondary">
                                    Min 8 characters, with at least one letter and number.
                                </p>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="confirm_password" className="text-xs font-bold uppercase tracking-wider text-slate-200">
                                    Confirm Password
                                </Label>
                                <div className="relative">
                                    <Input
                                        id="confirm_password"
                                        type={showConfirm ? "text" : "password"}
                                        autoComplete="new-password"
                                        placeholder="Repeat password"
                                        className="h-11 rounded-xl border-neon-sky/30 bg-[#040B1D] text-white text-sm pr-11 placeholder:text-slate-500"
                                        {...register("confirm_password")}
                                        aria-invalid={!!errors.confirm_password}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowConfirm((v) => !v)}
                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-neon-cyan transition-colors"
                                    >
                                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    </button>
                                </div>
                                {errors.confirm_password && (
                                    <p className="text-xs text-rose-400">{errors.confirm_password.message}</p>
                                )}
                            </div>

                            <p className="text-xs text-text-secondary leading-relaxed">
                                By creating an account, you agree to our{" "}
                                <Link to="/terms" target="_blank" className="font-bold text-neon-cyan hover:underline">
                                    Terms of Service
                                </Link>{" "}
                                and{" "}
                                <Link to="/privacy-policy" target="_blank" className="font-bold text-neon-cyan hover:underline">
                                    Privacy Policy
                                </Link>
                                .
                            </p>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="w-full h-12 rounded-full btn-chrome font-display font-black text-sm uppercase tracking-wider flex items-center justify-center gap-2 disabled:opacity-60"
                            >
                                {isSubmitting ? (
                                    <span>Creating Account…</span>
                                ) : (
                                    <>
                                        <UserPlus className="h-4.5 w-4.5" /> Create My Account
                                    </>
                                )}
                            </button>
                        </form>

                        <div className="mt-6 pt-5 border-t border-neon-sky/20 text-center">
                            <p className="text-sm text-text-secondary font-medium">
                                Already have an account?{" "}
                                <Link
                                    to="/login"
                                    className="font-bold text-neon-cyan hover:underline inline-flex items-center gap-1"
                                >
                                    Sign in <ArrowRight className="h-3.5 w-3.5" />
                                </Link>
                            </p>
                        </div>
                    </motion.div>
                </div>
            </div>
        </div>
    );
}
