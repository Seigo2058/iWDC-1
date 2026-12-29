import { LoginView } from "@/components/auth/LoginView";

export default async function LoginPage({ searchParams }: PageProps<"/[lang]/login">) {
  const { error } = await searchParams;
  return <LoginView failed={Boolean(error)} />;
}
