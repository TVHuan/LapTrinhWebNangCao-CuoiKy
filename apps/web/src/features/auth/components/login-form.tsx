'use client';

import { useRouter } from 'next/navigation';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { toast } from 'sonner';

import { useAppDispatch, useAppSelector } from '@/store/hooks';

import { login } from '@/store/slices/auth-slice';

import { loginSchema } from '@/features/auth/schemas/login-schema';

import type { LoginFormValues } from '@/features/auth/schemas/login-schema';

import { Input } from '@/components/ui/input';

export function LoginForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  const isLoading = useAppSelector((state) => state.auth.isLoading);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await dispatch(login(values)).unwrap();

      toast.success('Đăng nhập thành công!');

      router.replace('/dashboard');
    } catch (error: unknown) {
      toast.error(typeof error === 'string' ? error : 'Đăng nhập thất bại');
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <Input
        id="email"
        type="email"
        label="Email"
        placeholder="example@gmail.com"
        {...register('email')}
        error={errors.email?.message}
      />

      <Input
        id="password"
        type="password"
        label="Mật khẩu"
        placeholder="Nhập mật khẩu"
        {...register('password')}
        error={errors.password?.message}
      />

      <button
        type="submit"
        disabled={isLoading}
        className="h-11 w-full rounded-lg bg-blue-600 font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
      >
        {isLoading ? 'Đang đăng nhập...' : 'Đăng nhập'}
      </button>
    </form>
  );
}
