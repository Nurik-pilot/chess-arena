import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLogin, useCreateGuestSession } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth-context";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1, "Password is required"),
});

const guestSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(20),
});

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const { createGuest } = useAuth();
  const [isGuestMode, setIsGuestMode] = useState(false);
  
  const loginMutation = useLogin();
  
  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const guestForm = useForm<z.infer<typeof guestSchema>>({
    resolver: zodResolver(guestSchema),
    defaultValues: { username: "" },
  });

  const onLoginSubmit = async (data: z.infer<typeof loginSchema>) => {
    try {
      await loginMutation.mutateAsync({ data });
      window.location.href = "/"; // Full reload to get auth context initialized properly
    } catch (e: any) {
      toast({
        title: "Login failed",
        description: e.message || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  const onGuestSubmit = async (data: z.infer<typeof guestSchema>) => {
    try {
      await createGuest(data.username);
      setLocation("/");
    } catch (e: any) {
      toast({
        title: "Guest login failed",
        description: e.message || "Could not create guest session",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-4">
      <Card className="w-full max-w-md border-border bg-card/50 backdrop-blur-sm">
        <CardHeader className="text-center space-y-2">
          <div className="w-12 h-12 rounded bg-primary text-primary-foreground flex items-center justify-center font-serif text-2xl font-bold mx-auto mb-4">
            ♞
          </div>
          <CardTitle className="text-2xl font-serif">Welcome back to the Arena</CardTitle>
          <CardDescription>
            {isGuestMode ? "Enter a username to play as a guest" : "Enter your credentials to access your account"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!isGuestMode ? (
            <Form {...loginForm}>
              <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                <FormField
                  control={loginForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="grandmaster@example.com" {...field} className="bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={loginForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" {...field} className="bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                  {loginMutation.isPending ? "Logging in..." : "Log In"}
                </Button>
              </form>
            </Form>
          ) : (
            <Form {...guestForm}>
              <form onSubmit={guestForm.handleSubmit(onGuestSubmit)} className="space-y-4">
                <FormField
                  control={guestForm.control}
                  name="username"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Guest Username</FormLabel>
                      <FormControl>
                        <Input placeholder="AnonymousMaster" {...field} className="bg-background/50" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full">
                  Play as Guest
                </Button>
              </form>
            </Form>
          )}
        </CardContent>
        <CardFooter className="flex flex-col gap-4">
          <div className="relative w-full">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-border/50" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-card px-2 text-muted-foreground">Or</span>
            </div>
          </div>
          
          {isGuestMode ? (
            <Button variant="outline" className="w-full" onClick={() => setIsGuestMode(false)}>
              Back to Login
            </Button>
          ) : (
            <Button variant="outline" className="w-full" onClick={() => setIsGuestMode(true)}>
              Play as Guest
            </Button>
          )}

          <p className="text-center text-sm text-muted-foreground mt-4">
            Don't have an account?{" "}
            <Link href="/register" className="text-primary hover:underline font-medium">
              Sign up
            </Link>
          </p>
        </CardFooter>
      </Card>
    </div>
  );
}