import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '@/hooks/useAuthStore'
import toast from 'react-hot-toast'
import { CheckCircleIcon, EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline'

const schema = z.object({
  fullName: z.string().min(2, 'At least 2 characters').max(200),
  email: z.string().email('Invalid email'),
  username: z.string().min(3).max(50).regex(/^[a-zA-Z0-9_-]+$/, 'Letters, numbers, _ and - only'),
  password: z.string().min(8).regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    'Must include uppercase, lowercase and a number'
  ),
})
type RegisterForm = z.infer<typeof schema>

export default function RegisterPage() {
  const { register: registerUser, isLoading } = useAuthStore()
  const navigate = useNavigate()
  const [showPassword, setShowPassword] = useState(false)

  const { register, handleSubmit, formState: { errors } } = useForm<RegisterForm>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: RegisterForm) => {
    try {
      await registerUser(data)
      toast.success('Account created!')
      navigate('/dashboard')
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Registration failed')
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center">
            <CheckCircleIcon className="h-6 w-6 text-white" />
          </div>
          <span className="text-2xl font-bold text-slate-100">TaskFlow</span>
        </div>

        <div className="card p-8 shadow-2xl">
          <h1 className="text-xl font-bold text-slate-100 mb-1">Create account</h1>
          <p className="text-sm text-slate-400 mb-6">Start managing your projects today</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {[
              { name: 'fullName' as const, label: 'Full name', placeholder: 'Jane Doe', type: 'text' },
              { name: 'email'    as const, label: 'Email',     placeholder: 'jane@example.com', type: 'email' },
              { name: 'username' as const, label: 'Username',  placeholder: 'janedoe', type: 'text' },
            ].map(({ name, label, placeholder, type }) => (
              <div key={name}>
                <label className="label">{label}</label>
                <input {...register(name)} type={type} className="input" placeholder={placeholder} />
                {errors[name] && <p className="mt-1 text-xs text-red-400">{errors[name]!.message}</p>}
              </div>
            ))}

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  {...register('password')}
                  type={showPassword ? 'text' : 'password'}
                  className="input pr-10"
                  placeholder="Min 8 chars, A-z, 0-9"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                >
                  {showPassword ? <EyeSlashIcon className="h-4 w-4" /> : <EyeIcon className="h-4 w-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>}
            </div>

            <button type="submit" disabled={isLoading} className="btn-primary w-full mt-2">
              {isLoading ? 'Creating account…' : 'Create account'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-slate-500 mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-indigo-400 hover:text-indigo-300 font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
