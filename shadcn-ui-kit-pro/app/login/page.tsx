"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { LockIcon } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";

import { login } from "@/components/admin/api";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!username.trim() || !password) {
      toast.error("กรอกชื่อผู้ใช้และรหัสผ่าน");
      return;
    }
    setBusy(true);
    try {
      const user = await login(username.trim(), password);
      toast.success(`ยินดีต้อนรับ ${user.name}`);
      router.replace("/dashboard");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : String(err));
      setBusy(false);
    }
  }

  return (
    <main className="bg-canvas flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm shadow-none">
        <CardHeader className="text-center">
          <div className="bg-primary text-primary-foreground mx-auto mb-2 flex size-10 items-center justify-center rounded-xl text-base font-bold">
            C
          </div>
          <CardTitle>CMMLIFE หลังบ้าน</CardTitle>
          <CardDescription>เข้าสู่ระบบเพื่อจัดการร้าน</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lg-user">ชื่อผู้ใช้</Label>
              <Input
                id="lg-user"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="lg-pass">รหัสผ่าน</Label>
              <Input
                id="lg-pass"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy} className="mt-2">
              {busy ? <Spinner /> : <LockIcon />}
              เข้าสู่ระบบ
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
